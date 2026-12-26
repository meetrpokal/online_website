import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const POLICIES = {
  privacy: {
    eyebrow: 'Legal & Trust',
    title: 'Privacy Policy',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'When you browse or place an order with Aarohi Jewels, we collect essential contact and delivery details such as your name, email address, phone number, and shipping address.',
      },
      {
        heading: 'How We Use Your Information',
        body: 'Your details are used strictly to fulfil orders, share shipping updates, provide styling assistance, and—only with your consent—send festive launch previews.',
      },
      {
        heading: 'Payment Security',
        body: 'Online payments will be processed securely through encrypted payment gateways (planned Razorpay integration). We never store card numbers or UPI PINs on our servers.',
      },
      {
        heading: 'Your Rights & Contact',
        body: 'You may request updates or deletion of your personal data anytime by writing to care@aarohijewels.in.',
      },
    ],
  },
  terms: {
    eyebrow: 'Legal & Trust',
    title: 'Terms & Conditions',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: 'Product Representation',
        body: 'Because our artificial jewellery is hand-finished, minor variations in pearl lustre, kundan placement, or warm gold tone add character and are not treated as defects.',
      },
      {
        heading: 'Pricing & Orders',
        body: 'All prices are listed in Indian Rupees (INR) inclusive of applicable taxes. We reserve the right to cancel or revise orders in the rare event of pricing errors or stock unavailability.',
      },
      {
        heading: 'Jewellery Care',
        body: 'Keep pieces away from direct perfume, water, and harsh chemicals. Store individually in pouches to help preserve the finish.',
      },
      {
        heading: 'Intellectual Property',
        body: 'Brand styling, photography, copy, and design elements on this storefront belong to Aarohi Jewels and may not be reproduced without permission.',
      },
    ],
  },
  shipping: {
    eyebrow: 'Delivery & Care',
    title: 'Shipping & Return Policy',
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: 'Dispatch & Delivery Timelines',
        body: 'Orders are packed inside crush-proof keepsake boxes and dispatched within 24–48 business hours. Pan-India delivery typically takes 3–6 business days depending on pincode.',
      },
      {
        heading: 'Shipping Charges',
        body: 'Free shipping applies on orders above the configured store threshold (currently ₹1,499 in sample config). Orders below this amount carry a flat ₹99 sample fee.',
      },
      {
        heading: '7-Day Easy Returns & Exchanges',
        body: 'Unused, unworn items with original tags and packaging intact are eligible for exchange or return within 7 days of delivery. A brief unboxing video helps us resolve damaged-in-transit claims swiftly.',
      },
      {
        heading: 'Non-Returnable Items',
        body: 'For hygiene reasons, customized bridal edits and earrings with broken hygiene seals cannot be returned unless received damaged or incorrect.',
      },
    ],
  },
};

function PolicyPage({ type = 'privacy' }) {
  const policy = POLICIES[type] || POLICIES.privacy;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-16">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-charcoal"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
      </Link>

      <div className="rounded-3xl border border-border bg-white p-8 shadow-xs sm:p-12">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
          {policy.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
          {policy.title}
        </h1>
        <p className="mt-2 text-xs text-muted">{policy.updated}</p>

        <div className="mt-8 space-y-7 border-t border-border pt-8">
          {policy.sections.map((section, idx) => (
            <section key={section.heading}>
              <h2 className="font-serif text-xl font-medium text-charcoal">
                {idx + 1}. {section.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 rounded-2xl bg-blush/45 p-5 text-xs text-charcoal/80">
          Have a specific question? Reach our support desk via{' '}
          <Link to="/contact" className="font-semibold text-gold-dark underline">
            Contact Us
          </Link>
          .
        </div>
      </div>
    </div>
  );
}

export default PolicyPage;
