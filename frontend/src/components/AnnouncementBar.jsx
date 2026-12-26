import { Sparkles } from 'lucide-react';
import { STORE_CONFIG } from '../data/storeConfig.js';
import { formatINR } from '../data/catalog.js';

function AnnouncementBar() {
  return (
    <div className="bg-charcoal px-4 py-2 text-center text-[11px] font-medium tracking-[0.14em] text-ivory uppercase sm:text-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
        <Sparkles className="h-3 w-3 shrink-0 text-gold" />
        <span>
          Free Shipping on Orders Above {formatINR(STORE_CONFIG.freeShippingThreshold)} &middot;
          Use Code <span className="font-semibold text-gold">{STORE_CONFIG.offerCode}</span> (Sample Offer)
        </span>
        <Sparkles className="hidden h-3 w-3 shrink-0 text-gold sm:inline" />
      </div>
    </div>
  );
}

export default AnnouncementBar;
