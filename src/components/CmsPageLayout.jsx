 'use client';
import React, {useEffect,useMemo,useState} from 'react';
import {CMS_PAGES,defaultSections} from '@/lib/cms-registry';
import {fromV2,reconcileSections,isCarousel} from '@/lib/cms-section-reconciliation';
import {PageTabsV2} from '@/components/CmsV2Sections';
import {CmsAddedSection,Crousel} from './CmsAddedSection';
const base=process.env.NEXT_PUBLIC_BACKEND_PATH||'/api-app';
/** Preserve existing frontend JSX; saved CMS order controls the native slots and new blocks. */
export default function CmsPageLayout({ slug, children }) {
  const originals = React.Children.toArray(children).filter(React.isValidElement);
  const definition = CMS_PAGES.find(p => p.slug === slug);
  const defaults = useMemo(() => defaultSections(slug), [slug]);
  const [saved, setSaved] = useState(null);
  const [dynamicSections, setDynamicSections] = useState(null);
  useEffect(() => {
    let alive = true;
    setSaved(null);setDynamicSections(null);
    fetch(`${base}/cms/page?slug=${encodeURIComponent(slug)}`,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(alive&&Array.isArray(j?.sections))setSaved(j.sections);}).catch(()=>{});
    if(slug!=='@global'&&!slug.includes('['))fetch(`${base}/cms/v2/page?path=${encodeURIComponent(slug)}`,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(alive&&j?.data)setDynamicSections(j.data);}).catch(()=>{});
    return()=>{alive=false;};
  },[slug]);
  if(!definition)return <>{children}</>;
  const rows=dynamicSections&&(dynamicSections.sections.length||dynamicSections.hidden_sections?.length)?[...dynamicSections.sections,...(dynamicSections.hidden_sections||[])].sort((a,b)=>a.sort_order-b.sort_order||a.id-b.id).map(fromV2).filter(s=>!s.tabId):saved||defaults;
  const {sections}=reconcileSections(slug,rows);
  return <>{sections.map(s=>{
    if(s.visible===false&&s.source!=='body')return null;
    const idx=definition.sections.findIndex(d=>d.key===s.source);
    if(isCarousel(s))return <Crousel key={s.id} bannerIds={s.data?.bannerIds}/>;
    if(s.kind!=='existing'&&s.kind!=='form')return <CmsAddedSection key={s.id} item={s}/>;
    return idx>=0&&originals[idx]?<React.Fragment key={s.id}>{originals[idx]}</React.Fragment>:null;
  })}{originals.slice(definition.sections.length).map((node,i)=><React.Fragment key={`extra-${i}`}>{node}</React.Fragment>)}{dynamicSections?.tabs?.some(t=>!t.parent_tab_id)&&<PageTabsV2 tabs={dynamicSections.tabs.filter(t=>!t.parent_tab_id)} allTabs={dynamicSections.tabs} sections={dynamicSections.sections}/>}</>;
}
