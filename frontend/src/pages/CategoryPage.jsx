import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { COLLECTIONS } from '../data/catalog.js';
import { fetchCategories, fetchProducts } from '../services/productService.js';
import ProductCard from '../components/ProductCard.jsx';
import SectionHeading from '../components/SectionHeading.jsx';

function CategoryPage({ mode = 'category' }) {
  const { slug } = useParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode === 'collections') {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');

    Promise.all([
      fetchCategories(),
      fetchProducts({ category: slug || 'all', pageSize: 50 }),
    ])
      .then(([cats, prodRes]) => {
        if (cancelled) return;
        setCategories(cats);
        setProducts(prodRes.items || []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Unable to load category products.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, slug]);

  if (mode === 'collections') {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-12 rounded-3xl border border-border bg-blush/50 px-6 py-12 text-center sm:px-10">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
            Curated Stories
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-charcoal">Our Collections</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted">
            Explore signature edits thoughtfully assembled for weddings, festive rituals, and
            everyday grace.
          </p>
        </div>

        <div className="space-y-8">
          {COLLECTIONS.map((col, idx) => (
            <div
              key={col.id}
              className="grid grid-cols-1 items-center overflow-hidden rounded-3xl border border-border bg-white shadow-xs lg:grid-cols-12"
            >
              <div className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <img
                  src={col.image}
                  alt={col.title}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <div className="p-8 sm:p-12 lg:col-span-6">
                <p className="text-[11px] font-semibold tracking-[0.2em] text-gold-dark uppercase">
                  Signature Edit
                </p>
                <h2 className="mt-2 font-serif text-3xl font-medium text-charcoal">{col.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">{col.subtitle}</p>
                <Link
                  to={col.target}
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark"
                >
                  Shop Collection <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const category = categories.find((c) => c.slug === slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link
        to="/shop"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-charcoal"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to All Jewellery
      </Link>

      <div className="mb-10 grid grid-cols-1 items-center overflow-hidden rounded-3xl border border-border bg-blush/45 lg:grid-cols-12">
        <div className="p-8 sm:p-12 lg:col-span-7">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
            Category Collection
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
            {category ? category.name : slug ? slug.replace('-', ' ') : 'All Jewellery'}
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
            {category?.subtitle
              ? `${category.subtitle}. Live products fetched directly from MongoDB.`
              : 'Explore our curated artificial jewellery pieces.'}
          </p>
        </div>
        {category?.image && (
          <div className="lg:col-span-5">
            <img
              src={category.image}
              alt={category.name}
              className="aspect-[16/10] w-full object-cover lg:aspect-[5/3]"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-96 animate-pulse rounded-2xl bg-cream/70" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-white p-12 text-center">
          <p className="font-serif text-xl text-charcoal">No products found in this category</p>
          <Link
            to="/shop"
            className="mt-4 inline-block rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase"
          >
            Browse All Products
          </Link>
        </div>
      )}

      <div className="mt-16 border-t border-border pt-14">
        <SectionHeading eyebrow="Discover More" title="Browse Other Categories" />
        <div className="flex flex-wrap justify-center gap-3">
          {categories
            .filter((c) => c.slug !== slug)
            .map((c) => (
              <Link
                key={c.slug}
                to={`/category/${c.slug}`}
                className="rounded-full border border-border bg-white px-5 py-2.5 text-xs font-medium tracking-[0.1em] text-charcoal uppercase transition hover:border-gold hover:bg-blush/50"
              >
                {c.name}
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}

export default CategoryPage;
