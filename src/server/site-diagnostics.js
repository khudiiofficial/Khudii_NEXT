import db from './admin-backend/Database/oldDB.js';
import { validateExportRange } from '@/lib/reporting-periods';
import { adminRequestIp, recordAdminActivity } from './admin-observability.js';

const sql = db.promise();
let initialized;
let cachedBackendCols = null;

function deriveBackendCategory(pathStr, status, explicitCategory) {
  if (explicitCategory && explicitCategory !== 'all') return String(explicitCategory).toLowerCase();
  const p = String(pathStr || '').toLowerCase();
  if (p.includes('test')) return 'diagnostic';
  if (p.includes('ftp') || p.includes('image') || p.includes('media') || p.includes('upload')) return 'ftp';
  if (p.includes('db') || p.includes('mysql') || p.includes('sql') || p.includes('table')) return 'database';
  if (p.includes('network') || p.includes('timeout') || p.includes('connect')) return 'network';
  if (p.includes('email') || p.includes('smtp') || p.includes('mail')) return 'email';
  if (p.includes('auth') || p.includes('login') || p.includes('security') || status === 401 || status === 403) return 'security';
  if (p.includes('deploy') || p.includes('build')) return 'deployment';
  return 'application';
}

async function getBackendLogColumns() {
  if (cachedBackendCols) return cachedBackendCols;
  try {
    const [cols] = await sql.query('SHOW COLUMNS FROM khudii_backend_logs');
    cachedBackendCols = new Set(cols.map((c) => String(c.Field).toLowerCase()));
  } catch {
    cachedBackendCols = new Set(['id', 'created_at', 'level', 'method', 'path', 'status', 'source', 'message']);
  }
  return cachedBackendCols;
}

