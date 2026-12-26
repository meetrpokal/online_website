import { Link } from 'react-router-dom';

function Logo({ size = 'md', light = false }) {
  const sizes = {
    sm: { mark: 'h-7 w-7', text: 'text-lg', sub: 'text-[9px]' },
    md: { mark: 'h-9 w-9', text: 'text-xl', sub: 'text-[9px]' },
    lg: { mark: 'h-11 w-11', text: 'text-2xl', sub: 'text-[10px]' },
  }[size];

  return (
    <Link to="/" className="group inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={`${sizes.mark} shrink-0 transition-transform duration-300 group-hover:scale-105`}
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="20"
          r="18.5"
          stroke="#C5A46D"
          strokeWidth="1.2"
          fill={light ? 'transparent' : '#FFFDF8'}
        />
        <path
          d="M20 7.5L26.5 18.5L20 31.5L13.5 18.5L20 7.5Z"
          stroke="#C5A46D"
          strokeWidth="1.3"
          fill="#F8E8E8"
          fillOpacity={light ? '0.2' : '0.85'}
        />
        <circle cx="20" cy="18.5" r="2.2" fill="#C5A46D" />
        <path d="M10.5 18.5H13.5M26.5 18.5H29.5" stroke="#C5A46D" strokeWidth="1" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-serif ${sizes.text} font-semibold tracking-[0.14em] uppercase ${
            light ? 'text-ivory' : 'text-charcoal'
          }`}
        >
          Aarohi
        </span>
        <span
          className={`${sizes.sub} mt-1 font-medium tracking-[0.28em] uppercase ${
            light ? 'text-gold-soft' : 'text-gold-dark'
          }`}
        >
          Jewels
        </span>
      </div>
    </Link>
  );
}

export default Logo;
