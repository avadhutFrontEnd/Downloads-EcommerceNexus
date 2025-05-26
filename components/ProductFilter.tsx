interface ProductFilterProps {
  categories: string[];
  currentFilters: {
    category?: string;
    priceMin?: number;
    priceMax?: number;
  };
}

export default function ProductFilter({ categories, currentFilters }: ProductFilterProps) {
  const handleFilterChange = (filterType: string, value: string) => {
    const url = new URL(window.location.href);
    
    if (value) {
      url.searchParams.set(filterType, value);
    } else {
      url.searchParams.delete(filterType);
    }
    
    window.location.href = url.toString();
  };

  const clearFilters = () => {
    window.location.href = '/products';
  };

  const hasActiveFilters = currentFilters.category || currentFilters.priceMin || currentFilters.priceMax;

  return (
    <div class="bg-white rounded-lg shadow-sm p-6 mb-8 lg:mb-0">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-medium text-gray-900">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            class="text-sm text-blue-600 hover:text-blue-800"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div class="mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Category
        </label>
        <select
          value={currentFilters.category || ''}
          onChange={(e) => handleFilterChange('category', (e.target as HTMLSelectElement).value)}
          class="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range Filter */}
      <div class="mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Price Range
        </label>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <input
              type="number"
              placeholder="Min"
              value={currentFilters.priceMin || ''}
              onChange={(e) => handleFilterChange('priceMin', (e.target as HTMLInputElement).value)}
              class="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <input
              type="number"
              placeholder="Max"
              value={currentFilters.priceMax || ''}
              onChange={(e) => handleFilterChange('priceMax', (e.target as HTMLInputElement).value)}
              class="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Quick Price Filters */}
      <div class="mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Quick Filters
        </label>
        <div class="space-y-2">
          <button
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set('priceMax', '25');
              window.location.href = url.toString();
            }}
            class={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
              currentFilters.priceMax === 25
                ? 'bg-blue-100 text-blue-800'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Under $25
          </button>
          <button
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set('priceMin', '25');
              url.searchParams.set('priceMax', '50');
              window.location.href = url.toString();
            }}
            class={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
              currentFilters.priceMin === 25 && currentFilters.priceMax === 50
                ? 'bg-blue-100 text-blue-800'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            $25 - $50
          </button>
          <button
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set('priceMin', '50');
              url.searchParams.set('priceMax', '100');
              window.location.href = url.toString();
            }}
            class={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
              currentFilters.priceMin === 50 && currentFilters.priceMax === 100
                ? 'bg-blue-100 text-blue-800'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            $50 - $100
          </button>
          <button
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set('priceMin', '100');
              window.location.href = url.toString();
            }}
            class={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
              currentFilters.priceMin === 100 && !currentFilters.priceMax
                ? 'bg-blue-100 text-blue-800'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            Over $100
          </button>
        </div>
      </div>

      {/* Active Filters */}
      {hasActiveFilters && (
        <div class="border-t pt-4">
          <h4 class="text-sm font-medium text-gray-700 mb-2">Active Filters</h4>
          <div class="space-y-1">
            {currentFilters.category && (
              <div class="flex items-center justify-between text-sm">
                <span class="text-gray-600">Category: {currentFilters.category}</span>
                <button
                  onClick={() => handleFilterChange('category', '')}
                  class="text-red-500 hover:text-red-700"
                >
                  ×
                </button>
              </div>
            )}
            {(currentFilters.priceMin || currentFilters.priceMax) && (
              <div class="flex items-center justify-between text-sm">
                <span class="text-gray-600">
                  Price: {currentFilters.priceMin ? `$${currentFilters.priceMin}` : '$0'} - {currentFilters.priceMax ? `$${currentFilters.priceMax}` : '∞'}
                </span>
                <button
                  onClick={() => {
                    handleFilterChange('priceMin', '');
                    handleFilterChange('priceMax', '');
                  }}
                  class="text-red-500 hover:text-red-700"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
