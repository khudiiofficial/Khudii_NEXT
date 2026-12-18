'use client';
import { useState } from 'react';
import {CmsAddedSection} from './CmsAddedSection';
import {fromV2,reconcileSections} from '@/lib/cms-section-reconciliation';

function Section({ section }) {
  return <CmsAddedSection item={fromV2(section)}/>;
}
function TabBranch({ tab, tabs, sections, depth = 0 }) {
  const kids = tabs.filter(t => Number(t.parent_tab_id) === Number(tab.id));
  return <div className="space-y-4"><h3 className="text-xl font-bold">{tab.label}</h3>{reconcileSections(null,sections.filter(s => Number(s.tab_id) === Number(tab.id)).map(fromV2)).sections.map(s => <CmsAddedSection key={s.id} item={s} />)}{kids.length > 0 && <PageTabsV2 tabs={kids} sections={sections} allTabs={tabs} depth={depth + 1} />}</div>
}
export function PageTabsV2({ tabs = [], sections = [], allTabs = tabs, depth = 0 }) {
  const [current, setCurrent] = useState(null);
  const active = tabs.find(t => t.id === current) || tabs[0];
  if (!active || depth > 8) return null;
  return <section aria-label="Page tabs" className="mx-auto my-8 max-w-7xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-8"><div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4" role="tablist">{tabs.map(t => <button type="button" key={t.id} role="tab" id={`cms-tab-${t.id}`} aria-selected={active.id === t.id} aria-controls={`cms-tabpanel-${t.id}`} className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${active.id === t.id ? 'bg-[#02236E] text-white' : 'bg-slate-100 text-slate-700 hover:bg-blue-50'}`} onClick={() => setCurrent(t.id)}>{t.label}</button>)}</div><div role="tabpanel" id={`cms-tabpanel-${active.id}`} aria-labelledby={`cms-tab-${active.id}`} className="pt-6"><TabBranch tab={active} tabs={allTabs} sections={sections} depth={depth} /></div></section>;
}
export default function CmsV2Sections({ page }) {
  const tabs = page.tabs || [], sections = page.sections || [];
  const topLevel = sections.filter(s => !s.tab_id), rootTabs = tabs.filter(t => !t.parent_tab_id);
  return <div id="cms-v2-page" className="min-h-[40vh]">{topLevel.length === 0 && <div className="mx-auto max-w-7xl px-5 py-12"><h1 className="text-4xl font-bold">{page.title}</h1></div>}{reconcileSections(null,topLevel.map(fromV2)).sections.map(s => <CmsAddedSection key={s.id} item={s} />)}{rootTabs.length > 0 && <PageTabsV2 tabs={rootTabs} allTabs={tabs} sections={sections} />}</div>;
}
