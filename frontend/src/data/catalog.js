import { SAMPLE_PRODUCTS } from './products.js';

const heroImg = 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=1400&q=82';
const earringsImg = 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=900&q=82';
const necklacesImg = 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=900&q=82';
const banglesImg = 'https://images.unsplash.com/photo-1758995116383-f51775896add?auto=format&fit=crop&w=900&q=82';
const ringsImg = 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=82';
const braceletsImg = 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=82';
const pendantSetsImg = 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=82';
const collectionImg = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=82';

export const PRODUCTS = SAMPLE_PRODUCTS;

export const MEDIA = {
  hero: heroImg,
  earrings: earringsImg,
  necklaces: necklacesImg,
  bangles: banglesImg,
  rings: ringsImg,
  bracelets: braceletsImg,
  pendantSets: pendantSetsImg,
  collection: collectionImg,
};

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);

export const CATEGORIES = [
  {
    slug: 'earrings',
    name: 'Earrings',
    subtitle: 'Jhumkas, Chandbalis & Studs',
    count: SAMPLE_PRODUCTS.filter((p) => p.category === 'earrings').length,
    image: earringsImg,
  },
  {
    slug: 'necklace-sets',
    name: 'Necklace Sets',
    subtitle: 'Chokers, Bridal & Temple Sets',
    count: SAMPLE_PRODUCTS.filter((p) => p.category === 'necklace-sets').length,
    image: necklacesImg,
  },
  {
    slug: 'bangles',
    name: 'Bangles',
    subtitle: 'Kadas & Festive Bangle Stacks',
    count: SAMPLE_PRODUCTS.filter((p) => p.category === 'bangles').length,
    image: banglesImg,
  },
  {
    slug: 'rings',
    name: 'Rings',
    subtitle: 'Adjustable Kundan & Statement',
    count: SAMPLE_PRODUCTS.filter((p) => p.category === 'rings').length,
    image: ringsImg,
  },
  {
    slug: 'bracelets',
    name: 'Bracelets',
    subtitle: 'Charm Links & Openable Cuffs',
    count: SAMPLE_PRODUCTS.filter((p) => p.category === 'bracelets').length,
    image: braceletsImg,
  },
  {
    slug: 'pendant-sets',
    name: 'Pendant Sets',
    subtitle: 'Delicate Chains & Matching Studs',
    count: SAMPLE_PRODUCTS.filter((p) => p.category === 'pendant-sets').length,
    image: pendantSetsImg,
  },
];

export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Earrings', to: '/category/earrings' },
  { label: 'Necklaces', to: '/category/necklace-sets' },
  { label: 'Bangles', to: '/category/bangles' },
  { label: 'Rings', to: '/category/rings' },
  { label: 'Collections', to: '/collections' },
];

export const COLLECTIONS = [
  {
    id: 'royal-heritage',
    title: 'Royal Heritage',
    subtitle: 'Classic kundan and faux-pearl silhouettes inspired by traditional Indian craftsmanship.',
    itemCount: SAMPLE_PRODUCTS.filter((p) => p.collection === 'Royal Heritage').length,
    image: heroImg,
    target: '/category/necklace-sets',
  },
  {
    id: 'bridal-trousseau',
    title: 'Bridal Trousseau',
    subtitle: 'Coordinated choker sets, bangle stacks, and gift-ready velvet keepsake boxes.',
    itemCount: SAMPLE_PRODUCTS.filter((p) => p.collection === 'Bridal Trousseau').length,
    image: collectionImg,
    target: '/category/necklace-sets',
  },
  {
    id: 'minimal-luxe',
    title: 'Minimal Luxe',
    subtitle: 'Clean pendant sets, charm bracelets, and everyday festive accents.',
    itemCount: SAMPLE_PRODUCTS.filter((p) => p.collection === 'Minimal Luxe').length,
    image: pendantSetsImg,
    target: '/category/pendant-sets',
  },
];

