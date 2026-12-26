import { Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

function SearchBar({ onSubmitComplete, autoFocus = false, className = '' }) {
  const { searchQuery, setSearchQuery } = useStore();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
    if (onSubmitComplete) onSubmitComplete();
  };

  return (
    <form onSubmit={handleSubmit} className={`relative w-full ${className}`} role="search">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        type="text"
        value={searchQuery}
        autoFocus={autoFocus}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search earrings, necklace sets, bangles, bracelets..."
        className="w-full rounded-full border border-border bg-ivory py-2.5 pr-10 pl-10 text-sm text-charcoal placeholder:text-muted/80 focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => setSearchQuery('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full p-1 text-muted hover:bg-blush hover:text-charcoal"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
  );
}

export default SearchBar;
