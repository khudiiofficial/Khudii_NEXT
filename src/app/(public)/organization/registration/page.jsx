import ClientPage from './page.client';
import {generateKhudiiPageMetadata} from '@/server/seo-intelligence';
import {resolveRedirect} from '@/server/site-diagnostics';
import {redirect,permanentRedirect} from 'next/navigation';
import {SEO_PAGE_CONTENT} from '@/lib/seo';
import PublicSeoJsonLd from '@/components/PublicSeoJsonLd';

export const dynamic='force-dynamic';
export async function generateMetadata(){return generateKhudiiPageMetadata('/organization/registration','Organization Registration');}
export default async function Page(){
  const r=await resolveRedirect('/organization/registration');
  if(r){if(r.status===308)permanentRedirect(r.target);redirect(r.target);}
  const seo = SEO_PAGE_CONTENT['organization-registration'];
  return (
    <>
      <PublicSeoJsonLd
        path="/organization/registration"
        entity={{
          type: 'WebPage',
          title: 'Organization Registration | Khudii',
          description: seo?.paragraphs?.[0],
        }}
      />
      {seo && (
        <section className="sr-only" aria-label="Organization Registration">
          <h1>{seo.h1}</h1>
          <h2>{seo.h2}</h2>
          {seo.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </section>
      )}
      <ClientPage/>
    </>
  );
}
