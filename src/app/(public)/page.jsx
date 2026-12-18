import ClientPage from './page.client';
import {generateKhudiiPageMetadata} from '@/server/seo-intelligence';
import {SEO_PAGE_CONTENT} from '@/lib/seo';
import PublicSeoJsonLd from '@/components/PublicSeoJsonLd';
// import HomeAeoOverview, {HomeHeroTrustBar} from '@/components/HomeAeoOverview';

export const dynamic='force-dynamic';
export async function generateMetadata(){
  return generateKhudiiPageMetadata('/', "Khudii - Pakistan's Digital Welfare Platform");
}
export default function Page(){
  const seo = SEO_PAGE_CONTENT.home;
  return (
    <>
      <PublicSeoJsonLd
        path="/"
        entity={{
          type: 'WebPage',
          title: "Khudii - Pakistan's Digital Welfare Platform",
          description: seo.paragraphs?.[0],
        }}
      />
      {/* <HomeHeroTrustBar /> */}
      <ClientPage />
      {/* <HomeAeoOverview /> */}
    </>
  );
}
