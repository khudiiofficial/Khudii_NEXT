import {findPublishedPage} from '@/server/cms-v2/controller';
import {cmsV2Metadata} from '@/server/cms-v2/metadata';
import CmsV2Sections from '@/components/CmsV2Sections';
import {resolveRedirect, recordServer404} from '@/server/site-diagnostics';
import {notFound,redirect,permanentRedirect} from 'next/navigation';
import {
  generateKhudiiContentMetadata,
  getPublicOrganizationBySlug,
  getPublicBlogBySlug,
  getPublicCategoryBySlug,
  getPublicStoryBySlug,
} from '@/server/seo-intelligence';

export const dynamic='force-dynamic';
export async function generateMetadata({params}){
  const {slug}=await params;
  const path='/'+slug;
  const cmsMeta=await cmsV2Metadata(path).catch(()=>null);
  if(cmsMeta && cmsMeta.title)return cmsMeta;
  const [org,blog,category,story]=await Promise.all([
    getPublicOrganizationBySlug(slug),
    getPublicBlogBySlug(slug),
    getPublicCategoryBySlug(slug),
    getPublicStoryBySlug(slug),
  ]);
  if(org)return generateKhudiiContentMetadata('organizations',org.slug||slug);
  if(blog)return generateKhudiiContentMetadata('blogs',blog.slug||slug);
  if(category)return generateKhudiiContentMetadata('categories',category.slug||slug);
  if(story)return generateKhudiiContentMetadata('stories',story.slug||slug);
  return {title:'Page not found',robots:{index:false,follow:false}};
}
export default async function Page({params}){
  const {slug}=await params;
  const path='/'+slug;
  const r=await resolveRedirect(path);
  if(r){if(r.status===308||r.status===301)permanentRedirect(r.target);redirect(r.target);}
  const page=await findPublishedPage(path).catch(()=>null);
  if(page)return <CmsV2Sections page={page}/>;
  const [org,blog,category,story]=await Promise.all([
    getPublicOrganizationBySlug(slug),
    getPublicBlogBySlug(slug),
    getPublicCategoryBySlug(slug),
    getPublicStoryBySlug(slug),
  ]);
  if(org?.slug)permanentRedirect(`/organization/${org.slug}`);
  if(blog?.slug)permanentRedirect(`/blog/${blog.slug}`);
  if(category?.slug)permanentRedirect(`/categories/${category.slug}`);
  if(story?.slug)permanentRedirect(`/success-stories/${story.slug}`);
  await recordServer404(path);
  notFound();
}
