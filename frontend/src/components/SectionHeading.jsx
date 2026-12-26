import { Link } from 'react-router-dom';

function SectionHeading({ eyebrow, title, subtitle, align = 'center', actionLabel, actionTo }) {
  const isLeft = align === 'left';
  return (
    <div
      className={`mb-10 flex flex-col gap-3 ${
        isLeft
          ? 'items-start text-left md:flex-row md:items-end md:justify-between'
          : 'items-center text-center'
      }`}
    >
      <div className={isLeft ? 'max-w-xl' : 'mx-auto max-w-2xl'}>
        {eyebrow && (
          <p className="mb-2 text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="font-serif text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
          {title}
        </h2>
        {!isLeft && <div className="mx-auto mt-3.5 h-[1.5px] w-12 bg-gold" />}
        {subtitle && (
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">{subtitle}</p>
        )}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex shrink-0 items-center gap-1.5 border-b border-gold pb-1 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase transition hover:text-gold-dark"
        >
          {actionLabel} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}

export default SectionHeading;
