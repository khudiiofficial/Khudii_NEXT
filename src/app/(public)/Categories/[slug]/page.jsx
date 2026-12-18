import CategoryDetailRoute from '@/components/CategoryDetailRoute';
import {generateKhudiiContentMetadata, getPublicCategoryBySlug} from '@/server/seo-intelligence';
import {resolveRedirect, recordServer404} from '@/server/site-diagnostics';
import {notFound,redirect,permanentRedirect} from 'next/navigation';
import PublicSeoJsonLd from '@/components/PublicSeoJsonLd';

export const dynamic='force-dynamic';
export async function generateMetadata({params}){
  const {slug}=await params;
  return generateKhudiiContentMetadata('categories',slug);
}
export default async function Page({params}){
  const {slug}=await params;
  const found=await resolveRedirect('/categories/'+slug) || await resolveRedirect('/Categories/'+slug);
  if(found){if(found.status===308||found.status===301)permanentRedirect(found.target);redirect(found.target);}
  
  const category = await getPublicCategoryBySlug(slug);
  if(!category){await recordServer404('/categories/'+slug);notFound();}
  const name = category?.name || slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  return (
    <>
      <PublicSeoJsonLd
        path={`/categories/${slug}`}
        entity={{
          type: 'WebPage',
          title: `${name} Welfare Organizations in Pakistan | Khudii`,
          description: `Discover verified ${name} charities, non-profits, and welfare initiatives across Pakistan on Khudii.`,
        }}
      />
      <section className="sr-only" aria-label="Category Overview">
        <h1>{name} Welfare Organizations in Pakistan</h1>
        <h2>Overview of {name} Charities & Initiatives</h2>
        <p>
          Explore verified welfare organizations, charity initiatives, and non-profit projects specializing in {name} across Pakistan. Khudii connects donors and volunteers with authenticated community programs operating in Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, and Gilgit-Baltistan.
        </p>
        <p>
          Each listed organization undergoes rigorous verification to confirm valid legal registration, authentic leadership, and transparent service delivery for Pakistani communities in need.
        </p>
      </section>
      <CategoryDetailRoute />
    </>
  );
}
