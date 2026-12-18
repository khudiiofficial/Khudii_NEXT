import { notFound, redirect, permanentRedirect } from 'next/navigation';
import { publicPageSeo } from '@/server/seo-intelligence';
import { getPublicSeoDefaults } from '@/server/public-seo-defaults';
import { getPublishedPodcastBySlug } from '@/server/podcast-controller';
import { resolveRedirect, recordServer404 } from '@/server/site-diagnostics';
import PodcastEpisodeCards from '@/components/podcast/PodcastEpisodeCards';
import CmsPageLayout from '@/components/CmsPageLayout';
import PageHeader from '@/legacy/public/componets/PageHeader/PageHeader';
import PublicSeoJsonLd from '@/components/PublicSeoJsonLd';
import { formatSeoTitle, formatSeoDescription, plainText } from '@/lib/seo';

export const dynamic='force-dynamic';
async function getEpisode(params){
  const {slug}=await params;
  if(!/^[a-zA-Z0-9_-]{1,180}$/.test(slug||''))return null;
  try{return await getPublishedPodcastBySlug(slug);}catch(e){console.error('[podcast detail]',e.message);return null;}
}
export async function generateMetadata({params}){
  const episode=await getEpisode(params);
  if(!episode)return {title:'Podcast episode not found',robots:{index:false,follow:false}};
  const path=`/podcast/${episode.slug}`;
  const [override,settings]=await Promise.all([publicPageSeo(path),getPublicSeoDefaults()]);
  const site=String(settings.canonical_domain||process.env.NEXT_PUBLIC_SITE_URL||'https://www.khudii.com').replace(/\/+$/,'');
  const title=formatSeoTitle(override?.meta_title||episode.seo_title||episode.title);
  const description=formatSeoDescription(override?.meta_description||episode.seo_description||episode.description, episode.title);
  const image=override?.og_image||episode.seo_image||`https://i.ytimg.com/vi/${episode.youtube_id}/hqdefault.jpg`;
  const index=settings.allow_indexing!==false&&!override?.noindex;
  return {
    title,
    description,
    robots:{index,follow:index},
    keywords:(override?.meta_keywords||episode.seo_keywords||'').split(',').map(v=>v.trim()).filter(Boolean),
    alternates:{canonical:site+path},
    openGraph:{
      type:'video.other',
      title,
      description,
      images:[image],
      url:site+path
    },
    twitter:{
      card:'summary_large_image',
      title,
      description,
      images:[image]
    }
  };
}
export default async function PodcastEpisodePage({params}){
  const {slug}=await params;
  const r=await resolveRedirect('/podcast/'+slug);
  if(r){if(r.status===308||r.status===301)permanentRedirect(r.target);redirect(r.target);}
  const episode=await getEpisode(params);if(!episode){await recordServer404('/podcast/'+slug);notFound();}
  const desc = plainText(episode.description || episode.seo_description || episode.title);
  return (
    <CmsPageLayout slug="/podcast/[slug]">
      <PageHeader title={episode.title} breadcrumbs={[{label:'Home',link:'/'},{label:'Podcast',link:'/podcast'},{label:episode.title}]}/>
      <section className="mx-auto max-w-4xl px-5 py-12">
        <h2 className="sr-only">Episode Overview & Video Player</h2>
        <PodcastEpisodeCards episodes={[episode]} single/>
        <div className="sr-only">
          <p>{desc}</p>
          <p>
            The Khudii Podcast features in-depth conversations with prominent humanitarians, medical directors, and community builders across Pakistan, fostering transparent welfare awareness and inspiring national solidarity.
          </p>
        </div>
        <PublicSeoJsonLd
          path={`/podcast/${episode.slug}`}
          entity={{
            type: 'VideoObject',
            title: episode.title,
            description: formatSeoDescription(desc, episode.title),
            thumbnailUrl: episode.seo_image || `https://i.ytimg.com/vi/${episode.youtube_id}/hqdefault.jpg`,
            youtube_id: episode.youtube_id,
          }}
        />
      </section>
    </CmsPageLayout>
  );
}
