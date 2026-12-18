import db from './admin-backend/Database/oldDB.js';
import { safeHandler } from './cms-v2/controller.js';
import { fail, idValue } from './cms-v2/validation.js';
const pool = db.promise();
const device = v => { if (!['desktop','mobile'].includes(v)) fail(422,'invalid_device','Choose desktop or mobile'); return v === 'mobile' ? 1 : 0; };
const url = (v, required = false) => {
  if (typeof v !== 'string' || v.length > 255 || /[\\\x00-\x20]/.test(v)) fail(422,'invalid_url','Use a valid URL (maximum 255 characters)');
  if (!v && !required) return '';
  if (/^\/(?!\/)/.test(v)) return v;
  try { const u = new URL(v); if (['https:','http:'].includes(u.protocol) && !u.username && !u.password) return v; } catch {}
  fail(422,'invalid_url','Use a local path or HTTP(S) URL');
};
const flag = (v, fallback) => { if (v === undefined) return fallback; if (typeof v !== 'boolean') fail(422,'invalid_boolean','Expected true or false'); return Number(v); };
const fields = row => [url(row.image_path,true),url(row.description || ''),flag(row.open_new_tab,0),flag(row.status,1)];
const transaction = async fn => { const c = await pool.getConnection(); try { await c.beginTransaction(); const result = await fn(c); await c.commit(); return result; } catch(e) { await c.rollback(); throw e; } finally { c.release(); } };
const read = async (c, mobile, lock=false) => (await c.query(`SELECT id,image_path,description,isMobile,open_new_tab,sort_order,status FROM crousel_images WHERE isMobile=? AND deleted_at IS NULL ORDER BY sort_order,id${lock?' FOR UPDATE':''}`,[mobile]))[0];
export const listBanners = safeHandler(async (req,res) => { const [data] = await pool.query('SELECT id,image_path,description,isMobile,open_new_tab,sort_order,status FROM crousel_images WHERE deleted_at IS NULL ORDER BY isMobile,sort_order,id'); res.set('Cache-Control','no-store'); return res.json({success:true,data}); });
export const createBanners = safeHandler(async (req,res) => {
  const mobile=device(req.body?.device), items=req.body?.items;
  if (!Array.isArray(items)||!items.length||items.length>50) fail(422,'invalid_items','Upload between 1 and 50 images at a time');
  const values=items.map(fields);
  const ids=await transaction(async c=>{ const rows=await read(c,mobile,true); let order=Math.max(0,...rows.map(r=>Number(r.sort_order))); const ids=[]; for(const item of values){const [r]=await c.query('INSERT INTO crousel_images (image_path,description,open_new_tab,status,isMobile,sort_order) VALUES (?,?,?,?,?,?)',[...item,mobile,++order]);ids.push(r.insertId);}return ids; });
  return res.status(201).json({success:true,ids});
});
export const updateBanner = safeHandler(async (req,res) => { const id=idValue(req.params.id,false), values=fields(req.body||{}); const [r]=await pool.query('UPDATE crousel_images SET image_path=?,description=?,open_new_tab=?,status=? WHERE id=? AND deleted_at IS NULL',[...values,id]); if(!r.affectedRows)fail(404,'not_found','Banner not found'); return res.json({success:true}); });
export const deleteBanner = safeHandler(async (req,res) => { const id=idValue(req.params.id,false); const [r]=await pool.query('UPDATE crousel_images SET deleted_at=CURRENT_TIMESTAMP,status=0 WHERE id=? AND deleted_at IS NULL',[id]); if(!r.affectedRows)fail(404,'not_found','Banner not found'); return res.json({success:true}); });
export const reorderBanners = safeHandler(async (req,res) => { const mobile=device(req.body?.device),raw=req.body?.ids; if(!Array.isArray(raw))fail(422,'invalid_order','Provide ordered banner IDs'); const ids=raw.map(v=>idValue(v,false)); if(new Set(ids).size!==ids.length)fail(422,'duplicate_ids','Banner IDs must be unique'); await transaction(async c=>{const rows=await read(c,mobile,true);const current=new Set(rows.map(r=>Number(r.id)));if(ids.length!==current.size||ids.some(id=>!current.has(id)))fail(409,'stale_order','Banner list changed; reload and try again');for(let i=0;i<ids.length;i++)await c.query('UPDATE crousel_images SET sort_order=? WHERE id=?',[i+1,ids[i]]);});return res.json({success:true}); });
