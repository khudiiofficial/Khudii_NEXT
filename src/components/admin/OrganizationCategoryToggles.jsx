'use client';

export default function OrganizationCategoryToggles({ categories, selected, onToggle, error }) {
  return (
    <div>
      <p className="mb-3 text-sm font-medium text-gray-700">Categories * (Select one or more)</p>
      <div className={`grid grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2 ${
        error ? 'border-red-500 bg-red-50' : 'border-gray-300 bg-gray-50'
      }`}>
        {categories.map((category) => {
          const isSelected = selected.includes(category.name);
          return (
            <button
              key={category.name}
              type="button"
              role="switch"
              aria-checked={isSelected}
              onClick={() => onToggle(category.name)}
              className={`flex min-h-12 items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                isSelected
                  ? 'border-blue-200 bg-blue-50'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className={`text-sm font-semibold ${isSelected ? 'text-[#02236E]' : 'text-slate-400'}`}>
                {category.name}
              </span>
              <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                isSelected ? 'bg-[#02236E]' : 'bg-slate-300'
              }`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  isSelected ? 'translate-x-5' : 'translate-x-0.5'
                }`} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
