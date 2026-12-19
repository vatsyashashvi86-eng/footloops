// Simple line icons (inline SVG, no icon library needed)
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const I = ({ d, size = 20, className = '', children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" {...base}>
    {d ? <path d={d} /> : children}
  </svg>
);

export const BagIcon = (p) => <I {...p}><path d="M6 7h12l1 13H5L6 7z" /><path d="M9 7a3 3 0 0 1 6 0" /></I>;
export const HeartIcon = ({ filled, ...p }) => (
  <svg width={p.size || 20} height={p.size || 20} viewBox="0 0 24 24" className={p.className} aria-hidden="true" {...base} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3.2 5 6.5 5c2 0 3.3 1.1 4 2.2h3C14.2 6.1 15.5 5 17.5 5c3.3 0 5.2 3.4 3.7 6.4C19 15.6 12 20 12 20z" />
  </svg>
);
export const SearchIcon = (p) => <I {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></I>;
export const UserIcon = (p) => <I {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></I>;
export const MenuIcon = (p) => <I {...p} d="M4 7h16M4 12h16M4 17h16" />;
export const CloseIcon = (p) => <I {...p} d="M6 6l12 12M18 6L6 18" />;
export const TruckIcon = (p) => <I {...p}><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></I>;
export const ReturnIcon = (p) => <I {...p}><path d="M9 14L4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></I>;
export const RulerIcon = (p) => <I {...p}><path d="M3 17L17 3l4 4L7 21z" /><path d="M7 13l2 2M10 10l2 2M13 7l2 2" /></I>;
export const SparkIcon = (p) => <I {...p} d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />;
export const ShieldIcon = (p) => <I {...p}><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></I>;
export const ArrowIcon = (p) => <I {...p} d="M5 12h14M13 6l6 6-6 6" />;
export const CheckIcon = (p) => <I {...p} d="M5 12l5 5 9-10" />;
export const PinIcon = (p) => <I {...p}><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></I>;
