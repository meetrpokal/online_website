import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  MessageCircle,
  PackageCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { MEDIA, WHY_SHOP_POINTS, formatINR } from '../data/catalog.js';
import { STORE_CONFIG } from '../data/storeConfig.js';
import { fetchCategories, fetchFeaturedProducts } from '../services/productService.js';
import ProductCard from '../components/ProductCard.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import NewsletterSection from '../components/NewsletterSection.jsx';

const WHY_ICONS = {
  sparkles: Sparkles,
  package: PackageCheck,
  file: FileText,
  message: MessageCircle,
};

function ProductRowSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-96 animate-pulse rounded-2xl border border-border bg-cream/70" />
      ))}
    </div>
  );
}

function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState({
    bestSellers: [],
    newArrivals: [],
    trending: [],
    recommended: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    Promise.all([fetchCategories(), fetchFeaturedProducts()])
      .then(([cats, feat]) => {
        if (cancelled) return;
        setCategories(cats);
        setFeatured(feat);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Unable to load storefront products right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-blush/55">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-18">
          <div className="relative z-10 max-w-xl lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-ivory/85 px-4 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-gold-dark uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Festive Collection Preview
            </span>
            <h1 className="mt-5 font-serif text-4xl leading-[1.12] font-medium tracking-tight text-charcoal sm:text-5xl lg:text-[56px]">
              Timeless Elegance,{' '}
              <span className="text-gold-dark italic">Curated for Every Occasion</span>
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Explore thoughtfully selected Indian artificial jewellery—statement necklace sets,
              jhumkas, bangles, bracelets, rings, and pendant sets in warm champagne gold tones.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase shadow-sm transition hover:bg-gold-dark"
              >
                Shop Now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/collections"
                className="inline-flex items-center gap-2 rounded-full border border-charcoal/25 bg-ivory/75 px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-charcoal uppercase transition hover:border-gold hover:bg-ivory"
              >
                Explore Collection
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-[2rem] border border-gold/30 bg-ivory shadow-[0_24px_60px_-24px_rgba(41,37,36,0.28)]">
              <img
                src={MEDIA.hero}
                alt="Curated kundan choker necklace set and matching jhumkas"
                className="aspect-[16/10] w-full object-cover sm:aspect-[16/11]"
              />
              <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between rounded-2xl border border-gold/30 bg-ivory/92 px-4 py-3 backdrop-blur-md sm:left-auto sm:min-w-64">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-gold-dark uppercase">
                    Featured Set
                  </p>
                  <p className="font-serif text-sm font-medium text-charcoal">
                    Rajwada Bridal Necklace Set
                  </p>
                </div>
                <Link
                  to="/product/rajwada-bridal-kundan-necklace-set"
                  className="ml-4 shrink-0 rounded-full bg-charcoal px-3.5 py-1.5 text-[10px] font-semibold tracking-wider text-ivory uppercase hover:bg-gold-dark"
                >
                  View
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {error}
          </div>
        </div>
      )}

      {/* 2. Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
        <SectionHeading
          eyebrow="Browse Categories"
          title="Shop by Category"
          subtitle="Select a category to explore curated artificial jewellery pieces for weddings, festivals, and everyday elegance."
        />

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-cream/70" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.slug}
                to={`/category/${category.slug}`}
                className="group relative overflow-hidden rounded-2xl border border-border bg-blush/30 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lg"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={category.image}
                    alt={category.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-medium text-charcoal sm:text-xl">
                      {category.name}
                    </h3>
                    <span className="text-[11px] font-medium text-gold-dark">
                      {category.count} items
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{category.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Best Sellers */}
      <section className="bg-cream/65 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Popular Picks"
            title="Best Sellers"
            subtitle="Versatile favourites curated from our festive and bridal selection."
            align="left"
            actionLabel="View All"
            actionTo="/shop"
          />
          {loading ? (
            <ProductRowSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Special Offer Banner */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-gold/40 bg-blush px-7 py-9 sm:flex-row sm:items-center sm:px-12">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-gold-dark uppercase">
              <Tag className="h-3.5 w-3.5" />
              Special Festive Offer
            </p>
            <h2 className="mt-2 font-serif text-2xl font-medium text-charcoal sm:text-3xl">
              Enjoy {STORE_CONFIG.offerLabel}
            </h2>
            <p className="mt-2 text-sm text-muted">
              Apply coupon code{' '}
              <span className="rounded border border-gold/60 bg-ivory px-2 py-0.5 font-mono text-xs font-semibold text-charcoal">
                {STORE_CONFIG.offerCode}
              </span>{' '}
              in your shopping bag or checkout.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark"
          >
            Shop Offer <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 5. New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <SectionHeading
          eyebrow="Just Added"
          title="New Arrivals"
          subtitle="Fresh additions across earrings, necklace sets, bracelets, and pendant sets."
          align="left"
          actionLabel="Explore All"
          actionTo="/shop?sort=newest"
        />
        {loading ? (
          <ProductRowSkeleton />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 6. New Collection Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="overflow-hidden rounded-[2rem] bg-charcoal text-ivory shadow-xl">
          <div className="grid grid-cols-1 items-center lg:grid-cols-12">
            <div className="p-8 sm:p-12 lg:col-span-6 lg:p-14">
              <p className="text-[11px] font-semibold tracking-[0.24em] text-gold uppercase">
                New Collection
              </p>
              <h2 className="mt-3 font-serif text-3xl leading-tight font-medium sm:text-4xl">
                The Trousseau Keepsake Edit
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/75">
                Coordinated bridal sets, layered necklaces, and gift-ready velvet boxes designed
                to make styling effortless for weddings and celebrations.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/collections"
                  className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase transition hover:bg-gold-soft"
                >
                  Explore Collection <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/category/necklace-sets"
                  className="inline-flex items-center gap-2 rounded-full border border-ivory/25 px-6 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:border-gold hover:text-gold"
                >
                  Necklace Sets
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <img
                src={MEDIA.collection}
                alt="The Trousseau Keepsake jewellery collection"
                className="h-full min-h-[260px] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Trending Jewellery */}
      <section className="bg-cream/65 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="In the Spotlight"
            title="Trending Jewellery"
            subtitle="Statement silhouettes ideal for festive gatherings, weddings, and evening styling."
            align="left"
            actionLabel="View More"
            actionTo="/shop"
          />
          {loading ? (
            <ProductRowSkeleton />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.trending.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 8. Recommended Collection */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <SectionHeading
          eyebrow="Handpicked For You"
          title="Recommended Collection"
          subtitle="Balanced everyday pieces and coordinated sets that pair smoothly across outfits."
          align="left"
          actionLabel="Shop All"
          actionTo="/shop"
        />
        {loading ? (
          <ProductRowSkeleton />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.recommended.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 9. Configurable Free Shipping Promo */}
      <section className="border-y border-border bg-white py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blush text-gold-dark">
              <Truck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-medium text-charcoal">
                Free Shipping Above {formatINR(STORE_CONFIG.freeShippingThreshold)}
              </h2>
              <p className="text-xs text-muted">
                Orders below this threshold carry a configurable{' '}
                {formatINR(STORE_CONFIG.flatShippingFee)} shipping charge shown before confirmation.
              </p>
            </div>
          </div>
          <Link
            to="/shipping-and-returns"
            className="shrink-0 rounded-full border border-gold px-5 py-2 text-xs font-semibold tracking-[0.12em] text-charcoal uppercase transition hover:bg-blush/60"
          >
            Shipping Policy
          </Link>
        </div>
      </section>

      {/* 10. Why Shop With Us */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <SectionHeading
          eyebrow="Our Commitment"
          title="Why Shop With Us"
          subtitle="Clear details, careful packaging, and attentive service for every order."
        />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_SHOP_POINTS.map((point) => {
            const Icon = WHY_ICONS[point.icon] || Sparkles;
            return (
              <div
                key={point.title}
                className="rounded-2xl border border-border bg-white p-6 text-center transition hover:border-gold/50"
              >
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blush text-gold-dark">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-serif text-lg font-medium text-charcoal">{point.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{point.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 11. Newsletter Subscription */}
      <NewsletterSection />
    </div>
  );
}

export default HomePage;
