import { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';

function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section className="border-y border-border bg-blush/55 py-16 sm:py-20">
      <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-ivory text-gold-dark">
          <Mail className="h-5 w-5" />
        </div>
        <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
          The Aarohi Inner Circle
        </p>
        <h2 className="mt-2 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
          First Access to Festive Drops
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
          Join our styling list for private previews of bridal launches, care guides, and ₹200 off
          your first keepsake box.
        </p>

        {subscribed ? (
          <div className="mx-auto mt-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-5 py-3 text-sm font-medium text-emerald-700 shadow-sm">
            <CheckCircle2 className="h-4 w-4" />
            Welcome to Aarohi Jewels. Watch your inbox for code{' '}
            <span className="font-semibold">WELCOME200</span>.
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 rounded-full border border-gold/40 bg-ivory px-5 py-3 text-sm text-charcoal placeholder:text-muted/80 focus:border-gold focus:ring-2 focus:ring-gold/25 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark"
            >
              Subscribe <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        <p className="mt-4 text-[11px] text-muted">
          No spam, ever. Visual preview form for Step 2.
        </p>
      </div>
    </section>
  );
}

export default NewsletterSection;
