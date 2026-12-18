'use client';
import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { youtubeVideoId } from '@/server/shared/youtube.js';
import { trackKhudiiEvent } from '@/lib/analytics-client';
import PodcastCollection from '@/components/podcast/PodcastCollection';
import SoulAtPeaceSection from '@/components/SoulAtPeaceSection';
import FloodsBannerSection from '@/components/FloodsBannerSection';

export const Crousel = dynamic(() => import('@/legacy/public/componets/crousel/Crousel'), { ssr: false });
const DifferentOrganizations = dynamic(() => import('@/legacy/public/componets/DifferentOrganizations/DifferentOrganizations'), { ssr: false });
const Blogs = dynamic(() => import('@/legacy/public/componets/Blogs/Blogs'), { ssr: false });
const SuccessStories = dynamic(() => import('@/legacy/public/componets/SuccessStories/SuccessStories'), { ssr: false });

const base = process.env.NEXT_PUBLIC_BACKEND_PATH || '/api-app';

function CmsFaqSection({
  heading,
  description,
  limit,
  selectedIds,
  manualItems,
  showTitle = true,
  showButton = true,
  buttonText,
  buttonUrl,
}) {
  const [faqs, setFaqs] = useState(manualItems && manualItems.length > 0 ? manualItems : []);
  const [openIdx, setOpenIdx] = useState(null);

  useEffect(() => {
    if (manualItems && manualItems.length > 0 && (!selectedIds || selectedIds.length === 0)) return;
    fetch(`${base}/api/faqs`, { cache: 'no-store' })
      .then(r => r.json())
      .then(res => {
        let list = Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []);
        if (Array.isArray(selectedIds) && selectedIds.length > 0) {
          const set = new Set(selectedIds.map(String));
          list = list.filter(f => set.has(String(f.id)));
        }
        if (limit && limit !== 'all' && Number(limit) > 0) {
          list = list.slice(0, Number(limit));
        }
        if (list.length > 0) setFaqs(list);
      })
      .catch(() => {});
  }, [limit, selectedIds, manualItems]);

  return (
    <section className="w-full py-12 md:py-16 bg-slate-50">
      <div className="max-w-4xl mx-auto px-5">
        {(showTitle !== false && Boolean(heading)) || (showButton !== false && Boolean(buttonText)) ? (
          <div className="relative mb-8">
            <div className="flex items-center justify-between">
              <div className="flex-shrink-0 invisible hidden sm:block w-36" aria-hidden="true">
                <span>spacer</span>
              </div>

              <div className="flex-1 text-center">
                {showTitle !== false && Boolean(heading) && (
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#02236E] text-center block m-0">
                    {heading}
                  </h2>
                )}
                {description && <p className="text-sm text-slate-600 mt-1 m-0">{description}</p>}
              </div>

              <div className="shrink-0">
                {showButton !== false && Boolean(buttonText) && (
                  <a
                    href={buttonUrl || '/faqs'}
                    target={buttonUrl && /^https?:\/\//i.test(buttonUrl) ? '_blank' : undefined}
                    rel={buttonUrl && /^https?:\/\//i.test(buttonUrl) ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center font-medium group bg-[#02236E] px-4 py-2 rounded-xl text-white hover:bg-blue-900 transition-colors text-xs shrink-0 no-underline shadow-xs"
                    aria-label={buttonText}
                  >
                    <span>{buttonText}</span>&nbsp;
                    <svg
                      className="w-4 h-4 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : null}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            const q = faq.question || faq.title;
            const a = faq.answer || faq.description;
            return (
              <div key={faq.id || idx} className="p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between text-left gap-4 font-bold text-slate-900 hover:text-[#02236E] transition-colors"
                >
                  <span className="text-sm sm:text-base">{q}</span>
                  <span className={`text-slate-400 transform transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>▼</span>
                </button>
                {isOpen && (
                  <div className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-wrap animate-in fade-in-50 duration-150">
                    {a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CmsVideo({ url, title, sectionId }) {
  const [playing, setPlaying] = useState(false);
  const id = youtubeVideoId(url);
  if (!id) return url ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">{title || 'Open linked video'}</a> : null;
  return <div className="aspect-video overflow-hidden rounded-2xl bg-[#02236E]">{playing ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={title || 'Khudii video'} className="h-full w-full" loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : <button type="button" onClick={() => { trackKhudiiEvent('video_play', 'videos', sectionId); setPlaying(true); }} className="relative flex h-full w-full items-center justify-center"><img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} className="absolute inset-0 h-full w-full object-cover" loading="lazy" alt={title ? `${title} video preview` : 'Khudii video preview'} /><span className="relative rounded-full bg-[#02236E] px-6 py-4 text-sm font-bold text-white shadow-lg">Play video</span></button>}</div>;
}
export function CmsAddedSection({ item }) {
  const d = item.data || {}, items = Array.isArray(d.items) ? d.items : [];
  if (item.kind === 'divider') return <div data-khudii-section={item.id} aria-hidden="true" className="mx-auto my-10 max-w-7xl border-t border-slate-200" />;
  if (item.kind === 'soul-at-peace') return <SoulAtPeaceSection data={d} sectionId={item.id} />;
  if (item.kind === 'floods-banner') return <FloodsBannerSection data={d} sectionId={item.id} />;
  if (item.kind === 'podcast-grid') return <div data-khudii-section={item.id}><PodcastCollection heading={d.heading || 'Podcast episodes'} description={d.body || d.description || ''} limit={d.limit} selectedIds={d.selectedIds} showTitle={d.showTitle !== false && Boolean(d.heading)} showButton={d.showButton !== false && Boolean(d.buttonText)} buttonText={d.buttonText} buttonUrl={d.buttonUrl} /></div>;
  if (item.kind === 'carousel') return <div data-khudii-section={item.id}><Crousel bannerIds={d.bannerIds} /></div>;
  if (item.kind === 'organizations') return <div data-khudii-section={item.id}><DifferentOrganizations heading={d.heading} description={d.body || d.description || ''} limit={d.limit} selectedIds={d.selectedIds} showTitle={d.showTitle !== false && Boolean(d.heading)} showButton={d.showButton !== false && Boolean(d.buttonText)} buttonText={d.buttonText} buttonUrl={d.buttonUrl} /></div>;
  if (item.kind === 'blogs') return <div data-khudii-section={item.id}><Blogs heading={d.heading} description={d.body || d.description || ''} limit={d.limit} selectedIds={d.selectedIds} showTitle={d.showTitle !== false && Boolean(d.heading)} showButton={d.showButton !== false && Boolean(d.buttonText)} buttonText={d.buttonText} buttonUrl={d.buttonUrl} /></div>;
  if (item.kind === 'stories') return <div data-khudii-section={item.id}><SuccessStories heading={d.heading} description={d.body || d.description || ''} limit={d.limit} selectedIds={d.selectedIds} showTitle={d.showTitle !== false && Boolean(d.heading)} showButton={d.showButton !== false && Boolean(d.buttonText)} buttonText={d.buttonText} buttonUrl={d.buttonUrl} /></div>;
  if (item.kind === 'faq') return <div data-khudii-section={item.id}><CmsFaqSection heading={d.heading || 'Frequently Asked Questions'} description={d.body || d.description || ''} limit={d.limit} selectedIds={d.selectedIds} manualItems={items} showTitle={d.showTitle !== false && Boolean(d.heading)} showButton={d.showButton !== false && Boolean(d.buttonText)} buttonText={d.buttonText} buttonUrl={d.buttonUrl} /></div>;
  const hero = item.kind === 'hero', cta = ['cta', 'form-link', 'notice'].includes(item.kind);
  const gridTypes = ['cards', 'gallery', 'logos', 'testimonials', 'people', 'stats', 'steps', 'timeline', 'social-links', 'downloads', 'video-grid', 'faq'];
  const background = hero ? 'bg-[#02236E] text-white' : cta ? 'bg-blue-50 text-[#02236E]' : 'bg-white text-[#02236E]';
  const isImageText = item.kind === 'image-text';
  const button = d.showButton!==false && d.buttonText && d.buttonUrl && item.kind !== 'embed' ? (
    <a
      href={d.buttonUrl}
      target={typeof d.buttonUrl === 'string' && /^https?:\/\//i.test(d.buttonUrl) ? '_blank' : undefined}
      rel={typeof d.buttonUrl === 'string' && /^https?:\/\//i.test(d.buttonUrl) ? 'noopener noreferrer' : undefined}
      className={`mt-6 inline-block rounded-xl px-6 py-3 text-sm font-semibold ${hero ? 'bg-white text-[#02236E]' : 'bg-[#02236E] text-white'}`}
    >
      {d.buttonText}
    </a>
  ) : null;
  return <section data-khudii-section={item.id} aria-label={d.heading || item.title} className={`${background} py-12 md:py-16`}>
    <div className="mx-auto max-w-7xl px-5">
      <div className={isImageText ? 'grid items-center gap-8 md:grid-cols-2' : ''}>
        {d.image && <img loading="lazy" src={d.image} alt={d.imageAlt || d.heading || ''} className={`max-h-[480px] w-full rounded-2xl object-cover ${isImageText ? 'md:order-1' : 'mb-7'}`} />}
        <div>{d.subheading && <p className="mb-2 text-sm font-semibold uppercase tracking-wider">{d.subheading}</p>}{d.showTitle!==false && d.heading && <h2 className="mb-5 text-3xl font-bold md:text-4xl">{d.heading}</h2>}{d.body && <div className="max-w-4xl whitespace-pre-wrap text-base leading-8">{d.body}</div>}{button}</div>
      </div>
      {item.kind === 'embed' && d.buttonUrl && <div className="mt-7 max-w-4xl"><CmsVideo url={d.buttonUrl} title={d.heading} sectionId={item.id} /></div>}
      {gridTypes.includes(item.kind) && items.length > 0 && <div className={`mt-8 grid gap-5 ${item.kind === 'faq' || item.kind === 'steps' || item.kind === 'timeline' ? 'md:grid-cols-1' : item.kind === 'logos' ? 'sm:grid-cols-3 lg:grid-cols-5' : item.kind === 'video-grid' ? 'md:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {items.map((entry, i) => {
          const link = entry.url && <a href={entry.url} className="mt-3 inline-block text-sm font-semibold text-[#02236E] underline">{item.kind === 'downloads' ? 'Open resource' : item.kind === 'social-links' ? 'Visit channel' : 'Learn more'}</a>;
          if (item.kind === 'faq') return <details key={i} className="rounded-xl border border-slate-200 bg-white p-5 text-[#02236E]"><summary className="cursor-pointer font-semibold">{entry.title}</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-7">{entry.description}</p></details>;
          if (item.kind === 'video-grid') return <div key={i} className="space-y-3"><CmsVideo url={entry.url} title={entry.title} sectionId={item.id} />{entry.title && <h3 className="text-lg font-semibold">{entry.title}</h3>}{entry.description && <p className="text-sm text-slate-600">{entry.description}</p>}</div>;
          return <article key={i} className={`rounded-2xl border border-slate-200 p-5 text-[#02236E] ${item.kind === 'logos' ? 'bg-white text-center' : item.kind === 'stats' ? 'bg-blue-50 text-center' : 'bg-white'}`}>
            {['steps', 'timeline'].includes(item.kind) && <span className="mb-3 inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-700">{i + 1}</span>}
            {entry.image && <img src={entry.image} alt={entry.imageAlt || entry.title || ''} loading="lazy" className={`mb-4 w-full object-contain ${item.kind === 'logos' ? 'h-24' : item.kind === 'people' ? 'h-48 object-cover' : 'h-40'}`} />}
            {entry.title && <h3 className={`${item.kind === 'stats' ? 'text-3xl' : 'text-xl'} font-bold`}>{entry.title}</h3>}
            {entry.description && <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{entry.description}</p>}
            {link}
          </article>;
        })}
      </div>}
    </div>
  </section>;
}
