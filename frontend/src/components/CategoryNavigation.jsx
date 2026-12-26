import { NavLink } from 'react-router-dom';
import { NAV_LINKS } from '../data/catalog.js';

function CategoryNavigation({ orientation = 'horizontal', onNavigate }) {
  if (orientation === 'vertical') {
    return (
      <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-border/70">
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `py-3.5 text-sm font-medium tracking-[0.06em] uppercase transition ${
                isActive ? 'text-gold-dark' : 'text-charcoal hover:text-gold-dark'
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    );
  }

  return (
    <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex xl:gap-8">
      {NAV_LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          className={({ isActive }) =>
            `relative py-1 text-[12px] font-medium tracking-[0.1em] uppercase transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:bg-gold after:transition-all after:duration-300 ${
              isActive
                ? 'text-gold-dark after:w-full'
                : 'text-charcoal/85 after:w-0 hover:text-gold-dark hover:after:w-full'
            }`
          }
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default CategoryNavigation;
