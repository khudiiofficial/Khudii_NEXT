import Link from 'next/link';
import { CheckCircle2, ShieldCheck, ArrowRight, HeartHandshake } from 'lucide-react';
import { HOME_AEO_DATA, SEO_PAGE_CONTENT } from '@/lib/seo';

/**
 * Compact above-the-fold Server Component bar providing a visible distinct H1,
 * scannable opening value statement, and direct primary CTAs.
 */
// export function HomeHeroTrustBar() {
//   const seo = SEO_PAGE_CONTENT.home;
//   return (
//     <section
//       aria-label="Khudii Platform Overview"
//       className="border-b border-slate-200 bg-gradient-to-r from-[#f8fafc] via-white to-[#eef2ff] py-3.5 px-4 sm:px-6"
//     >
//       <div className="mx-auto flex max-w-[1280px] flex-col gap-3 md:flex-row md:items-center md:justify-between">
//         <div className="min-w-0">
//           <h1 className="m-0 text-lg font-extrabold tracking-tight text-[#02236E] sm:text-xl lg:text-2xl">
//             {seo.h1}
//           </h1>
//           <p className="mt-1 mb-0 text-xs sm:text-sm text-slate-700 leading-relaxed">
//             <strong>Khudii</strong> is Pakistan&apos;s digital welfare platform uniting verified NGOs, donors, and volunteers with <strong>0% commission</strong>.
//           </p>
//         </div>
//         <div className="flex flex-wrap items-center gap-2.5 shrink-0">
//           <Link
//             href="/donate-now"
//             className="inline-flex items-center gap-1.5 rounded-xl bg-[#ed0026] px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-[#c40019]"
//           >
//             <HeartHandshake size={16} aria-hidden="true" />
//             <span>Donate Direct</span>
//           </Link>
//           <Link
//             href="/organizations"
//             className="inline-flex items-center gap-1.5 rounded-xl border border-[#02236E] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#02236E] transition hover:bg-blue-50"
//           >
//             <span>Explore Verified NGOs</span>
//             <ArrowRight size={15} aria-hidden="true" />
//           </Link>
//         </div>
//       </div>
//     </section>
//   );
// }

/**
 * Server-rendered E-E-A-T, How-To steps, sector summary table, and visible FAQs
 * aligned 1:1 with the homepage Schema.org @graph and FAQPage JSON-LD.
 */
export default function HomeAeoOverview({ updatedDate = HOME_AEO_DATA.updatedDate }) {
  const seo = SEO_PAGE_CONTENT.home;
  return (
    <section
      id="how-khudii-works"
      aria-labelledby="khudii-overview-heading"
      className="border-t border-slate-200 bg-[#f8fafc] py-12 px-4 sm:px-6 text-slate-800"
    >
      <div className="mx-auto max-w-[1280px] space-y-10">
        {/* Intro + E-E-A-T Freshness Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-5">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#02236E]">
              <ShieldCheck size={16} className="text-[#ed0026]" aria-hidden="true" />
              Verified by Khudii Welfare Compliance Team
            </span>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span>
                Last Updated: <time dateTime={updatedDate}>{updatedDate}</time>
              </span>
              <span aria-hidden="true">•</span>
              <Link href="/certifications" className="font-semibold text-[#02236E] hover:underline">
                View Governance &amp; Sources
              </Link>
            </div>
          </div>

          <h2 id="khudii-overview-heading" className="text-2xl sm:text-3xl font-bold text-[#02236E] mb-3">
            {seo.h2}
          </h2>
          <div className="grid gap-3 md:grid-cols-2 text-sm sm:text-base leading-relaxed text-slate-700">
            {seo.paragraphs.map((p, idx) => (
              <p key={idx} className="m-0">
                {p}
              </p>
            ))}
          </div>
        </div>

        {/* 3-Step How It Works */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-[#02236E] mb-2">
            How to Support Verified Welfare Organizations in 3 Steps
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Follow these steps to verify an initiative and send help directly.
          </p>
          <ol className="grid gap-4 md:grid-cols-3 list-none p-0 m-0">
            {HOME_AEO_DATA.steps.map((step, idx) => (
              <li
                key={step.name}
                className="rounded-xl border border-slate-200 bg-[#f8fafc] p-5"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#02236E] text-xs font-bold text-white mb-3">
                  {idx + 1}
                </span>
                <h3 className="text-base font-bold text-[#02236E] mb-1.5">{step.name}</h3>
                <p className="text-sm text-slate-600 leading-relaxed m-0">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Impact & Verification Snapshot Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-[#02236E] mb-2">
            Core Welfare Sectors &amp; Accountability Standards
          </h2>
          <p className="text-sm text-slate-600 mb-5">
            Summary of priority humanitarian focus areas across Khudii&apos;s partner directory.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#02236E]/15 bg-[#f8fafc] text-[#02236E]">
                  <th className="p-3.5 font-bold">Sector</th>
                  <th className="p-3.5 font-bold">Primary Field Scope</th>
                  <th className="p-3.5 font-bold">Verification &amp; Trust Standard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {HOME_AEO_DATA.sectorTable.map((row) => (
                  <tr key={row.sector} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-semibold text-[#02236E] whitespace-nowrap">{row.sector}</td>
                    <td className="p-3.5 text-slate-700">{row.coverage}</td>
                    <td className="p-3.5 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" aria-hidden="true" />
                        <span>{row.standard}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Visible FAQ Accordion matching FAQPage JSON-LD */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#02236E] m-0">
              Frequently Asked Questions
            </h2>
            <Link href="/faqs" className="text-sm font-semibold text-[#02236E] hover:underline">
              Browse all FAQs &rarr;
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {HOME_AEO_DATA.faqs.map((faq) => (
              <details key={faq.question} className="group py-4">
                <summary className="cursor-pointer list-none font-bold text-[#02236E] flex items-center justify-between gap-4 text-sm sm:text-base">
                  <span>{faq.question}</span>
                  <span className="text-xs font-semibold text-slate-500 group-open:hidden">Read answer</span>
                </summary>
                <p className="mt-2.5 text-sm text-slate-700 leading-relaxed m-0">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
