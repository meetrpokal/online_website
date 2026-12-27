const CATEGORY_FALLBACK = {
  earrings: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=900&q=82',
  'necklace-sets': 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=900&q=82',
  bangles: 'https://images.unsplash.com/photo-1758995116383-f51775896add?auto=format&fit=crop&w=900&q=82',
  rings: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=82',
  bracelets: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=82',
  'pendant-sets': 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=82',
};

export const getFallbackImage = (category) =>
  CATEGORY_FALLBACK[String(category || '').toLowerCase()] ||
  'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=900&q=82';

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
