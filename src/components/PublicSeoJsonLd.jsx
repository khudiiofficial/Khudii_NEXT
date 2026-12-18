import { publicPageSeo } from '@/server/seo-intelligence';
import { getPublicSeoDefaults } from '@/server/public-seo-defaults';
import { getPageJsonLd, HOME_AEO_DATA } from '@/lib/seo';

function parseJsonSafe(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default async function PublicSeoJsonLd({ path = '/', entity = {} }) {
  const [row, defaults] = await Promise.all([
    publicPageSeo(path).catch(() => null),
    getPublicSeoDefaults().catch(() => ({})),
  ]);
  const customJsonLd = parseJsonSafe(row?.json_ld);
  const normalizedPath = String(path || '/').replace(/^\/+|\/+$/g, '').toLowerCase();
  const isHome = normalizedPath === '' || normalizedPath === 'home';

  const primaryJsonLd =
    customJsonLd && typeof customJsonLd === 'object' && customJsonLd['@context']
      ? customJsonLd
      : getPageJsonLd(path, {
          ...entity,
          canonical_url: row?.canonical_url || entity?.canonical_url,
          description: row?.meta_description || entity?.description,
          title: row?.meta_title || entity?.title,
          dateModified: row?.updated_at ? new Date(row.updated_at).toISOString().slice(0, 10) : undefined,
          sameAs: defaults?.sameAs,
          contactEmail: defaults?.contactEmail,
          contactPhone: defaults?.contactPhone,
        });

  const faqs = parseJsonSafe(row?.aeo_faqs);
  const customFaqs = Array.isArray(faqs)
    ? faqs.filter((f) => f?.question?.trim() && f?.answer?.trim())
    : [];
  const resolvedFaqs =
    customFaqs.length > 0
      ? customFaqs
      : isHome
        ? HOME_AEO_DATA.faqs
        : [];

  const faqJsonLd =
    resolvedFaqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: resolvedFaqs.map((f) => ({
            '@type': 'Question',
            name: f.question.trim(),
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer.trim(),
            },
          })),
        }
      : null;

  return (
    <>
      {primaryJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(primaryJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}
    </>
  );
}
