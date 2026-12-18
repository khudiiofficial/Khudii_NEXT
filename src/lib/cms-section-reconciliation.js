import {CMS_PAGES,defaultSections} from './cms-registry.js';
import {withSoulAtPeaceSection} from './soul-at-peace.js';
import {withFloodsBannerSection} from './floods-banner.js';
const aliases={'podcast-grid':['episodes'],'blogs':['listing','blogs'],'organizations':['directory','organizations'],'stories':['stories'],'faq':['faq-list'],'carousel':['carousel'],'video-grid':['gallery']};
export const isCarousel = s => s?.kind==='carousel'||s?.source==='carousel'||/^hero carousel(s)?$/i.test(s?.title||'');
export function nativeSlot(slug,s){const defs=CMS_PAGES.find(p=>p.slug===slug)?.sections||[];if(s.tabId)return null;return defs.find(d=>d.key===s.source)?.key||defs.find(d=>d.title.toLowerCase()===String(s.title||'').toLowerCase())?.key||defs.find(d=>(aliases[isCarousel(s)?'carousel':s.kind]||[]).includes(d.key))?.key||null;}
export function reconcileSections(slug,rows){const defaults=defaultSections(slug),seen=new Set(),ids=new Set(),sections=[],duplicates=[];
 for(const raw of rows||[]){const source=nativeSlot(slug,raw),s={...raw,...(source?{source}:{}),...(isCarousel(raw)?{kind:'carousel'}:{})};const key=source?`slot:${source}`:isCarousel(s)?`carousel:${s.tabId||0}`:null;
 if((key&&seen.has(key))||ids.has(s.id)){duplicates.push(s);continue;}if(key)seen.add(key);ids.add(s.id);sections.push(s);}
 for(const d of defaults){if(!seen.has(`slot:${d.source}`))sections.push({...d,...(isCarousel(d)?{kind:'carousel'}:{})});}
 return {sections:withFloodsBannerSection(slug,withSoulAtPeaceSection(slug,sections)),duplicates};}
export function fromV2(row){let payload=row.payload; if(typeof payload==='string'){try{payload=JSON.parse(payload);}catch{payload={};}}return {id:String(row.id),dbId:row.id,sectionKey:row.section_key,source:row.source_key||'',tabId:row.tab_id||null,revision:Number(row.revision||1),kind:row.section_type,title:row.title,visible:Boolean(row.is_published),data:payload?.data||payload||{}};}
