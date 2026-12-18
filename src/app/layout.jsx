import './globals.css';
import { Inter } from 'next/font/google';
import { getPublicSeoDefaults } from '@/server/public-seo-defaults';
import { formatSeoTitle, formatSeoDescription, resolveAbsoluteUrl } from '@/lib/seo';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
});

export async function generateMetadata() {
  const settings = await getPublicSeoDefaults();
  const site = (settings.canonical_domain || process.env.NEXT_PUBLIC_SITE_URL || 'https://www.khudii.com').replace(/\/+$/, '');
  const title = formatSeoTitle(settings.meta_title || "Khudii - Pakistan's Digital Welfare Platform");
  const description = formatSeoDescription(settings.meta_description, "Pakistan's digital platform for welfare organizations");
  const ogImage = resolveAbsoluteUrl(settings.og_image || '/Khudii.webp', site);
  const twitterHandle = settings.twitter_handle
    ? (String(settings.twitter_handle).startsWith('@') ? String(settings.twitter_handle) : `@${settings.twitter_handle}`)
    : '@khudii';
  return {
    metadataBase: new URL(site),
    title: { default: title, template: '%s' },
    description,
    keywords: settings.meta_keywords || 'khudii, pakistan, welfare, charity, community support',
    robots: { index: settings.allow_indexing !== false, follow: settings.allow_indexing !== false },
    verification: {
      ...(settings.google_site_verification ? { google: settings.google_site_verification } : {}),
      ...(settings.bing_site_verification ? { other: { 'msvalidate.01': settings.bing_site_verification } } : {})
    },
    icons: { icon: settings.favicon || '/siteicon.png', apple: settings.favicon || '/siteicon.png' },
    openGraph: {
      type: 'website',
      locale: 'en_PK',
      siteName: 'Khudii',
      title: formatSeoTitle(settings.og_title || title),
      description: formatSeoDescription(settings.og_description || description),
      images: [{ url: ogImage, width: 1200, height: 630, alt: 'Khudii Digital Welfare Platform' }]
    },
    twitter: {
      card: settings.twitter_card || 'summary_large_image',
      site: twitterHandle,
      creator: twitterHandle,
      title: formatSeoTitle(settings.og_title || title),
      description: formatSeoDescription(settings.og_description || description),
      images: [ogImage]
    }
  };
}

export default async function RootLayout({ children }) {
  const settings = await getPublicSeoDefaults();
  const site = (settings.canonical_domain || process.env.NEXT_PUBLIC_SITE_URL || 'https://www.khudii.com').replace(/\/+$/, '');
  const sameAs = Array.isArray(settings.sameAs) && settings.sameAs.length > 0
    ? settings.sameAs
    : ['https://www.facebook.com/Khudiioficial'];
  const rootWebsiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${site}/#website`,
    url: `${site}/`,
    name: 'Khudii',
    description: "Pakistan's digital welfare platform connecting donors, volunteers, and verified NGOs.",
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${site}/organizations?search={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    },
    publisher: {
      '@type': 'NGO',
      '@id': `${site}/#organization`,
      name: 'Khudii',
      url: `${site}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${site}/siteicon.png`
      },
      email: settings.contactEmail || 'info@khudii.com',
      telephone: settings.contactPhone || '+923198548344',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Lahore',
        addressRegion: 'Punjab',
        addressCountry: 'PK'
      },
      sameAs
    }
  };

  return (
    <html lang="en" className={inter.className}>
      <head>
        <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://media.khudii.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://i.ytimg.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://media.khudii.com" />
        <link rel="dns-prefetch" href="https://img.youtube.com" />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href="/api/global-css" data-source="cms-global-css" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(rootWebsiteJsonLd).replace(/</g, '\\u003c') }}
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
