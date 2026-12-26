import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CATEGORIES, formatINR } from '../data/catalog.js';
import { fetchCategories, fetchProducts } from '../services/productService.js';
import ProductCard from '../components/ProductCard.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { useStore } from '../context/StoreContext.jsx';

const PAGE_SIZE = 8;

const COLOR_SWATCH = {
  'Antique Gold': '#B08D57',
  'Champagne Gold': '#C5A46D',
  'Pearl Ivory': '#F3ECE1',
  'Rose Blush Tone': '#E4BEB8',
};

function ShopPage() {
  const { searchQuery, setSearchQuery, wishlist } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [result, setResult] = useState({
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
    availableColors: [],
    priceRange: { min: 0, max: 0 },
  });
  const [categories, setCategories] = useState(CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCategories()
      .then((cats) => {
        if (cats.length > 0) setCategories(cats);
      })
      .catch(() => {});
  }, []);

  const availableColors = result.availableColors;
  const priceBounds = result.priceRange;

  // Read URL params as single source of truth
  const viewMode = searchParams.get('view') || '';
  const urlQuery = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('category') || 'all';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStockOnly = searchParams.get('inStock') === '1';
  const selectedColors = useMemo(
    () => (searchParams.get('color') ? searchParams.get('color').split(',').filter(Boolean) : []),
    [searchParams]
  );
  const sortBy = searchParams.get('sort') || 'featured';
  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);

  // Sync URL ?q= back into navbar search input
  useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery, setSearchQuery]);

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '' || value === false || value === 'all') {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (resetPage) next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSearchParams(viewMode === 'wishlist' ? { view: 'wishlist' } : {});
  };

  const toggleColor = (color) => {
    const exists = selectedColors.includes(color);
    const next = exists
      ? selectedColors.filter((c) => c !== color)
      : [...selectedColors, color];
    updateParams({ color: next.join(',') });
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchProducts({
      category: selectedCategory,
      query: urlQuery,
      minPrice,
      maxPrice,
      inStockOnly,
      colors: selectedColors,
      sort: sortBy,
      page: currentPage,
      pageSize: PAGE_SIZE,
    })
      .then((data) => {
        if (!cancelled) {
          setResult(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load products.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCategory, urlQuery, minPrice, maxPrice, inStockOnly, selectedColors, viewMode, wishlist, sortBy, currentPage]);

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    selectedColors.length +
    (urlQuery ? 1 : 0);

  const renderFilterControls = () => (
    <div className="space-y-6">
      {/* Category */}
      <div>
        <h3 className="mb-3 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase">
          Category
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParams({ category: 'all' })}
            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
              selectedCategory === 'all'
                ? 'bg-blush font-semibold text-charcoal'
                : 'text-muted hover:bg-ivory hover:text-charcoal'
            }`}
          >
            <span>All Jewellery</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => updateParams({ category: cat.slug })}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                selectedCategory === cat.slug
                  ? 'bg-blush font-semibold text-charcoal'
                  : 'text-muted hover:bg-ivory hover:text-charcoal'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-[11px] text-gold-dark">{cat.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-border pt-5">
        <h3 className="mb-3 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase">
          Price Range (INR)
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-[11px] text-muted">Min</label>
            <input
              type="number"
              min="0"
              placeholder={String(priceBounds.min)}
              value={minPrice}
              onChange={(e) => updateParams({ minPrice: e.target.value })}
              className="w-full rounded-xl border border-border bg-ivory px-3 py-2 text-xs text-charcoal focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-muted">Max</label>
            <input
              type="number"
              min="0"
              placeholder={String(priceBounds.max)}
              value={maxPrice}
              onChange={(e) => updateParams({ maxPrice: e.target.value })}
              className="w-full rounded-xl border border-border bg-ivory px-3 py-2 text-xs text-charcoal focus:border-gold focus:outline-none"
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { label: 'Under ₹1,000', min: '', max: '1000' },
            { label: '₹1,000–₹2,500', min: '1000', max: '2500' },
            { label: '₹2,500+', min: '2500', max: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => updateParams({ minPrice: preset.min, maxPrice: preset.max })}
              className="cursor-pointer rounded-full border border-border bg-white px-2.5 py-1 text-[10px] font-medium text-charcoal transition hover:border-gold hover:bg-blush/40"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-border pt-5">
        <h3 className="mb-3 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase">
          Availability
        </h3>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-charcoal">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParams({ inStock: e.target.checked ? '1' : '' })}
            className="h-4 w-4 rounded accent-[#C5A46D]"
          />
          In-stock items only
        </label>
      </div>

      {/* Colour */}
      <div className="border-t border-border pt-5">
        <h3 className="mb-3 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase">
          Colour Tone
        </h3>
        <div className="flex flex-wrap gap-2">
          {availableColors.map((color) => {
            const active = selectedColors.includes(color);
            return (
              <button
                key={color}
                type="button"
                onClick={() => toggleColor(color)}
                aria-pressed={active}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                  active
                    ? 'border-gold bg-blush font-medium text-charcoal'
                    : 'border-border bg-white text-muted hover:border-gold hover:text-charcoal'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-charcoal/15"
                  style={{ backgroundColor: COLOR_SWATCH[color] || '#C5A46D' }}
                />
                {color}
              </button>
            );
          })}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-gold/60 bg-ivory py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase transition hover:bg-blush"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="mb-5 flex items-center gap-1.5 text-xs text-muted">
        <Link to="/" className="hover:text-charcoal">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-charcoal">
          {viewMode === 'wishlist' ? 'Wishlist' : urlQuery ? 'Search Results' : 'Shop'}
        </span>
      </nav>

      {/* Heading Banner */}
      <div className="mb-8 rounded-3xl border border-border bg-blush/45 px-6 py-9 text-center sm:px-10">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
          {viewMode === 'wishlist' ? 'Saved Favourites' : 'Artificial Jewellery Catalogue'}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
          {viewMode === 'wishlist'
            ? 'Your Wishlist'
            : urlQuery
              ? `Search Results for "${urlQuery}"`
              : 'Shop All Jewellery'}
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          Showing {result.total} {result.total === 1 ? 'product' : 'products'} from our sample
          catalogue in INR.
        </p>
      </div>

      {/* Category Pills Strip */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => updateParams({ category: 'all', view: '' })}
          className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-medium transition ${
            selectedCategory === 'all' && viewMode !== 'wishlist'
              ? 'bg-charcoal text-ivory'
              : 'border border-border bg-white text-charcoal hover:border-gold'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => updateParams({ category: cat.slug, view: '' })}
            className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-medium transition ${
              selectedCategory === cat.slug
                ? 'bg-charcoal text-ivory'
                : 'border border-border bg-white text-charcoal hover:border-gold'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 rounded-2xl border border-border bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <h2 className="flex items-center gap-2 font-serif text-lg font-medium text-charcoal">
                <SlidersHorizontal className="h-4 w-4 text-gold-dark" /> Filters
              </h2>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-blush px-2 py-0.5 text-[10px] font-semibold text-charcoal">
                  {activeFilterCount}
                </span>
              )}
            </div>
            {renderFilterControls()}
          </div>
        </aside>

        {/* Main Column */}
        <div className="min-w-0 flex-1">
          {/* Toolbar */}
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-ivory px-4 py-2 text-xs font-semibold text-charcoal lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-gold-dark" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-gold px-1.5 text-[10px] text-ivory">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <SearchBar className="max-w-md" />
            </div>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-xs text-muted">
                <strong className="text-charcoal">{result.total}</strong> results
              </span>
              <label className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ivory px-3.5 py-2 text-xs text-muted">
                <span className="hidden sm:inline">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  aria-label="Sort products"
                  className="bg-transparent font-medium text-charcoal focus:outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="newest">Newest First</option>
                  <option value="name-asc">Name: A to Z</option>
                </select>
              </label>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeFilterCount > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
              {urlQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    updateParams({ q: '' });
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blush px-3 py-1 font-medium text-charcoal"
                >
                  Search: &ldquo;{urlQuery}&rdquo; <X className="h-3 w-3" />
                </button>
              )}
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => updateParams({ category: 'all' })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blush px-3 py-1 font-medium capitalize text-charcoal"
                >
                  {selectedCategory.replace('-', ' ')} <X className="h-3 w-3" />
                </button>
              )}
              {(minPrice || maxPrice) && (
                <button
                  type="button"
                  onClick={() => updateParams({ minPrice: '', maxPrice: '' })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blush px-3 py-1 font-medium text-charcoal"
                >
                  {minPrice ? formatINR(Number(minPrice)) : formatINR(priceBounds.min)} –{' '}
                  {maxPrice ? formatINR(Number(maxPrice)) : formatINR(priceBounds.max)}{' '}
                  <X className="h-3 w-3" />
                </button>
              )}
              {inStockOnly && (
                <button
                  type="button"
                  onClick={() => updateParams({ inStock: '' })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blush px-3 py-1 font-medium text-charcoal"
                >
                  In Stock <X className="h-3 w-3" />
                </button>
              )}
              {selectedColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => toggleColor(color)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-blush px-3 py-1 font-medium text-charcoal"
                >
                  {color} <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="cursor-pointer font-semibold text-gold-dark hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="h-96 animate-pulse rounded-2xl border border-border bg-cream/70"
                />
              ))}
            </div>
          ) : result.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {result.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={result.page <= 1}
                    onClick={() => updateParams({ page: result.page - 1 }, false)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-white px-4 py-2 text-xs font-medium text-charcoal transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>

                  {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => updateParams({ page: pageNum }, false)}
                      aria-current={result.page === pageNum ? 'page' : undefined}
                      className={`h-9 w-9 cursor-pointer rounded-full text-xs font-semibold transition ${
                        result.page === pageNum
                          ? 'bg-charcoal text-ivory'
                          : 'border border-border bg-white text-charcoal hover:border-gold'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={result.page >= result.totalPages}
                    onClick={() => updateParams({ page: result.page + 1 }, false)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-white px-4 py-2 text-xs font-medium text-charcoal transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-3xl border border-border bg-white px-6 py-16 text-center">
              <p className="font-serif text-2xl text-charcoal">No matching jewellery found</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {urlQuery
                  ? `We couldn't find any products matching "${urlQuery}" with your active filters.`
                  : 'Try adjusting or clearing your filters to explore our full catalogue.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {urlQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      updateParams({ q: '' });
                    }}
                    className="cursor-pointer rounded-full border border-gold px-6 py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase hover:bg-blush"
                  >
                    Clear Search
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="cursor-pointer rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold tracking-wider text-ivory uppercase hover:bg-gold-dark"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/45 backdrop-blur-[2px]"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside className="fixed inset-y-0 right-0 flex w-80 max-w-[88vw] flex-col bg-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-serif text-xl font-medium text-charcoal">Filter Jewellery</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="cursor-pointer rounded-full p-2 text-charcoal hover:bg-blush"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{renderFilterControls()}</div>
            <div className="border-t border-border p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full cursor-pointer rounded-full bg-charcoal py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase"
              >
                Show {result.total} Results
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default ShopPage;
