'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';

function parseTags(value) {
  return String(value || '').split(',').map((tag) => tag.trim()).filter(Boolean);
}

function mergeTags(existingTags, newTags) {
  const result = [...existingTags];
  const seen = new Set(result.map((tag) => tag.toLowerCase()));

  newTags.forEach((tag) => {
    const trimmedTag = tag.trim();
    const normalizedTag = trimmedTag.toLowerCase();
    if (trimmedTag && !seen.has(normalizedTag)) {
      result.push(trimmedTag);
      seen.add(normalizedTag);
    }
  });

  return result;
}

export default function OrganizationSearchTagsInput({ value, onChange, error }) {
  const [draft, setDraft] = useState('');
  const tags = parseTags(value);

  function addTags(tagsToAdd) {
    const updatedTags = mergeTags(tags, tagsToAdd);
    if (updatedTags.length !== tags.length) onChange(updatedTags.join(', '));
    setDraft('');
  }

  function handleChange(event) {
    const segments = event.target.value.split(',');
    if (segments.length === 1) {
      setDraft(event.target.value);
      return;
    }

    addTags(segments.slice(0, -1));
    setDraft(segments[segments.length - 1].trimStart());
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTags(draft.split(','));
    } else if (event.key === 'Backspace' && !draft && tags.length) {
      onChange(tags.slice(0, -1).join(', '));
    }
  }

  return (
    <div>
      <label htmlFor="organization-search-tags" className="mb-1 block text-sm font-medium text-gray-700">
        Search Tags
      </label>
      <div className="space-y-2">
        <input
          id="organization-search-tags"
          type="text"
          value={draft}
          maxLength={500}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => addTags(draft.split(','))}
          placeholder={tags.length ? 'Add a keyword...' : 'Type a keyword and press Enter'}
          className={`w-full rounded-lg border bg-white px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            error ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Search tag badges">
            {tags.map((tag) => (
              <span key={tag.toLowerCase()} className="items-center gap-1 rounded-full bg-blue-50 py-1 pl-3 pr-1 text-sm font-medium text-blue-800">
                {tag}
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onChange(tags.filter((item) => item.toLowerCase() !== tag.toLowerCase()).join(', '))}
                  aria-label={`Remove ${tag} search tag`}
                  className="h-6 w-6 items-center justify-center rounded-full text-red-600 hover:bg-red-100 hover:text-red-800"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
      <p className="mt-1 text-xs text-gray-500">Add relevant keywords to help users find this organization. Press Enter or comma to add each keyword.</p>
    </div>
  );
}
