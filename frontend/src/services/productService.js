import api from './api.js';

/**
 * Backend-integrated Product Service.
 * All product listing, category, featured, and detail calls go through MongoDB Express APIs.
 */

export const fetchProducts = async ({
  category = 'all',
  query = '',
  minPrice = '',
  maxPrice = '',
  inStockOnly = false,
  colors = [],
  sort = 'featured',
  page = 1,
  pageSize = 8,
} = {}) => {
  const params = {
    page,
    limit: pageSize,
    sort,
  };
  if (category && category !== 'all') params.category = category;
  if (query && String(query).trim()) params.q = String(query).trim();
  if (minPrice !== '' && minPrice !== null && minPrice !== undefined) params.minPrice = minPrice;
  if (maxPrice !== '' && maxPrice !== null && maxPrice !== undefined) params.maxPrice = maxPrice;
  if (inStockOnly) params.inStock = '1';
  if (Array.isArray(colors) && colors.length > 0) params.color = colors.join(',');

  const { data } = await api.get('/products', { params });
  return {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    pageSize: data.pageSize || pageSize,
    totalPages: data.totalPages || 1,
    availableColors: data.availableColors || [],
    priceRange: data.priceRange || { min: 0, max: 0 },
  };
};

export const fetchCategories = async () => {
  const { data } = await api.get('/products/categories');
  return data.categories || [];
};

export const fetchFeaturedProducts = async () => {
  const { data } = await api.get('/products/featured');
  return {
    bestSellers: data.bestSellers || [],
    newArrivals: data.newArrivals || [],
    trending: data.trending || [],
    recommended: data.recommended || [],
  };
};

export const fetchProductByIdOrSlug = async (identifier) => {
  if (!identifier) return { product: null, related: [] };
  try {
    const { data } = await api.get(`/products/${encodeURIComponent(identifier)}`);
    return { product: data.product || null, related: data.related || [] };
  } catch (err) {
    if (err.response?.status === 404) {
      return { product: null, related: [] };
    }
    throw err;
  }
};
