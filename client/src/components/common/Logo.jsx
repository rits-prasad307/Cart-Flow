import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export function Logo({ className, inverted = false, to = '/' }) {
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-3 focus-visible:outline-champagne', className)}
      aria-label="Cart Flow Home"
    >
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          fill={inverted ? '#FAF7F2' : '#1A1715'}
        />
        <rect
          x="6"
          y="6"
          width="52"
          height="52"
          stroke="#A68652"
          strokeWidth="2"
        />
        <text
          x="50%"
          y="55%"
          dominantBaseline="middle"
          textAnchor="middle"
          fill={inverted ? '#1A1715' : '#FAF7F2'}
          fontFamily="Georgia, serif"
          fontSize="24"
          letterSpacing="2"
        >
          CF
        </text>
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-serif text-xl font-semibold tracking-[0.14em] uppercase',
            inverted ? 'text-ivory' : 'text-charcoal'
          )}
        >
          Cart Flow
        </span>
        <span
          className={cn(
            'mt-0.5 text-[9px] font-medium uppercase tracking-[0.26em]',
            inverted ? 'text-champagne-light' : 'text-stone'
          )}
        >
          Atelier
        </span>
      </div>
    </Link>
  );
}
