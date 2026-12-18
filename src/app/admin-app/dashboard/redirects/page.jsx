import { Suspense } from 'react';
import RedirectsClient from '@/components/admin/RedirectsClient';

export const dynamic = 'force-dynamic';

export default async function RedirectsPage({ searchParams }) {
  const resolved = await searchParams;
  const initialTab = resolved?.tab === 'redirects' ? 'redirects' : '404';
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading Redirects &amp; 404 Center...</div>}>
      <RedirectsClient initialTab={initialTab} />
    </Suspense>
  );
}
