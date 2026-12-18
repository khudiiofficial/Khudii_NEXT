'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HandHeart } from 'lucide-react';
import { floodsBannerData, isFloodsBannerUrl } from '@/lib/floods-banner';

const APIPath = process.env.NEXT_PUBLIC_BACKEND_PATH || '/api-app';

export default function FloodsBannerSection({ data, sectionId, preview = false }) {
  const d = floodsBannerData(data);
  const [fallback, setFallback] = useState(null);

  useEffect(() => {
    if (preview || isFloodsBannerUrl(d.image.trim())) return;
    let alive = true;
    fetch(`${APIPath}/api/stories`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (alive && j?.data) setFallback(j.data);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [preview, d.image]);

  const bgImage = isFloodsBannerUrl(d.image.trim())
    ? d.image.trim()
    : isFloodsBannerUrl(String(fallback?.image_path || '').trim())
      ? String(fallback.image_path).trim()
      : '';
  const heading = d.heading.trim() || fallback?.title || '';
  const body = d.body.trim() || fallback?.description || '';
  const hasButton = Boolean(d.buttonText.trim() && isFloodsBannerUrl(d.buttonUrl.trim()));

  if (!heading && !body && !bgImage) return null;

  return (
    <section
      data-khudii-section={sectionId}
      aria-label={heading || 'Floods in Pakistan'}
      style={{
        ...(bgImage ? { backgroundImage: `url(${bgImage})` } : { backgroundColor: '#4b5563' }),
        backgroundSize: 'cover',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: preview ? 'scroll' : 'fixed',
        backgroundPosition: 'center',
      }}
      className="min-h-[420px] w-full"
    >
      <div className="flex min-h-[420px] w-full items-center bg-black/50 text-white">
        <div className="mx-auto w-full max-w-[1280px] px-5 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-[60%_40%]">
            <div className="flex flex-col gap-3">
              {heading && (
                <h2 className="text-xl font-bold text-white md:text-2xl lg:text-[32px]">
                  {heading}
                </h2>
              )}
              {body && (
                <p className="text-base leading-relaxed text-white md:text-lg lg:text-[22px]">
                  {body}
                </p>
              )}
              {hasButton && (
                <div className="pt-2">
                  {preview ? (
                    <span className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[25px] bg-[#CC0000] px-6 py-3 font-semibold text-white shadow-md">
                      {d.buttonText.trim()} <HandHeart size={18} aria-hidden="true" />
                    </span>
                  ) : (
                    <Link
                      href={d.buttonUrl.trim()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[25px] bg-[#CC0000] px-6 py-3 font-semibold text-white shadow-md transition hover:bg-[#b30000] hover:shadow-lg"
                    >
                      {d.buttonText.trim()} <HandHeart size={18} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </div>
            <div className="hidden lg:block" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
