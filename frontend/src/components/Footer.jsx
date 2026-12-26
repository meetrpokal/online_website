import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import Logo from './Logo.jsx';
import { CATEGORIES } from '../data/catalog.js';
import { STORE_CONFIG } from '../data/storeConfig.js';

function Footer() {
  return (
    <footer className="bg-charcoal text-ivory/85">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo size="md" light />
            <p className="max-w-xs text-sm leading-relaxed text-ivory/65">
              Curated Indian artificial jewellery featuring warm champagne gold tones, festive
              statement pieces, and minimal everyday designs.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ivory/20 text-ivory/80 transition hover:border-gold hover:text-gold"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <Link
                to="/contact"
                aria-label="Email us"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ivory/20 text-ivory/80 transition hover:border-gold hover:text-gold"
              >
                <Mail className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                aria-label="Call us"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ivory/20 text-ivory/80 transition hover:border-gold hover:text-gold"
              >
                <Phone className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold tracking-[0.18em] text-gold uppercase">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-ivory/70">
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link to={`/category/${cat.slug}`} className="transition hover:text-gold-soft">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold tracking-[0.18em] text-gold uppercase">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-ivory/70">
              <li><Link to="/shop" className="transition hover:text-gold-soft">Shop All</Link></li>
              <li><Link to="/collections" className="transition hover:text-gold-soft">Collections</Link></li>
              <li><Link to="/about" className="transition hover:text-gold-soft">About Us</Link></li>
              <li><Link to="/contact" className="transition hover:text-gold-soft">Contact Us</Link></li>
              <li><Link to="/shipping-and-returns" className="transition hover:text-gold-soft">Shipping &amp; Return Policy</Link></li>
              <li><Link to="/privacy-policy" className="transition hover:text-gold-soft">Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions" className="transition hover:text-gold-soft">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-semibold tracking-[0.18em] text-gold uppercase">
              Contact Details
            </h3>
            <ul className="space-y-3 text-sm text-ivory/70">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{STORE_CONFIG.studioAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold" />
                <span>{STORE_CONFIG.supportPhone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold" />
                <span>{STORE_CONFIG.supportEmail}</span>
              </li>
              <li className="pt-1 text-xs text-ivory/50">{STORE_CONFIG.studioHours}</li>
              <li className="pt-1">
                <Link to="/admin/login" className="text-xs font-medium text-gold hover:underline">
                  Admin Portal →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-ivory/10 pt-6 text-xs text-ivory/55 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {STORE_CONFIG.brandName}. All rights reserved.</p>
          <p className="text-[11px] text-ivory/45">
            Sample storefront preview &middot; Payments &amp; shipping connect in later steps.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
