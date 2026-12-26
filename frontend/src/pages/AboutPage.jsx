import { Link } from 'react-router-dom';
import { ArrowRight, Gem, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { MEDIA } from '../data/catalog.js';
import SectionHeading from '../components/SectionHeading.jsx';

function AboutPage() {
  return (
    <div>
      <section className="bg-blush/50 py-14 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
              Our Heritage &amp; Craft
            </p>
            <h1 className="mt-3 font-serif text-4xl font-medium text-charcoal sm:text-5xl">
              Heirloom Beauty Without Compromise
            </h1>
            <p className="mt-5 text-sm leading-relaxed text-muted sm:text-base">
              Founded with a vision to make exquisite Indian artistry accessible for every
              celebration, Aarohi Jewels curates hand-finished artificial jewellery that captures
              the warmth of heirloom gold—lightweight, skin-safe, and thoughtfully priced.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Every choker, jhumka, and kada is inspected by hand for lustre, balanced weight, and
              lasting champagne-gold plating before it is nestled inside our signature blush
              keepsake box.
            </p>
            <Link
              to="/shop"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
            >
              Explore Our Pieces <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[2rem] border border-gold/30 shadow-lg">
              <img src={MEDIA.collection} alt="Aarohi Jewels curated collection" className="w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
        <SectionHeading
          eyebrow="Our Philosophy"
          title="Three Promises in Every Box"
        />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Gem,
              title: 'Artisanal Detailing',
              desc: 'Hand-set kundan, meenakari accents, and baroque pearl drops sourced from trusted karigar clusters.',
            },
            {
              icon: ShieldCheck,
              title: 'Gentle on Skin',
              desc: 'Warm champagne gold-toned finishes designed for festive wear—care tips included with every order.',
            },
            {
              icon: HeartHandshake,
              title: 'Transparent Care',
              desc: 'Honest pricing, luxury crush-proof packaging, and warm customer assistance whenever you need styling help.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-border bg-white p-7 text-center">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blush text-gold-dark">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="font-serif text-xl font-medium text-charcoal">{title}</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-6 rounded-3xl border border-gold/35 bg-cream p-8 text-center sm:flex-row sm:text-left">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-1 h-5 w-5 shrink-0 text-gold-dark" />
            <div>
              <h3 className="font-serif text-2xl font-medium text-charcoal">
                Need help styling your wedding look?
              </h3>
              <p className="mt-1 text-sm text-muted">
                Reach out to our boutique team for complimentary colour &amp; neckline matching.
              </p>
            </div>
          </div>
          <Link
            to="/contact"
            className="shrink-0 rounded-full bg-charcoal px-6 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
          >
            Contact Studio
          </Link>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
