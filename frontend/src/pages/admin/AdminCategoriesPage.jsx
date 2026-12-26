import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { fetchCategories } from '../../services/productService.js';

function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <p className="text-sm text-stone-600">
        Live categories aggregated from active products in MongoDB. Assign or update a product&apos;s
        category from Product Management.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin text-gold-dark" /> Loading categories...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat.slug} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              {cat.image && (
                <img src={cat.image} alt={cat.name} className="aspect-[16/10] w-full object-cover" />
              )}
              <div className="p-5">
                <h2 className="text-lg font-semibold text-stone-900">{cat.name}</h2>
                <p className="mt-1 text-xs text-stone-500">{cat.subtitle}</p>
                <span className="mt-3 inline-block rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-800">
                  {cat.count} active product(s)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminCategoriesPage;
