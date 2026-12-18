'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  useEffect(() => {
    if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin-app/')) return;
    const path = window.location.pathname;
    fetch(`${process.env.NEXT_PUBLIC_BACKEND_PATH || '/api-app'}/api/traffic/404`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, referer: document.referrer || '' }),
      keepalive: true,
    }).catch(() => {});
  }, []);

  return (
    <section className="flex min-h-[70vh] items-center justify-center bg-[#f4f7fc] px-4 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg md:p-10">
        <div className="mb-5 inline-flex h-20 w-20 items-center justify-center rounded-full bg-[#02236E]/10 text-3xl font-black text-[#02236E]">
          404
        </div>
        <h1 className="text-2xl font-bold text-[#02236E] md:text-3xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 md:text-base">
          Oops! The page you are looking for does not exist, may have been moved, or is no longer available.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#02236E] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#033096]"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </button>
        </div>
      </div>
    </section>
  );
}
