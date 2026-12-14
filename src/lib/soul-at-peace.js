// Shared CMS contract for the independent Soul at Peace section.
export const SOUL_AT_PEACE_KIND = 'soul-at-peace';
export const SOUL_AT_PEACE_TITLE = 'Soul at Peace';
export const SOUL_AT_PEACE_DEFAULTS = Object.freeze({
  logo: '/soul-at-peace-logo.png',
  logoAlt: 'Nafs-e-Mutmainna - Soul at Peace',
  body: 'We empower communities by providing essential services in health, education, disability support, water access, thalassemia care, and food security.',
  image: '/ehdi-foundation-4-768x576.jpg.webp',
  imageAlt: 'Community members receiving support from EHDI Foundation',
  buttonText: 'Contribute Your Story',
  buttonUrl: '/contribute-your-story',
  secondaryButtonText: 'Donate Now',
  secondaryButtonUrl: '/donate-now',
});

export const SOUL_AT_PEACE_TEXT_LIMITS = Object.freeze({
  logo: 1000, logoAlt: 250, body: 25000, image: 1000, imageAlt: 250,
  buttonText: 100, buttonUrl: 1000, secondaryButtonText: 100, secondaryButtonUrl: 1000,
});
const URL_FIELDS = new Set(['logo', 'image', 'buttonUrl', 'secondaryButtonUrl']);

// Only local paths or ordinary HTTP(S) URLs. Reject protocol-relative paths,
// browser-normalized backslashes, control characters and embedded credentials.
export function isSoulAtPeaceUrl(value) {
  if (typeof value !== 'string' || value.length > 1000 || /[\\\x00-\x20\x7f]/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname && !url.username && !url.password);
  } catch { return false; }
}

// Missing fields use the approved reference. Explicit empty strings remain empty
// so editors can intentionally remove an image, description or CTA.
export function soulAtPeaceData(data) {
  const out = { ...SOUL_AT_PEACE_DEFAULTS };
  for (const key of Object.keys(out)) {
    if (typeof data?.[key] === 'string') out[key] = data[key];
  }
  return out;
}

export function soulAtPeaceErrors(data) {
  const errors = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { data: 'Section data must be an object.' };
  for (const [key, limit] of Object.entries(SOUL_AT_PEACE_TEXT_LIMITS)) {
    if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
    const value = data[key];
    if (typeof value !== 'string' || value.length > limit) {
      errors[key] = `Use text of at most ${limit} characters.`;
    } else if (URL_FIELDS.has(key) && value.trim() && !isSoulAtPeaceUrl(value.trim())) {
      errors[key] = 'Use a local path beginning with / or a valid HTTP(S) URL.';
    }
  }
  const d = soulAtPeaceData(data);
  for (const [label, url] of [['buttonText', 'buttonUrl'], ['secondaryButtonText', 'secondaryButtonUrl']]) {
    if (Boolean(d[label].trim()) !== Boolean(d[url].trim())) errors[url] = 'Enter both a button label and URL, or clear both to hide the button.';
  }
  return errors;
}

export function cleanSoulAtPeaceData(data) {
  const d = soulAtPeaceData(data);
  return Object.fromEntries(Object.entries(d).map(([key, value]) => [key, value.trim()]));
}

export function isNewsEventsSlot(section) {
  return section?.source === 'events' || section?.source_key === 'events' || section?.id === 'events' || section?.section_key === 'events' ||
    /^news\s*(?:&|and)\s*events$/i.test(String(section?.title || '').trim());
}

export function defaultSoulAtPeaceSection() {
  return { id: SOUL_AT_PEACE_KIND, source: '', kind: SOUL_AT_PEACE_KIND,
    title: SOUL_AT_PEACE_TITLE, visible: true, data: { ...SOUL_AT_PEACE_DEFAULTS } };
}

// Older home layouts had this content nested under News & Events. Insert one
// independent block directly after that slot, without moving any native slots.
// Keep hidden records in the input until after this step so they stay hidden.
export function withSoulAtPeaceSection(slug, sections) {
  if (slug !== '/' || !Array.isArray(sections) || sections.some(s => s?.kind === SOUL_AT_PEACE_KIND)) return sections;
  const index = sections.findIndex(isNewsEventsSlot);
  if (index < 0) return sections;
  const next = [...sections];
  next.splice(index + 1, 0, { ...defaultSoulAtPeaceSection(), visible: sections[index].visible !== false });
  return next;
}

// Equivalent upgrade for database rows. Public filtering happens afterwards.
export function withSoulAtPeaceRows(path, rows) {
  if (path !== '/' || !Array.isArray(rows) || rows.some(s => s?.section_type === SOUL_AT_PEACE_KIND)) return rows;
  const index = rows.findIndex(isNewsEventsSlot);
  if (index < 0) return rows;
  const next = [...rows];
  next.splice(index + 1, 0, {
    section_key: SOUL_AT_PEACE_KIND, source_key: '', section_type: SOUL_AT_PEACE_KIND,
    title: SOUL_AT_PEACE_TITLE, is_published: rows[index].is_published,
    payload: { data: { ...SOUL_AT_PEACE_DEFAULTS } },
  });
  return next;
}
