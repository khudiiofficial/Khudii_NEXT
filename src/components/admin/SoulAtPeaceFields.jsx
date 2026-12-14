'use client';

import { useId } from 'react';
import ImageUploadWidget from '@/components/admin/ImageUploadWidget';
import SoulAtPeaceSection from '@/components/SoulAtPeaceSection';
import { SOUL_AT_PEACE_TEXT_LIMITS, soulAtPeaceData, soulAtPeaceErrors } from '@/lib/soul-at-peace';

const inputClass = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02236E]';
const labelClass = 'block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1';

export default function SoulAtPeaceFields({ data, onChange }) {
  const prefix = useId();
  const d = soulAtPeaceData(data);
  const errors = soulAtPeaceErrors(d);
  const field = (key, label, multiline = false, placeholder = '') => {
    const id = `${prefix}-${key}`;
    const props = { id, value: d[key], onChange: e => onChange(key, e.target.value),
      className: inputClass, maxLength: SOUL_AT_PEACE_TEXT_LIMITS[key], placeholder,
      'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `${id}-error` : undefined };
    return <div className="min-w-0">
      <label className={labelClass} htmlFor={id}>{label}</label>
      {multiline ? <textarea {...props} rows={4} /> : <input {...props} type="text" />}
      {errors[key] && <p id={`${id}-error`} className="mt-1 text-xs text-red-600">{errors[key]}</p>}
    </div>;
  };
  return <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4">
    <h5 className="text-xs font-bold uppercase tracking-wider text-[#02236E]">Soul at Peace content</h5>
    <div className="grid gap-4 md:grid-cols-2">
      <div className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3">
        <p className={labelClass}>Centered logo / artwork</p>
        <ImageUploadWidget value={d.logo} onChange={value => onChange('logo', value || '')} subfolder="pages" label="Soul at Peace logo" hideManualUrl />
        {field('logo', 'Logo URL', false, '/soul-at-peace-logo.png')}
        {field('logoAlt', 'Logo alt text')}
      </div>
      <div className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3">
        <p className={labelClass}>Right-side photograph</p>
        <ImageUploadWidget value={d.image} onChange={value => onChange('image', value || '')} subfolder="pages" label="Community support photograph" hideManualUrl />
        {field('image', 'Photograph URL', false, '/photo.webp')}
        {field('imageAlt', 'Photograph alt text')}
      </div>
    </div>
    {field('body', 'Description / body text', true)}
    <div className="grid gap-3 md:grid-cols-2">
      {field('buttonText', 'First button label')}
      {field('buttonUrl', 'First button URL', false, '/contribute-your-story')}
      {field('secondaryButtonText', 'Second button label')}
      {field('secondaryButtonUrl', 'Second button URL', false, '/donate-now')}
    </div>
    <p className="text-xs text-slate-500">Clear both the label and URL to hide a button. Remove an image or clear its URL to hide it. Use the section visibility switch to hide the entire block.</p>
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <p className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Live layout preview (links disabled)</p>
      <SoulAtPeaceSection data={d} preview />
    </div>
  </div>;
}
