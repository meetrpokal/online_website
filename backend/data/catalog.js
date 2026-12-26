/**
 * Trusted server-side product catalog matching frontend sample catalog IDs.
 * Never trust prices, names, or stock sent by the client.
 * Replace lookups with MongoDB Product model once Product CRUD APIs are added.
 */
export const TRUSTED_PRODUCTS = [
  { id: 'aj-ear-01', sku: 'AJ-EAR-101', name: 'Meera Kundan Pearl Jhumka', price: 1499, stock: 24, isActive: true },
  { id: 'aj-nec-01', sku: 'AJ-NEC-204', name: 'Rajwada Bridal Kundan Necklace Set', price: 3899, stock: 9, isActive: true },
  { id: 'aj-bng-01', sku: 'AJ-BNG-302', name: 'Noor Pearl & Kundan Kada Pair', price: 1899, stock: 18, isActive: true },
  { id: 'aj-rng-01', sku: 'AJ-RNG-405', name: 'Zoya Adjustable Polki Cocktail Ring', price: 799, stock: 41, isActive: true },
  { id: 'aj-nec-02', sku: 'AJ-NEC-211', name: 'Kashi Temple Coin Necklace Set', price: 2999, stock: 14, isActive: true },
  { id: 'aj-brc-01', sku: 'AJ-BRC-601', name: 'Aanya Pearl Charm Bracelet', price: 899, stock: 27, isActive: true },
  { id: 'aj-pnd-01', sku: 'AJ-PND-702', name: 'Kavya Teardrop Pendant Set', price: 1199, stock: 22, isActive: true },
  { id: 'aj-ear-02', sku: 'AJ-EAR-109', name: 'Sia Pearl Drop Chandbalis', price: 1299, stock: 30, isActive: true },
  { id: 'aj-bng-02', sku: 'AJ-BNG-310', name: 'Ira Festive Bangle Stack (Set of 8)', price: 2199, stock: 11, isActive: true },
  { id: 'aj-rng-02', sku: 'AJ-RNG-412', name: 'Tara Floral Adjustable Ring', price: 649, stock: 3, isActive: true },
  { id: 'aj-brc-02', sku: 'AJ-BRC-608', name: 'Rhea Openable Stone Cuff Bracelet', price: 1099, stock: 0, isActive: true },
  { id: 'aj-pnd-02', sku: 'AJ-PND-711', name: 'Devika Layered Pearl Pendant Set', price: 1699, stock: 19, isActive: true },
  { id: 'aj-nec-03', sku: 'AJ-NEC-219', name: 'Aarohi Signature Trousseau Box', price: 6499, stock: 5, isActive: true },
  { id: 'aj-ear-03', sku: 'AJ-EAR-118', name: 'Niharika Petite Festive Studs', price: 599, stock: 48, isActive: true },
];

export const findTrustedProduct = (productId) =>
  TRUSTED_PRODUCTS.find((p) => p.id === productId && p.isActive !== false) || null;
