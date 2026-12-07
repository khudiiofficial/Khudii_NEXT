'use client';

import { createElement, useMemo, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Check, ChevronDown, Search } from 'lucide-react';
import { icons as iconCatalog } from 'lucide-react';

const isLucideIcon = (Icon) => typeof Icon === 'function'
  || Icon?.$$typeof === Symbol.for('react.forward_ref');
const ICON_NAMES = Object.keys(iconCatalog).filter((name) => isLucideIcon(iconCatalog[name]));
const POPULAR_ICONS = [
  'Plane', 'Bed', 'Bus', 'Calendar', 'Clock', 'Coffee', 'Compass', 'Heart',
  'House', 'MapPin', 'Phone', 'School', 'Shield', 'Sparkles', 'Users',
].filter((name) => ICON_NAMES.includes(name));

function getSelectedIconName(value) {
  return value?.match(/\bdata-lucide="([^"]+)"/)?.[1] || '';
}

function createIconSvg(name) {
  const Icon = iconCatalog[name];
  if (!isLucideIcon(Icon)) throw new Error('Select a valid Lucide icon.');
  return renderToStaticMarkup(createElement(Icon, {
    width: 24,
    height: 24,
    'data-lucide': name,
  }));
}

export default function LucideIconPicker({ value = '', onChange, error }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selectedName = getSelectedIconName(value);
  const filteredNames = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return POPULAR_ICONS;
    return ICON_NAMES.filter((name) => name.toLowerCase().includes(query)).slice(0, 60);
  }, [search]);
  const SelectedIcon = selectedName ? iconCatalog[selectedName] : null;

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={`flex min-h-10 w-full items-center gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm ${
          error ? 'border-red-500' : 'border-slate-300'
        }`}
      >
        {SelectedIcon ? <SelectedIcon size={18} aria-hidden="true" /> : <span className="text-slate-400">Choose a Lucide icon</span>}
        {SelectedIcon && <span className="flex-1 truncate">{selectedName}</span>}
        {value && !SelectedIcon && <span className="flex-1 truncate text-slate-500">Saved custom SVG</span>}
        <ChevronDown size={16} className="ml-auto shrink-0 text-slate-500" aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2">
            <label className="flex items-center gap-2 rounded-lg px-2.5">
              <Search size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
              <input
                autoFocus
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search Lucide icons..."
                aria-label="Search Lucide icons"
                className="min-h-8 pl-2 w-full bg-transparent text-xs outline-none"
              />
            </label>
          </div>
          <div role="listbox" aria-label="Lucide icons" className="max-h-64 overflow-y-auto px-1 py-2">
            {filteredNames.length ? filteredNames.map((name) => {
              const Icon = iconCatalog[name];
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedName === name}
                  key={name}
                  onClick={() => {
                    onChange(createIconSvg(name));
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-100"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="flex-1">{name}</span>
                  {selectedName === name && <Check size={15} className="text-emerald-600" aria-hidden="true" />}
                </button>
              );
            }) : (
              <p className="px-3 py-5 text-center text-xs text-slate-500">No Lucide icons found.</p>
            )}
          </div>
        </div>
      )}
      {error}
    </div>
  );
}
