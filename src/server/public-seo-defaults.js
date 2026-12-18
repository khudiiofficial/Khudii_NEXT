import db from './admin-backend/Database/oldDB.js';

export async function getPublicSeoDefaults() {
  try {
    const [rows] = await db.promise().query(
      "SELECT bucket, content FROM khudii_admin_settings WHERE bucket IN ('seo', 'site_identity', 'appearance', 'social', 'footer', 'telephone')",
    );
    const cfg = {};
    for (const r of rows) {
      try {
        cfg[r.bucket] = JSON.parse(r.content || '{}');
      } catch {
        cfg[r.bucket] = {};
      }
    }
    const seo = cfg.seo && typeof cfg.seo === 'object' && !Array.isArray(cfg.seo) ? cfg.seo : {};
    const social = cfg.social && typeof cfg.social === 'object' && !Array.isArray(cfg.social) ? cfg.social : {};
    const footer = cfg.footer && typeof cfg.footer === 'object' && !Array.isArray(cfg.footer) ? cfg.footer : {};
    const telephone = cfg.telephone && typeof cfg.telephone === 'object' && !Array.isArray(cfg.telephone) ? cfg.telephone : {};
    const favicon =
      cfg.site_identity?.siteFavicon ||
      cfg.site_identity?.favicon ||
      cfg.appearance?.favicon_url ||
      '';
    const sameAs = [
      social.facebook_url,
      social.instagram_url,
      social.twitter_url,
      social.linkedin_url,
      social.youtube_url,
      social.tiktok_url,
    ].filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()));

    return {
      ...seo,
      favicon: typeof favicon === 'string' && /^(https?:\/\/|\/)/.test(favicon) ? favicon : '',
      sameAs,
      contactEmail: footer.email || 'info@khudii.com',
      contactPhone: telephone.phone_number || '+923198548344',
      contactAddress: footer.locationinfo || 'Lahore, Punjab, Pakistan',
    };
  } catch (e) {
    console.error('[public SEO defaults]', e.code || e.message);
  }
  return {};
}
