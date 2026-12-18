'use client';

import { useId } from 'react';
import ImageUploadWidget from '@/components/admin/ImageUploadWidget';
import FloodsBannerSection from '@/components/FloodsBannerSection';
import { FLOODS_BANNER_TEXT_LIMITS, floodsBannerData, floodsBannerErrors } from '@/lib/floods-banner';

const inputClass = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#02236E]';
const labelClass = 'block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1';

export default function FloodsBannerFields({ data, onChange }) {
  const prefix = useId();
  const d = floodsBannerData(data);
  const errors = floodsBannerErrors(d);
  const field = (key, label, multiline = false, placeholder = '') => {
    const id = `${prefix}-${key}`;
    const props = {
      id,
      value: d[key],
      onChange: e => onChange(key, e.target.value),
      className: inputClass,
      maxLength: FLOODS_BANNER_TEXT_LIMITS[key],
      placeholder,
      'aria-invalid': Boolean(errors[key]),
      'aria-describedby': errors[key] ? `${id}-error` : undefined,
    };
    return (
      <div className="min-w-0">
        <label className={labelClass} htmlFor={id}>{label}</label>
        {multiline ? <textarea {...props} rows={4} /> : <input {...props} type="text" />}
        {errors[key] && <p id={`${id}-error`} className="mt-1 text-xs text-red-600">{errors[key]}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4">
      <h5 className="text-xs font-bold uppercase tracking-wider text-[#02236E]">Floods in Pakistan (Fixed-Background Banner)</h5>
      <div className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3">
        <p className={labelClass}>Fixed background image</p>
        <ImageUploadWidget value={d.image} onChange={value => onChange('image', value || '')} subfolder="pages" label="Fixed background image" hideManualUrl />
        {field('image', 'Background image URL (leave blank to use Stories banner image)', false, 'https://media.khudii.com/...')}
      </div>
      {field('heading', 'Heading', false, 'Floods in Pakistan')}
      {field('body', 'Description / body text', true)}
      <div className="grid gap-3 md:grid-cols-2">
        {field('buttonText', 'Button label', false, 'Donate Now')}
        {field('buttonUrl', 'Button URL', false, '/donate-now')}
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <p className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Live layout preview</p>
        <FloodsBannerSection data={d} preview />
      </div>
    </div>
  );
}
