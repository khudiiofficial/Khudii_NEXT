'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
const Component = dynamic(() => import('@/legacy/admin/Pages/Event_description/Event_description'), { ssr: false });
export default function Page() {
  return <>
    <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-slate-700">
      <p className="font-semibold text-[#02236E]">Soul at Peace has moved to the page builder.</p>
      <p className="mt-1">The form below is retained for legacy records only. To update the public homepage section, open Pages, edit Home, and select Soul at Peace under Sections.</p>
      <Link href="/admin-app/dashboard/pages" className="mt-2 inline-block font-semibold text-[#02236E] underline">Open Pages</Link>
    </div>
    <Component />
  </>;
}