const safePath = value => {
  const path = String(value || '/').split('?')[0].split('#')[0];
  return path.startsWith('/') && !path.startsWith('//') ? path.slice(0, 500) : '/';
};
const allowedSourcePath = value => {
  const v = String(value || '').trim();
  if (v.length > 500 || v === '/' || !v.startsWith('/') || v.startsWith('//') || /[?#\\\s]/.test(v)) return false;
  if (!/^\/[a-z0-9/_.-]*$/i.test(v) || v.includes('//') || v.split('/').some(p => p === '.' || p === '..')) return false;
  return !/^\/(?:api-app|admin-app|_next|letskhudii)(?:\/|$)/i.test(v);
};
const allowedTargetPath = value => {
  const v = String(value || '').trim();
  if (!v || v.length > 1000 || /[\\\s]/.test(v)) return false;
  if (/^https?:\/\/[^\s]+$/i.test(v)) return true;
  if (v === '/') return true;
  if (!v.startsWith('/') || v.startsWith('//') || /[?#]/.test(v)) return false;
  if (!/^\/[a-z0-9/_.-]*$/i.test(v) || v.includes('//') || v.split('/').some(p => p === '.' || p === '..')) return false;
  return !/^\/(?:api-app|admin-app|_next|letskhudii)(?:\/|$)/i.test(v);
};
const allowedRedirect = value => allowedSourcePath(value);

async function ensureColumns(table, definitions) {
  try {
    const [cols] = await sql.query(`SHOW COLUMNS FROM ${table}`);
    const existing = new Set(cols.map(c => String(c.Field).toLowerCase()));
    for (const [colName, ddl] of definitions) {
      if (!existing.has(colName.toLowerCase())) {
        await sql.query(`ALTER TABLE ${table} ADD COLUMN ${ddl}`).catch(() => {});
      }
    }
  } catch (err) {
    console.error(`[ensureColumns:${table}]`, err?.code || err?.message);
  }
}

export function ensureDiagnosticTables() {
  if (!initialized) initialized = Promise.all([
    sql.query(`CREATE TABLE IF NOT EXISTS khudii_backend_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP NULL DEFAULT NULL,
      level VARCHAR(12) NOT NULL,
      category VARCHAR(70) NULL DEFAULT 'application',
      method VARCHAR(8) NOT NULL,
      path VARCHAR(500) NOT NULL,
      status SMALLINT UNSIGNED NOT NULL,
      source VARCHAR(64) NOT NULL,
      message VARCHAR(500) NOT NULL DEFAULT '',
      INDEX idx_backend_time (created_at),
      INDEX idx_backend_status (status, created_at),
      INDEX idx_backend_path (path(120), created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`),
    sql.query(`CREATE TABLE IF NOT EXISTS khudii_redirect_rules (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      source_path VARCHAR(500) NOT NULL,
      target_path VARCHAR(500) NOT NULL,
      redirect_type SMALLINT UNSIGNED NOT NULL DEFAULT 301,
      enabled TINYINT(1) NOT NULL DEFAULT 1,
      hits BIGINT UNSIGNED NOT NULL DEFAULT 0,
      human_hits BIGINT UNSIGNED NOT NULL DEFAULT 0,
      known_engine_hits BIGINT UNSIGNED NOT NULL DEFAULT 0,
      last_hit_at TIMESTAMP NULL DEFAULT NULL,
      notes VARCHAR(500) NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP NULL DEFAULT NULL,
      UNIQUE KEY uq_redirect_source (source_path(191))
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`),
    sql.query(`CREATE TABLE IF NOT EXISTS khudii_404_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      path VARCHAR(500) NOT NULL,
      referer VARCHAR(500) NULL DEFAULT NULL,
      user_agent TEXT NULL,
      ip_address VARCHAR(64) NULL DEFAULT NULL,
      bot_category VARCHAR(64) NOT NULL DEFAULT 'Human / Browser',
      bot_name VARCHAR(128) NULL DEFAULT NULL,
      is_known_engine TINYINT(1) NOT NULL DEFAULT 0,
      hit_count BIGINT UNSIGNED NOT NULL DEFAULT 1,
      status VARCHAR(32) NOT NULL DEFAULT 'unresolved',
      redirect_to VARCHAR(500) NULL DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP NULL DEFAULT NULL,
      UNIQUE KEY uq_404_path (path(191)),
      INDEX idx_404_status (status, updated_at),
      INDEX idx_404_updated (updated_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`),
  ]).then(async () => {
    await ensureColumns('khudii_redirect_rules', [
      ['human_hits', 'human_hits BIGINT UNSIGNED NOT NULL DEFAULT 0'],
      ['known_engine_hits', 'known_engine_hits BIGINT UNSIGNED NOT NULL DEFAULT 0'],
      ['last_hit_at', 'last_hit_at TIMESTAMP NULL DEFAULT NULL'],
      ['notes', 'notes VARCHAR(500) NULL DEFAULT NULL'],
      ['deleted_at', 'deleted_at TIMESTAMP NULL DEFAULT NULL'],
    ]);
    try {
      const [[{ count }]] = await sql.query('SELECT COUNT(*) AS count FROM khudii_404_logs');
      if (Number(count || 0) === 0) {
        await sql.query(
          `INSERT IGNORE INTO khudii_404_logs (path, bot_category, hit_count, status, created_at, updated_at)
           SELECT path, 'Human / Browser', COUNT(*), 'unresolved', MIN(created_at), MAX(created_at)
           FROM khudii_backend_logs
           WHERE status = 404 AND created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 90 DAY)
           GROUP BY path
           LIMIT 200`,
        ).catch(() => {});
      }
    } catch { /* non-fatal backfill */ }
  }).catch(e => { initialized = null; throw e; });
  return initialized;
}
export async function recordBackendLog({ method = 'GET', path = '/', status = 500, source = 'api', message = '', category = null }) {
  try {
    await ensureDiagnosticTables();
    const code = Number(status);
    if (!Number.isInteger(code) || code < 400 || code > 599) return;
    const pathSafe = safePath(path);
    const msg = String(message || '').slice(0, 500).replace(/[\r\n]/g, ' ');
    const level = code >= 500 ? 'error' : 'warning';
    const cat = deriveBackendCategory(pathSafe, code, category);
    const cols = await getBackendLogColumns();
    if (cols.has('category')) {
      await sql.execute(
        'INSERT INTO khudii_backend_logs (level,category,method,path,status,source,message) VALUES (?,?,?,?,?,?,?)',
        [level, cat, String(method).slice(0, 8), pathSafe, code, String(source).slice(0, 64), msg],
      );
    } else {
      await sql.execute(
        'INSERT INTO khudii_backend_logs (level,method,path,status,source,message) VALUES (?,?,?,?,?,?)',
        [level, String(method).slice(0, 8), pathSafe, code, String(source).slice(0, 24), msg],
      );
    }
  } catch(e) { console.error('[diagnostics persistence]', e.code || e.message); }
}
export async function writeBackendTestLog(req, res) {
  try {
    if (req.body?.action && req.body.action !== 'test') {
      return res.status(422).json({ success: false, message: 'Invalid diagnostic action' });
    }
    await ensureDiagnosticTables();
    const cols = await getBackendLogColumns();
    if (cols.has('category')) {
      await sql.execute(
        'INSERT INTO khudii_backend_logs (level, category, method, path, status, source, message) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ['info', 'diagnostic', 'POST', '/admin/backend-logs/test', 200, 'admin-panel', 'Test logger succeeded from Admin Console'],
      );
    } else {
      await sql.execute(
        'INSERT INTO khudii_backend_logs (level, method, path, status, source, message) VALUES (?, ?, ?, ?, ?, ?)',
        ['info', 'POST', '/admin/backend-logs/test', 200, 'admin-panel', 'Test logger succeeded from Admin Console'],
      );
    }
    await recordAdminActivity({
      module: 'diagnostic',
      action: 'test',
      target: 'backend logs',
      message: 'Ran backend logger diagnostic test',
      userId: req.user?.id,
      actorName: req.user?.name,
      actorEmail: req.user?.email,
      role: req.user?.role || 'admin',
      ipAddress: adminRequestIp(req.headers),
      requestPath: '/admin/backend-logs/test',
    });
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, message: 'Test log entry successfully written and audited.' });
  } catch (err) {
    console.error('[writeBackendTestLog error]:', err);
    return res.status(500).json({ success: false, message: 'Failed to write test log: ' + err.message });
  }
}

export async function getBackendLogs(req, res) {
  try {
    await ensureDiagnosticTables();
    const cols = await getBackendLogColumns();
    const hasDeleted = cols.has('deleted_at');
    const hasCategory = cols.has('category');

    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(10, Number(req.query.pageSize) || 25));
    const offset = (page - 1) * pageSize;

    const level = String(req.query.level || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const sourceFilter = String(req.query.source || '').trim();
    const search = String(req.query.search || req.query.q || '').trim();

    const filters = hasDeleted ? ['deleted_at IS NULL'] : ['1=1'];
    const params = [];

    if (level && level !== 'all') {
      filters.push('LOWER(level) = ?');
      params.push(level);
    }
    if (sourceFilter && sourceFilter !== 'all') {
      filters.push('source = ?');
      params.push(sourceFilter);
    }
    if (search) {
      filters.push('(path LIKE ? OR message LIKE ? OR source LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (category && category !== 'all') {
      const sqlDerivedCat = `COALESCE(${hasCategory ? 'NULLIF(LOWER(category), \'\')' : 'NULL'}, CASE
        WHEN LOWER(path) LIKE '%test%' THEN 'diagnostic'
        WHEN LOWER(path) LIKE '%ftp%' OR LOWER(path) LIKE '%image%' OR LOWER(path) LIKE '%media%' OR LOWER(path) LIKE '%upload%' THEN 'ftp'
        WHEN LOWER(path) LIKE '%db%' OR LOWER(path) LIKE '%mysql%' OR LOWER(path) LIKE '%sql%' THEN 'database'
        WHEN LOWER(path) LIKE '%network%' OR LOWER(path) LIKE '%timeout%' THEN 'network'
        WHEN LOWER(path) LIKE '%email%' OR LOWER(path) LIKE '%smtp%' OR LOWER(path) LIKE '%mail%' THEN 'email'
        WHEN LOWER(path) LIKE '%auth%' OR LOWER(path) LIKE '%login%' OR status IN (401,403) THEN 'security'
        WHEN LOWER(path) LIKE '%deploy%' OR LOWER(path) LIKE '%build%' THEN 'deployment'
        ELSE 'application'
      END)`;
      filters.push(`${sqlDerivedCat} = ?`);
      params.push(category);
    }

    const where = filters.join(' AND ');

    const [[{ totalCount }]] = await sql.query(`SELECT COUNT(*) as totalCount FROM khudii_backend_logs WHERE ${where}`, params);
    const [rawRows] = await sql.query(
      `SELECT * FROM khudii_backend_logs WHERE ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    );

    const formattedRows = rawRows.map((row) => {
      const derivedCat = deriveBackendCategory(row.path, row.status, row.category);
      let explanation = '';
      let suggestedAction = '';
      if (row.status === 404) {
        explanation = `The requested route or API endpoint '${row.path}' was not found on the server.`;
        suggestedAction = 'Add a redirect rule in Redirects & 404 or verify the target route.';
      } else if (row.status === 401 || row.status === 403) {
        explanation = 'Authentication failure or insufficient role permission while accessing a protected endpoint.';
        suggestedAction = 'Confirm user role permissions in Users & Access or sign in again.';
      } else if (row.status >= 500) {
        explanation = `Server error ${row.status} occurred during request processing.`;
        suggestedAction = 'Inspect database connectivity, external FTP/SMTP configuration, and server logs.';
      } else if (row.message && row.message.includes('Test log')) {
        explanation = 'Manual diagnostic check executed by administrator.';
        suggestedAction = 'No action required. Diagnostics storage is operational.';
      }

      return {
        id: String(row.id),
        timestamp: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
        level: row.level || (row.status >= 500 ? 'error' : row.status >= 400 ? 'warning' : 'info'),
        category: derivedCat,
        environment: process.env.NODE_ENV || 'production',
        source: row.source || 'admin-api',
        method: row.method || 'GET',
        httpStatus: row.status ? Number(row.status) : null,
        targetFile: row.path,
        code: row.status ? `HTTP_${row.status}` : 'APPLICATION_LOG',
        message: row.message || `HTTP ${row.status} response for ${row.path}`,
        explanation,
        suggestedAction,
        details: `Timestamp (UTC): ${row.created_at ? new Date(row.created_at).toISOString() : 'N/A'}\nMethod: ${row.method}\nPath: ${row.path}\nHTTP Status: ${row.status}\nCategory: ${derivedCat}\nSource: ${row.source}\nMessage: ${row.message}`,
      };
    });

    const delSql = hasDeleted ? 'WHERE deleted_at IS NULL' : '';
    const [[summary]] = await sql.query(
      `SELECT COUNT(*) AS total, SUM(status >= 500) AS errors, SUM(status = 404) AS not_found, SUM(status >= 400 AND status < 500) AS warnings FROM khudii_backend_logs ${delSql}`,
    );
    const [sourceRows] = await sql.query(
      `SELECT DISTINCT source FROM khudii_backend_logs ${delSql} ORDER BY source ASC LIMIT 30`,
    );

    res.set('Cache-Control', 'no-store');
    return res.json({
      success: true,
      rows: formattedRows,
      events: rawRows,
      total: Number(totalCount),
      page,
      pageSize,
      sources: sourceRows.map((r) => r.source).filter(Boolean),
      source: 'MySQL Diagnostics',
      environment: process.env.NODE_ENV || 'production',
      summary: {
        total: Number(summary?.total || 0),
        errors: Number(summary?.errors || 0),
        not_found: Number(summary?.not_found || 0),
        warnings: Number(summary?.warnings || 0),
      },
    });
  } catch (e) {
    if (e?.code === 'ER_BAD_FIELD_ERROR') cachedBackendCols = null;
    console.error('[backend logs]', e);
    return res.status(503).json({ success: false, message: 'Diagnostics storage is not available' });
  }
}
function csvCell(value) {let s=String(value??'').replace(/[\r\n]/g,' ');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export async function exportBackendLogs(req,res) {
  const from=String(req.query.from||''),to=String(req.query.to||'');
  const validation=validateExportRange(from,to);if(validation)return res.status(422).json({message:validation});
  try {
    await ensureDiagnosticTables();
    const cols = await getBackendLogColumns();
    const hasDeleted = cols.has('deleted_at');
    const hasCategory = cols.has('category');
    const selectFields = hasCategory ? 'created_at,level,category,method,path,status,source,message' : 'created_at,level,method,path,status,source,message';
    const delFilter = hasDeleted ? 'deleted_at IS NULL AND ' : '';
    const [rows] = await sql.query(`SELECT ${selectFields} FROM khudii_backend_logs WHERE ${delFilter}DATE(CONVERT_TZ(created_at,'+00:00','+05:00')) BETWEEN ? AND ? ORDER BY created_at DESC LIMIT 20001`,[from,to]);
    if(rows.length>20000)return res.status(413).json({message:'Select a shorter period (maximum 20,000 rows)'});
    const keys=hasCategory?['created_at','level','category','method','path','status','source','message']:['created_at','level','method','path','status','source','message'];
    const csv='\uFEFF'+[keys.map(csvCell).join(','),...rows.map(r=>keys.map(k=>csvCell(r[k] instanceof Date?r[k].toISOString():r[k])).join(','))].join('\r\n');
    res.set('Content-Type','text/csv; charset=utf-8');res.set('Cache-Control','private, no-store');res.set('Content-Disposition',`attachment; filename="khudii-backend-${from}-to-${to}.csv"`);
    return res.send(csv);
  } catch(e){console.error('[backend export]',e);return res.status(503).json({message:'Unable to export backend logs'});}
}
export async function clearBackendLogs(req, res) {
  try {
    await ensureDiagnosticTables();
    const cols = await getBackendLogColumns();
    const mode = req.body?.mode === 'all' ? 'all' : 'older_than_30_days';
    let affected = 0;
    if (cols.has('deleted_at')) {
      const [r] = mode === 'all'
        ? await sql.query('UPDATE khudii_backend_logs SET deleted_at = NOW() WHERE deleted_at IS NULL')
        : await sql.query('UPDATE khudii_backend_logs SET deleted_at = NOW() WHERE deleted_at IS NULL AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)');
      affected = r.affectedRows || 0;
    } else {
      const [r] = mode === 'all'
        ? await sql.query('DELETE FROM khudii_backend_logs')
        : await sql.query('DELETE FROM khudii_backend_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)');
      affected = r.affectedRows || 0;
    }
    await recordAdminActivity({
      module: 'diagnostic',
      action: 'DELETE',
      target: 'backend logs',
      message: `Cleared ${affected} backend log entries (${mode})`,
      userId: req.user?.id,
      actorName: req.user?.name,
      actorEmail: req.user?.email,
      role: req.user?.role || 'admin',
      ipAddress: adminRequestIp(req.headers),
      requestPath: '/admin/backend-logs/clear',
    });
    return res.json({ success: true, cleared: affected });
  } catch (e) {
    console.error('[clearBackendLogs]', e);
    return res.status(500).json({ success: false, message: 'Unable to clear backend logs' });
  }
}
function classifyTraffic(userAgent = '', path = '') {
  const ua = String(userAgent || '');
  const p = String(path || '').toLowerCase();

  if (
    /(wp-login|wp-admin|wp-content|xmlrpc\.php|\.env|\.git|phpmyadmin|eval-stdin|phpunit|cgi-bin|\.asp|\.aspx)/i.test(p) ||
    /(sqlmap|nikto|nmap|masscan|nuclei|zgrab|wpscan|gobuster|dirbuster|acunetix|nessus)/i.test(ua)
  ) {
    return { botCategory: 'Vulnerability / Exploit Scanner', botName: 'Security Probe', isKnownEngine: false };
  }

  const aiBots = [
    ['OAI-SearchBot', 'OAI-SearchBot'],
    ['ChatGPT-User', 'ChatGPT-User'],
    ['GPTBot', 'GPTBot'],
    ['Claude-SearchBot', 'Claude-SearchBot'],
    ['ClaudeBot', 'ClaudeBot'],
    ['PerplexityBot', 'PerplexityBot'],
    ['cohere-ai', 'Cohere AI'],
    ['Google-Extended', 'Google-Extended'],
    ['Bytespider', 'Bytespider'],
    ['CCBot', 'CCBot'],
  ];
  for (const [needle, label] of aiBots) {
    if (ua.toLowerCase().includes(needle.toLowerCase())) {
      return { botCategory: 'AI Search & Answer Bot', botName: label, isKnownEngine: true };
    }
  }

  const searchBots = [
    ['Googlebot', 'Googlebot'],
    ['Bingbot', 'Bingbot'],
    ['DuckDuckBot', 'DuckDuckBot'],
    ['YandexBot', 'YandexBot'],
    ['Baiduspider', 'Baiduspider'],
    ['Applebot', 'Applebot'],
    ['Slurp', 'Yahoo! Slurp'],
    ['RustySEO', 'RustySEO'],
    ['Screaming Frog', 'Screaming Frog'],
    ['AhrefsBot', 'AhrefsBot'],
    ['SemrushBot', 'SemrushBot'],
    ['PetalBot', 'PetalBot'],
    ['facebookexternalhit', 'Meta Crawler'],
    ['Twitterbot', 'Twitterbot'],
    ['LinkedInBot', 'LinkedInBot'],
  ];
  for (const [needle, label] of searchBots) {
    if (ua.toLowerCase().includes(needle.toLowerCase())) {
      return { botCategory: 'Search Engine Crawler', botName: label, isKnownEngine: true };
    }
  }

  if (/(bot|crawler|spider|headless|curl|wget|python-requests|go-http-client)/i.test(ua)) {
    return { botCategory: 'Search Engine Crawler', botName: 'Automated Crawler', isKnownEngine: true };
  }

  return { botCategory: 'Human / Browser', botName: null, isKnownEngine: false };
}

function mapRedirectRow(r) {
  const isActive = Boolean(r.enabled);
  const statusCode = Number(r.redirect_type || r.statusCode || 301);
  return {
    id: r.id,
    sourcePath: r.source_path,
    destinationPath: r.target_path,
    statusCode,
    hitCount: Number(r.hits || 0),
    humanHits: Number(r.human_hits || 0),
    knownEngineHits: Number(r.known_engine_hits || 0),
    lastHitAt: r.last_hit_at ? new Date(r.last_hit_at).toISOString() : null,
    isActive,
    status: isActive ? 'active' : 'inactive',
    notes: r.notes || null,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
    // Preserve legacy keys for backwards compatibility
    source_path: r.source_path,
    target_path: r.target_path,
    redirect_type: statusCode,
    enabled: isActive ? 1 : 0,
    hits: Number(r.hits || 0),
  };
}

function map404Row(r) {
  return {
    id: r.id,
    path: r.path,
    referer: r.referer || null,
    userAgent: r.user_agent || null,
    ipAddress: r.ip_address || null,
    botCategory: r.bot_category || 'Human / Browser',
    botName: r.bot_name || null,
    isKnownEngine: Boolean(r.is_known_engine),
    hitCount: Number(r.hit_count || 1),
    status: r.status || 'unresolved',
    redirectTo: r.redirect_to || null,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
    // Preserve legacy keys
    hits: Number(r.hit_count || 1),
    last_seen: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function listRedirects(req, res) {
  try {
    await ensureDiagnosticTables();
    const [redirectRows] = await sql.query(
      'SELECT * FROM khudii_redirect_rules WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 1000',
    );
    const [notFoundRows] = await sql.query(
      'SELECT * FROM khudii_404_logs WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 1000',
    );

    const redirects = redirectRows.map(mapRedirectRow);
    const notFound = notFoundRows.map(map404Row);

    const total404Hits = notFound.reduce((acc, row) => acc + row.hitCount, 0);
    const unique404Count = notFound.length;
    const unresolved404Count = notFound
      .filter(row => row.status === 'unresolved')
      .reduce((acc, row) => acc + row.hitCount, 0);
    const resolved404Count = notFound
      .filter(row => ['resolved', 'redirected', 'ignored'].includes(row.status))
      .reduce((acc, row) => acc + row.hitCount, 0);
    const totalRedirectHits = redirects
      .filter(row => row.isActive)
      .reduce((acc, row) => acc + row.hitCount, 0);
    const activeRedirectsCount = redirects.filter(row => row.isActive).length;
    const totalRouteEvents = total404Hits + totalRedirectHits;
    const handledEvents = totalRedirectHits + resolved404Count;
    const healthRate = totalRouteEvents > 0 ? Math.round((handledEvents / totalRouteEvents) * 100) : 100;

    res.set('Cache-Control', 'no-store');
    return res.json({
      success: true,
      stats: {
        total404Hits,
        unique404Count,
        unresolved404Count,
        resolved404Count,
        totalRedirectHits,
        activeRedirectsCount,
        totalRouteEvents,
        healthRate,
      },
      redirects,
      notFound,
    });
  } catch (e) {
    console.error('[redirects]', e);
    return res.status(503).json({ message: 'Redirect storage unavailable' });
  }
}

function validRedirectBody(body, isPartial = false) {
  const rawSource = body?.sourcePath ?? body?.source_path;
  const rawTarget = body?.destinationPath ?? body?.target_path;
  const rawType = body?.statusCode ?? body?.redirect_type;
  const rawEnabled = body?.isActive ?? body?.enabled;
  const rawNotes = body?.notes;

  const source_path = rawSource !== undefined ? String(rawSource || '').trim() : undefined;
  const target_path = rawTarget !== undefined ? String(rawTarget || '').trim() : undefined;
  const parsedType = Number(rawType);
  const redirect_type = [301, 302, 307, 308].includes(parsedType) ? parsedType : 301;
  const enabled = rawEnabled === undefined ? 1 : (rawEnabled !== false && rawEnabled !== 0 && rawEnabled !== 'false' ? 1 : 0);
  const notes = rawNotes !== undefined ? String(rawNotes || '').trim().slice(0, 500) || null : undefined;

  if (!isPartial) {
    if (!source_path || !target_path) return null;
    if (!allowedSourcePath(source_path) || !allowedTargetPath(target_path) || source_path.toLowerCase() === target_path.toLowerCase()) return null;
    return { source_path, target_path, redirect_type, enabled, notes: notes ?? null };
  }

  if (source_path !== undefined && !allowedSourcePath(source_path)) return null;
  if (target_path !== undefined && !allowedTargetPath(target_path)) return null;
  if (source_path !== undefined && target_path !== undefined && source_path.toLowerCase() === target_path.toLowerCase()) return null;

  return {
    ...(source_path !== undefined ? { source_path } : {}),
    ...(target_path !== undefined ? { target_path } : {}),
    ...(rawType !== undefined ? { redirect_type } : {}),
    ...(rawEnabled !== undefined ? { enabled } : {}),
    ...(notes !== undefined ? { notes } : {}),
  };
}

async function redirectWouldLoop(source, target) {
  if (/^https?:\/\//i.test(target)) return false;
  const visited = new Set([source.toLowerCase()]);
  let next = target;
  for (let i = 0; i < 15; i++) {
    if (visited.has(next.toLowerCase())) return true;
    visited.add(next.toLowerCase());
    const [[r]] = await sql.execute(
      'SELECT target_path FROM khudii_redirect_rules WHERE source_path=? AND enabled=1 AND deleted_at IS NULL LIMIT 1',
      [next],
    );
    if (!r || /^https?:\/\//i.test(r.target_path)) return false;
    next = r.target_path;
  }
  return true;
}

export async function createRedirect(req, res) {
  const input = validRedirectBody(req.body);
  if (!input) {
    return res.status(422).json({
      success: false,
      message: 'Enter a valid source path starting with / and a different destination path or URL. Admin/API paths and self-loops are not permitted.',
    });
  }
  try {
    await ensureDiagnosticTables();
    if (input.enabled && await redirectWouldLoop(input.source_path, input.target_path)) {
      return res.status(422).json({ success: false, message: 'This redirect would create a redirect loop.' });
    }
    const [[existingDeleted]] = await sql.execute(
      'SELECT id, deleted_at FROM khudii_redirect_rules WHERE source_path=? LIMIT 1',
      [input.source_path],
    );
    let insertedId;
    if (existingDeleted) {
      if (!existingDeleted.deleted_at) {
        return res.status(409).json({ success: false, message: 'A redirect rule for this source path already exists.' });
      }
      await sql.execute(
        'UPDATE khudii_redirect_rules SET target_path=?, redirect_type=?, enabled=?, notes=?, hits=0, human_hits=0, known_engine_hits=0, last_hit_at=NULL, deleted_at=NULL WHERE id=?',
        [input.target_path, input.redirect_type, input.enabled, input.notes, existingDeleted.id],
      );
      insertedId = existingDeleted.id;
    } else {
      const [r] = await sql.execute(
        'INSERT INTO khudii_redirect_rules (source_path, target_path, redirect_type, enabled, notes) VALUES (?,?,?,?,?)',
        [input.source_path, input.target_path, input.redirect_type, input.enabled, input.notes],
      );
      insertedId = r.insertId;
    }

    await sql.execute(
      "UPDATE khudii_404_logs SET status='redirected', redirect_to=?, updated_at=NOW() WHERE path=? AND deleted_at IS NULL",
      [input.target_path, input.source_path],
    ).catch(() => {});

    return res.status(201).json({ success: true, id: insertedId, ...input });
  } catch (e) {
    return res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 503).json({
      success: false,
      message: e.code === 'ER_DUP_ENTRY' ? 'A redirect for this source already exists.' : 'Unable to save redirect',
    });
  }
}

export async function updateRedirect(req, res) {
  const id = Number(req.params.id);
  const input = validRedirectBody(req.body, true);
  if (!Number.isSafeInteger(id) || id < 1 || !input || Object.keys(input).length === 0) {
    return res.status(422).json({ success: false, message: 'Invalid redirect ID or paths' });
  }
  try {
    await ensureDiagnosticTables();
    const [[current]] = await sql.execute('SELECT * FROM khudii_redirect_rules WHERE id=? AND deleted_at IS NULL LIMIT 1', [id]);
    if (!current) return res.status(404).json({ success: false, message: 'Redirect rule not found' });

    const nextSource = input.source_path ?? current.source_path;
    const nextTarget = input.target_path ?? current.target_path;
    const nextEnabled = input.enabled ?? current.enabled;
    if (nextSource.toLowerCase() === nextTarget.toLowerCase()) {
      return res.status(422).json({ success: false, message: 'Source and destination cannot be identical.' });
    }
    if (nextEnabled && await redirectWouldLoop(nextSource, nextTarget)) {
      return res.status(422).json({ success: false, message: 'This redirect would create a loop.' });
    }

    const fields = [];
    const values = [];
    for (const [k, v] of Object.entries(input)) {
      fields.push(`${k}=?`);
      values.push(v);
    }
    values.push(id);

    const [r] = await sql.execute(`UPDATE khudii_redirect_rules SET ${fields.join(', ')} WHERE id=?`, values);
    if (input.target_path) {
      await sql.execute(
        "UPDATE khudii_404_logs SET status='redirected', redirect_to=?, updated_at=NOW() WHERE path=? AND deleted_at IS NULL",
        [nextTarget, nextSource],
      ).catch(() => {});
    }
    return res.status(r.affectedRows ? 200 : 404).json({ success: !!r.affectedRows });
  } catch (e) {
    return res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 503).json({
      success: false,
      message: e.code === 'ER_DUP_ENTRY' ? 'A redirect for this source already exists.' : 'Unable to update redirect',
    });
  }
}

export async function toggleRedirect(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(422).json({ success: false, message: 'Invalid redirect ID' });
  try {
    await ensureDiagnosticTables();
    const isActive = req.body?.isActive ?? req.body?.enabled;
    const enabled = isActive !== false && isActive !== 0 && isActive !== 'false' ? 1 : 0;
    const [r] = await sql.execute('UPDATE khudii_redirect_rules SET enabled=? WHERE id=? AND deleted_at IS NULL', [enabled, id]);
    return res.status(r.affectedRows ? 200 : 404).json({ success: !!r.affectedRows });
  } catch (e) {
    return res.status(503).json({ success: false, message: 'Unable to update redirect status' });
  }
}

export async function deleteRedirect(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(422).json({ success: false, message: 'Invalid redirect ID' });
  try {
    await ensureDiagnosticTables();
    const [r] = await sql.execute('UPDATE khudii_redirect_rules SET deleted_at=NOW(), enabled=0 WHERE id=? AND deleted_at IS NULL', [id]);
    return res.status(r.affectedRows ? 200 : 404).json({ success: !!r.affectedRows });
  } catch (e) {
    return res.status(503).json({ success: false, message: 'Unable to delete redirect' });
  }
}

export async function update404Status(req, res) {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '').trim().toLowerCase();
  if (!Number.isSafeInteger(id) || id < 1 || !['unresolved', 'resolved', 'redirected', 'ignored'].includes(status)) {
    return res.status(422).json({ success: false, message: 'Invalid 404 log ID or status' });
  }
  try {
    await ensureDiagnosticTables();
    const [r] = await sql.execute('UPDATE khudii_404_logs SET status=?, updated_at=NOW() WHERE id=? AND deleted_at IS NULL', [status, id]);
    return res.status(r.affectedRows ? 200 : 404).json({ success: !!r.affectedRows });
  } catch (e) {
    return res.status(503).json({ success: false, message: 'Unable to update 404 log status' });
  }
}

export async function delete404Log(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(422).json({ success: false, message: 'Invalid 404 log ID' });
  try {
    await ensureDiagnosticTables();
    const [r] = await sql.execute('UPDATE khudii_404_logs SET deleted_at=NOW() WHERE id=? AND deleted_at IS NULL', [id]);
    return res.status(r.affectedRows ? 200 : 404).json({ success: !!r.affectedRows });
  } catch (e) {
    return res.status(503).json({ success: false, message: 'Unable to delete 404 log' });
  }
}

export async function resetTrafficCounters(req, res) {
  try {
    await ensureDiagnosticTables();
    await sql.execute("UPDATE khudii_404_logs SET hit_count=0, status='unresolved', redirect_to=NULL, updated_at=NOW() WHERE deleted_at IS NULL");
    await sql.execute('UPDATE khudii_redirect_rules SET hits=0, human_hits=0, known_engine_hits=0, last_hit_at=NULL WHERE deleted_at IS NULL');
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true });
  } catch (e) {
    console.error('[resetTrafficCounters]', e);
    return res.status(503).json({ success: false, message: 'Unable to reset traffic counters' });
  }
}

export async function resolveRedirect(path, reqHeaders = null) {
  const clean = safePath(path);
  if (!allowedSourcePath(clean)) return null;
  try {
    await ensureDiagnosticTables();
    const [[row]] = await sql.execute(
      'SELECT target_path, redirect_type FROM khudii_redirect_rules WHERE source_path=? AND enabled=1 AND deleted_at IS NULL LIMIT 1',
      [clean],
    );
    if (!row || !allowedTargetPath(row.target_path) || row.target_path === clean) return null;

    let userAgent = '';
    try {
      if (reqHeaders && typeof reqHeaders.get === 'function') {
        userAgent = reqHeaders.get('user-agent') || '';
      } else {
        const { headers } = await import('next/headers');
        const h = await headers();
        userAgent = h.get('user-agent') || '';
      }
    } catch { /* headers unavailable outside request scope */ }

    const { isKnownEngine } = classifyTraffic(userAgent, clean);
    await sql.execute(
      `UPDATE khudii_redirect_rules
       SET hits = hits + 1,
           human_hits = human_hits + ?,
           known_engine_hits = known_engine_hits + ?,
           last_hit_at = NOW()
       WHERE source_path = ? AND deleted_at IS NULL`,
      [isKnownEngine ? 0 : 1, isKnownEngine ? 1 : 0, clean],
    ).catch(() => {});

    const status = [301, 302, 307, 308].includes(Number(row.redirect_type)) ? Number(row.redirect_type) : 301;
    return { target: row.target_path, status };
  } catch (e) {
    console.error('[redirect lookup]', e.code || e.message);
    return null;
  }
}

export async function publicResolveRedirect(req, res) {
  const matched = await resolveRedirect(req.query.path, req.headers);
  res.set('Cache-Control', 'no-store');
  return res.json(matched || { target: null });
}

const recent404 = new Map();
async function persist404Hit({ path, referer = null, userAgent = '', ipAddress = null }) {
  const clean = safePath(path);
  if (!allowedSourcePath(clean)) return;
  const dedupeKey = `${clean}|${String(userAgent).slice(0, 64)}`;
  const current = Date.now();
  const prior = recent404.get(dedupeKey) || 0;
  if (current - prior <= 4000) return;

  recent404.set(dedupeKey, current);
  if (recent404.size > 500) recent404.delete(recent404.keys().next().value);

  const { botCategory, botName, isKnownEngine } = classifyTraffic(userAgent, clean);
  await ensureDiagnosticTables();
  await sql.execute(
    `INSERT INTO khudii_404_logs (path, referer, user_agent, ip_address, bot_category, bot_name, is_known_engine, hit_count, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'unresolved')
     ON DUPLICATE KEY UPDATE
       hit_count = IF(deleted_at IS NOT NULL, 1, hit_count + 1),
       status = IF(deleted_at IS NOT NULL, 'unresolved', status),
       deleted_at = NULL,
       referer = COALESCE(NULLIF(VALUES(referer), ''), referer),
       user_agent = COALESCE(NULLIF(VALUES(user_agent), ''), user_agent),
       ip_address = COALESCE(NULLIF(VALUES(ip_address), ''), ip_address),
       bot_category = VALUES(bot_category),
       bot_name = VALUES(bot_name),
       is_known_engine = VALUES(is_known_engine),
       updated_at = NOW()`,
    [
      clean,
      referer ? String(referer).slice(0, 500) : null,
      userAgent ? String(userAgent).slice(0, 1000) : null,
      ipAddress ? String(ipAddress).slice(0, 64) : null,
      botCategory,
      botName,
      isKnownEngine ? 1 : 0,
    ],
  );
  await recordBackendLog({ method: 'GET', path: clean, status: 404, source: 'public-page', message: 'Page not found' });
}

export async function recordServer404(path) {
  try {
    let referer = null;
    let userAgent = '';
    let ipAddress = null;
    try {
      const { headers } = await import('next/headers');
      const h = await headers();
      referer = h.get('referer') || null;
      userAgent = h.get('user-agent') || '';
      ipAddress = adminRequestIp(h);
    } catch { /* ignore if called outside request */ }
    await persist404Hit({ path, referer, userAgent, ipAddress });
  } catch (e) {
    console.error('[recordServer404]', e?.code || e?.message);
  }
}

export async function recordPublic404(req, res) {
  const path = safePath(req.body?.path);
  if (!allowedSourcePath(path)) return res.status(422).json({ message: 'Invalid path' });
  try {
    const referer = req.body?.referer || req.headers?.referer || null;
    const userAgent = req.headers?.['user-agent'] || '';
    const ipAddress = adminRequestIp(req.headers);
    await persist404Hit({ path, referer, userAgent, ipAddress });
  } catch (e) {
    console.error('[recordPublic404]', e?.code || e?.message);
  }
  return res.status(202).json({ success: true });
}
