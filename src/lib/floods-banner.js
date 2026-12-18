// Shared CMS contract for the independent Floods in Pakistan fixed-background banner section.
export const FLOODS_BANNER_KIND = 'floods-banner';
export const FLOODS_BANNER_TITLE = 'Floods in Pakistan';
export const FLOODS_BANNER_DEFAULTS = Object.freeze({
  heading: 'Floods in Pakistan',
  body: 'At KHUDII, we are working tirelessly to support communities devastated by the recent floods in Pakistan. Thousands of families have lost their homes, livelihoods, and access to basic necessities. Your donation can help rebuild lives — by providing shelter, food, clean water, and long-term rehabilitation support. Together, we can restore hope and bring relief to those who need it most.',
  image: '',
  buttonText: 'Donate Now',
  buttonUrl: '/donate-now',
});

export const FLOODS_BANNER_TEXT_LIMITS = Object.freeze({
  heading: 250,
  body: 25000,
  image: 1000,
  buttonText: 100,
  buttonUrl: 1000,
});

const URL_FIELDS = new Set(['image', 'buttonUrl']);

export function isFloodsBannerUrl(value) {
  if (typeof value !== 'string' || value.length > 1000 || /[\\\x00-\x20\x7f]/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname && !url.username && !url.password);
  } catch {
    return false;
  }
}

export function floodsBannerData(data) {
  const out = { ...FLOODS_BANNER_DEFAULTS };
  for (const key of Object.keys(out)) {
    if (typeof data?.[key] === 'string') out[key] = data[key];
  }
  return out;
}

export function floodsBannerErrors(data) {
  const errors = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { data: 'Section data must be an object.' };
  for (const [key, limit] of Object.entries(FLOODS_BANNER_TEXT_LIMITS)) {
    if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
    const value = data[key];
    if (typeof value !== 'string' || value.length > limit) {
      errors[key] = `Use text of at most ${limit} characters.`;
    } else if (URL_FIELDS.has(key) && value.trim() && !isFloodsBannerUrl(value.trim())) {
      errors[key] = 'Use a local path beginning with / or a valid HTTP(S) URL.';
    }
  }
  const d = floodsBannerData(data);
  if (Boolean(d.buttonText.trim()) !== Boolean(d.buttonUrl.trim())) {
    errors.buttonUrl = 'Enter both a button label and URL, or clear both to hide the button.';
  }
  return errors;
}

export function cleanFloodsBannerData(data) {
  const d = floodsBannerData(data);
  return Object.fromEntries(Object.entries(d).map(([key, value]) => [key, value.trim()]));
}

export function isStoriesSlot(section) {
  return section?.source === 'stories' || section?.source_key === 'stories' || section?.id === 'stories' || section?.section_key === 'stories' ||
    /^success\s+stories$/i.test(String(section?.title || '').trim());
}

export function defaultFloodsBannerSection() {
  return {
    id: FLOODS_BANNER_KIND,
    source: '',
    kind: FLOODS_BANNER_KIND,
    title: FLOODS_BANNER_TITLE,
    visible: true,
    data: { ...FLOODS_BANNER_DEFAULTS },
  };
}

// Older home layouts had this fixed-background banner nested inside Success Stories.
// Insert one independent block directly after that slot without moving any native slots.
export function withFloodsBannerSection(slug, sections) {
  if (slug !== '/' || !Array.isArray(sections) || sections.some(s => s?.kind === FLOODS_BANNER_KIND)) return sections;
  const index = sections.findIndex(isStoriesSlot);
  if (index < 0) return sections;
  const next = [...sections];
  next.splice(index + 1, 0, { ...defaultFloodsBannerSection(), visible: sections[index].visible !== false });
  return next;
}
