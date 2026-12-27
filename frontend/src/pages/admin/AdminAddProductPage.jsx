import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CloudOff,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  createAdminProduct,
  fetchAdminProductById,
  fetchUploadStatus,
  updateAdminProduct,
  uploadAdminProductImages,
} from '../../services/adminService.js';

const CATEGORY_OPTIONS = [
  'earrings',
  'necklace-sets',
  'bangles',
  'rings',
  'bracelets',
  'pendant-sets',
];

function AdminAddProductPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    slug: '',
    sku: '',
    category: 'earrings',
    collection: '',
    description: '',
    price: '',
    mrp: '',
    stock: '0',
    color: '',
    material: '',
    finish: '',
    weight: '',
    occasion: '',
    keywords: '',
    badge: '',
    isActive: true,
    isBestSeller: false,
    isNewArrival: false,
    isTrending: false,
    isRecommended: false,
  });
  const [images, setImages] = useState([]);
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [uploadStatus, setUploadStatus] = useState({ configured: false, message: '' });
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    fetchUploadStatus()
      .then((res) => setUploadStatus({ configured: res.configured, message: res.message }))
      .catch(() => setUploadStatus({ configured: false, message: 'Unable to check upload status.' }));

    if (!isEdit) return;
    fetchAdminProductById(id)
      .then((res) => {
        const p = res.product;
        setForm({
          name: p.name || '',
          slug: p.slug || '',
          sku: p.sku || '',
          category: p.category || 'earrings',
          collection: p.collection || '',
          description: p.description || '',
          price: String(p.price ?? ''),
          mrp: p.mrp ?? '',
          stock: String(p.stock ?? 0),
          color: p.color || '',
          material: p.material || '',
          finish: p.finish || '',
          weight: p.weight || '',
          occasion: p.occasion || '',
          keywords: (p.keywords || []).join(', '),
          badge: p.badge || '',
          isActive: Boolean(p.isActive),
          isBestSeller: Boolean(p.isBestSeller),
          isNewArrival: Boolean(p.isNewArrival),
          isTrending: Boolean(p.isTrending),
          isRecommended: Boolean(p.isRecommended),
        });
        setImages(p.images || []);
      })
      .catch((err) => {
        setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load product.' });
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const update = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await uploadAdminProductImages(files);
      const urls = (res.images || []).map((img) => img.url);
      setImages((prev) => [...prev, ...urls]);
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Image upload failed.',
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addManualUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed]);
    setManualImageUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const payload = {
        ...form,
        price: Number(form.price),
        mrp: form.mrp === '' ? null : Number(form.mrp),
        ...(!isEdit && { stock: Number(form.stock) || 0 }),
        images,
      };
      if (isEdit) {
        await updateAdminProduct(id, payload);
        setFeedback({ type: 'success', message: 'Product updated successfully.' });
      } else {
        await createAdminProduct(payload);
        navigate('/admin/products', { replace: true });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to save product.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-stone-500">
        <Loader2 className="h-4 w-4 animate-spin text-gold-dark" /> Loading product...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Products
        </Link>
        <h2 className="text-lg font-semibold text-stone-900">
          {isEdit ? 'Edit Product' : 'Add New Product'}
        </h2>
      </div>

      {feedback.message && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <h3 className="mb-4 font-semibold text-stone-900">Basic Information</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  const v = e.target.value;
                  update('name', v);
                  if (!isEdit && !slugTouched) {
                    update(
                      'slug',
                      v
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '')
                    );
                  }
                }}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                Slug (unique) *
              </label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  update('slug', e.target.value);
                }}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 font-mono text-xs focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                SKU (unique) *
              </label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => update('sku', e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 font-mono text-xs focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => update('category', e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm capitalize focus:border-gold focus:outline-none"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c.replace('-', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                Colour Tone
              </label>
              <input
                type="text"
                value={form.color}
                onChange={(e) => update('color', e.target.value)}
                placeholder="e.g., Champagne Gold"
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                Description *
              </label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                Material Notes
              </label>
              <input
                type="text"
                value={form.material}
                onChange={(e) => update('material', e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={form.keywords}
                onChange={(e) => update('keywords', e.target.value)}
                placeholder="jhumka, pearl, festive"
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h3 className="mb-4 font-semibold text-stone-900">Pricing &amp; Flags</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.price}
                  onChange={(e) => update('price', e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.mrp}
                  onChange={(e) => update('mrp', e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
              </div>
              {!isEdit && (
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                    Opening Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => update('stock', e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
                  />
                </div>
              )}
              {isEdit && (
                <p className="col-span-2 rounded-lg bg-stone-50 p-2.5 text-[11px] text-stone-500">
                  Use{' '}
                  <Link to="/admin/inventory" className="font-semibold text-gold-dark underline">
                    Inventory
                  </Link>{' '}
                  for atomic stock adjustments with audit history.
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              {[
                ['isActive', 'Active'],
                ['isBestSeller', 'Best Seller'],
                ['isNewArrival', 'New Arrival'],
                ['isTrending', 'Trending'],
                ['isRecommended', 'Recommended'],
              ].map(([key, label]) => (
                <label key={key} className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) => update(key, e.target.checked)}
                    className="accent-[#C5A46D]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h3 className="mb-3 font-semibold text-stone-900">Product Images</h3>

            {!uploadStatus.configured && (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
                <CloudOff className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadStatus.message}</span>
              </div>
            )}

            <label
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center ${
                uploadStatus.configured
                  ? 'cursor-pointer border-gold/60 bg-stone-50 hover:bg-stone-100'
                  : 'cursor-not-allowed border-stone-200 bg-stone-50 opacity-65'
              }`}
            >
              <UploadCloud className="h-6 w-6 text-gold-dark" />
              <span className="mt-1 text-xs font-medium text-stone-800">
                {uploading ? 'Uploading...' : 'Upload JPG / PNG / WEBP (max 5 MB each)'}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                disabled={!uploadStatus.configured || uploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
                placeholder="Or paste image URL (e.g., /images/cat-rings.svg)"
                className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={addManualUrl}
                className="cursor-pointer rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold hover:border-gold"
              >
                Add
              </button>
            </div>

            {images.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-2">
                {images.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="group relative overflow-hidden rounded-lg border border-stone-200">
                    <img src={url} alt="" className="aspect-square w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove image"
                      className="absolute top-1 right-1 cursor-pointer rounded bg-stone-900/80 p-1 text-white opacity-0 transition group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            to="/admin/products"
            className="rounded-full border border-stone-300 bg-white px-6 py-2.5 text-xs font-semibold tracking-wider text-stone-700 uppercase"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-stone-900 px-7 py-2.5 text-xs font-semibold tracking-wider text-gold uppercase hover:bg-stone-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminAddProductPage;
