import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
      <p className="text-xs font-semibold tracking-[0.24em] text-gold-dark uppercase">404</p>
      <h1 className="mt-3 font-serif text-4xl font-medium text-charcoal">Page Not Found</h1>
      <p className="mt-3 text-sm text-muted">
        The jewellery piece or page you are looking for may have moved.
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
      >
        <ArrowLeft className="h-4 w-4" /> Return Home
      </Link>
    </div>
  );
}

export default NotFoundPage;