export const WHY_SHOP_POINTS = [
  {
    title: 'Curated Festive Designs',
    desc: 'Handpicked silhouettes across bridal, ethnic, and minimal everyday occasions.',
    icon: 'sparkles',
  },
  {
    title: 'Protective Packaging',
    desc: 'Orders are packed in padded boxes with storage pouches and care guidance.',
    icon: 'package',
  },
  {
    title: 'Clear Product Details',
    desc: 'Transparent INR pricing, approximate weights, and finish notes before you order.',
    icon: 'file',
  },
  {
    title: 'Dedicated Support',
    desc: 'Reach our team for styling pairings, sizing questions, or order assistance.',
    icon: 'message',
  },
];

// Sample visual data for Admin Dashboard (UI preview only)
export const ADMIN_STATS = [
  { label: 'Total Revenue (MTD)', value: '₹4,82,950', change: '+18.4%', positive: true },
  { label: 'Total Orders', value: '312', change: '+12.1%', positive: true },
  { label: 'Active Products', value: String(SAMPLE_PRODUCTS.length), change: 'Sample data', positive: true },
  { label: 'Low Stock Alerts', value: String(SAMPLE_PRODUCTS.filter((p) => p.stock <= 10).length), change: 'Needs review', positive: false },
];

export const ADMIN_REVENUE_BARS = [
  { month: 'Jul', value: 46 },
  { month: 'Aug', value: 58 },
  { month: 'Sep', value: 64 },
  { month: 'Oct', value: 92 },
  { month: 'Nov', value: 84 },
  { month: 'Dec', value: 97 },
];

export const ADMIN_ORDERS = [
  { id: 'ORD-8841', customer: 'Priya Sharma', city: 'Mumbai', items: 2, total: 5398, payment: 'Prepaid', status: 'Delivered', date: '24 Dec 2026' },
  { id: 'ORD-8840', customer: 'Neha Kulkarni', city: 'Pune', items: 1, total: 6499, payment: 'Prepaid', status: 'Shipped', date: '24 Dec 2026' },
  { id: 'ORD-8839', customer: 'Shruti Agarwal', city: 'Jaipur', items: 3, total: 4197, payment: 'COD', status: 'Processing', date: '23 Dec 2026' },
  { id: 'ORD-8838', customer: 'Divya Menon', city: 'Kochi', items: 1, total: 1499, payment: 'Prepaid', status: 'Pending', date: '23 Dec 2026' },
  { id: 'ORD-8837', customer: 'Kavita Patel', city: 'Ahmedabad', items: 2, total: 3798, payment: 'Prepaid', status: 'Delivered', date: '22 Dec 2026' },
  { id: 'ORD-8836', customer: 'Tanvi Joshi', city: 'Delhi', items: 1, total: 2999, payment: 'COD', status: 'Cancelled', date: '21 Dec 2026' },
];

export const ADMIN_COUPONS = [
  { code: 'FESTIVE15', type: 'Percentage', value: '15% OFF', minOrder: 1999, used: 148, status: 'Active', expiry: '31 Jan 2027' },
  { code: 'WELCOME200', type: 'Flat', value: '₹200 OFF', minOrder: 1299, used: 214, status: 'Active', expiry: 'No Expiry' },
  { code: 'BRIDAL500', type: 'Flat', value: '₹500 OFF', minOrder: 4999, used: 42, status: 'Active', expiry: '28 Feb 2027' },
  { code: 'DIWALI20', type: 'Percentage', value: '20% OFF', minOrder: 2499, used: 389, status: 'Expired', expiry: '15 Nov 2026' },
];

export const ADMIN_BANNERS = [
  { id: 'BNR-01', title: 'Royal Heritage Bridal Hero', slot: 'Home Hero', status: 'Live', image: heroImg },
  { id: 'BNR-02', title: 'Festive Trousseau Flatlay', slot: 'Promo Section', status: 'Live', image: collectionImg },
  { id: 'BNR-03', title: 'Handcrafted Jhumka Edit', slot: 'Category Strip', status: 'Draft', image: earringsImg },
];
