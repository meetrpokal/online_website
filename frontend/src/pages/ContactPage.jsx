import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';

function ContactPage() {
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-12 rounded-3xl border border-border bg-blush/50 px-6 py-12 text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
          Concierge &amp; Styling Help
        </p>
        <h1 className="mt-2 font-serif text-4xl font-medium text-charcoal">Contact Us</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted">
          Questions about bridal sets, bulk gifting, or order tracking? Our styling team responds
          within one business day.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          {[
            {
              icon: Phone,
              title: 'Call Our Studio',
              detail: '+91 98765 43210',
              sub: 'Mon – Sat, 10:30 AM – 7:30 PM IST',
            },
            {
              icon: Mail,
              title: 'Email Support',
              detail: 'care@aarohijewels.in',
              sub: 'For orders, returns & bridal enquiries',
            },
            {
              icon: MessageCircle,
              title: 'WhatsApp Styling',
              detail: 'Visual Contact Option',
              sub: 'Share your outfit photo for matching recommendations',
            },
            {
              icon: MapPin,
              title: 'Boutique Showroom',
              detail: '24, Johari Arcade, C-Scheme',
              sub: 'Jaipur, Rajasthan 302001',
            },
          ].map(({ icon: Icon, title, detail, sub }) => (
            <div key={title} className="flex items-start gap-4 rounded-2xl border border-border bg-white p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush text-gold-dark">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-medium text-charcoal">{title}</h2>
                <p className="text-sm font-medium text-charcoal/90">{detail}</p>
                <p className="mt-0.5 text-xs text-muted">{sub}</p>
              </div>
            </div>
          ))}

          <div className="flex items-center gap-3 rounded-2xl bg-charcoal p-5 text-xs text-ivory/80">
            <Clock className="h-4 w-4 shrink-0 text-gold" />
            <span>Closed on Sundays &amp; national holidays. Express dispatch resumes next morning.</span>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-white p-8 sm:p-10 lg:col-span-7">
          <h2 className="font-serif text-2xl font-medium text-charcoal">Send a Message</h2>
          <p className="mt-1 text-sm text-muted">Visual preview form for Step 2.</p>

          {sent && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Thank you! Your message preview has been recorded.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                Subject
              </label>
              <select className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:outline-none">
                <option>Product &amp; Styling Advice</option>
                <option>Order Status / Delivery</option>
                <option>Returns &amp; Exchanges</option>
                <option>Bridal Trousseau / Bulk Gifting</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                Message
              </label>
              <textarea
                rows={5}
                required
                placeholder="Tell us how we can help..."
                className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-charcoal px-7 py-3.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark"
            >
              Send Message <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ContactPage;
