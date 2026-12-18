import {generateKhudiiContentMetadata, getPublicStoryBySlug} from '@/server/seo-intelligence';
import {resolveRedirect, recordServer404} from '@/server/site-diagnostics';
import {notFound,redirect,permanentRedirect} from 'next/navigation';
import ClientPage from './page.client';
import {plainText} from '@/lib/seo';
import PublicSeoJsonLd from '@/components/PublicSeoJsonLd';

export const dynamic='force-dynamic';
export async function generateMetadata({params}){
  const {slug}=await params;
  return generateKhudiiContentMetadata('stories',slug);
}
export default async function Page({params}){
  const {slug}=await params;
  const r=await resolveRedirect('/success-stories/'+slug);
  if(r){if(r.status===308||r.status===301)permanentRedirect(r.target);redirect(r.target);}
  
  const story = await getPublicStoryBySlug(slug);
  if(!story){await recordServer404('/success-stories/'+slug);notFound();}

  return (
    <>
      {story && (
        <PublicSeoJsonLd
          path={`/success-stories/${slug}`}
          entity={{
            type: 'VideoObject',
            title: story.title,
            description: story.meta_description || story.description,
            youtube_id: story.youtube_id,
            created_at: story.created_at,
          }}
        />
      )}
      {story && (
        <section className="sr-only" aria-label="Success Story Summary">
          <h2>{story.title} — Success Story Impact Overview</h2>
          <p>{plainText(story.description)}</p>
          <p>
            This inspiring success story highlights the transformative impact of verified welfare initiatives across Pakistan, supported by donors, humanitarian workers, and community volunteers on the Khudii platform.
          </p>
        </section>
      )}
      <ClientPage initialData={story} />
    </>
  );
}
