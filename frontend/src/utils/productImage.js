const CATEGORY_FALLBACK = {
  earrings: '/images/cat-earrings.svg',
  'necklace-sets': '/images/cat-necklaces.svg',
  bangles: '/images/cat-bangles.svg',
  rings: '/images/cat-rings.svg',
  bracelets: '/images/cat-bracelets.svg',
  'pendant-sets': '/images/cat-pendant-sets.svg',
};

export const getFallbackImage = (category) =>
  CATEGORY_FALLBACK[String(category || '').toLowerCase()] || '/images/hero-jewellery.svg';

export const getProductImage = (product) => {
  const first = product?.image || product?.images?.[0] || '';
  if (typeof first === 'string' && first.trim()) return first.trim();
  return getFallbackImage(product?.category);
};

export const handleImageError = (category) => (e) => {
  const fallback = getFallbackImage(category);
  if (e.currentTarget && !e.currentTarget.dataset.fallbackApplied) {
    e.currentTarget.dataset.fallbackApplied = '1';
    e.currentTarget.src = fallback;
  }
};
