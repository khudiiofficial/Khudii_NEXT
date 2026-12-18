'use client';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import PublicPage from '@/components/PublicPage';
const Component = dynamic(() => import('@/legacy/public/pages/AuthCalBack/AuthCallBack'), { ssr: true });
export default function Page() {
  return (
    <Suspense fallback={<div className="flex w-full h-80 items-center justify-center" aria-label="Loading page"><div className="w-10 h-10 border-4 border-[#e7001e] border-t-transparent rounded-full animate-spin" /></div>}>
      <PublicPage component={Component} seoPath="" passSeo={false} />
    </Suspense>
  );
}
