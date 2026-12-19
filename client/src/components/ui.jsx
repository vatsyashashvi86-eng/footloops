import { useState } from 'react';
import { Link } from '../lib/router';
import { useUI } from '../context/UIContext';
import { HeartIcon } from './Icons';
import ShoeRender from './ShoeRender';

// Product photo. If the photo can't load (or in the offline preview), a studio-style
// render matched to the shoe's colourway and category is shown instead.
const noRemote = () => typeof window !== 'undefined' && window.__footloopNoRemoteImages;

export function ShoeImage({ src, alt, product, className = '', bare = false, style }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src || noRemote()) return <ShoeRender product={product || { name: alt }} className={className} background={!bare} style={style} />;
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={className} style={style} />;
}

export function Stars({ value = 0, size = 'text-sm', showValue = false, count }) {
  return (
    <span className={`inline-flex items-center gap-1 ${size}`} aria-label={`${value} out of 5 stars`}>
      <span className="tracking-tight">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={i <= Math.round(value) ? 'text-ink' : 'text-ink/15'}>★</span>
        ))}
      </span>
      {showValue && <span className="font-semibold">{Number(value).toFixed(1)}</span>}
      {count !== undefined && <span className="text-muted">({count})</span>}
    </span>
  );
}

export function HeartButton({ id, className = '' }) {
  const { isSaved, toggleSave } = useUI();
  const on = isSaved(id);
  return (
    <button
      type="button"
      aria-label={on ? 'Remove from wishlist' : 'Save to wishlist'}
      aria-pressed={on}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(id); }}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm transition hover:scale-105 ${on ? 'text-flame' : 'text-ink'} ${className}`}
    >
      <HeartIcon filled={on} size={18} />
    </button>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink/15 border-t-ink" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-square rounded-2xl" />
      <div className="mt-3 space-y-2">
        <div className="skeleton h-3 w-16 rounded" />
        <div className="skeleton h-4 w-40 rounded" />
        <div className="skeleton h-4 w-20 rounded" />
      </div>
    </div>
  );
}

export function Empty({ title, text, action, to = '/shop', icon }) {
  return (
    <div className="card fade-in mx-auto max-w-md p-10 text-center">
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-mist text-ink">{icon || <SneakerMini />}</div>
      <h3 className="text-xl font-bold">{title}</h3>
      {text && <p className="mt-2 text-sm text-muted">{text}</p>}
      {action && <Link to={to} className="btn-primary mt-6">{action}</Link>}
    </div>
  );
}

const SneakerMini = () => (
  <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><path d="M6 42c0-6 2-11 7-13l17-7c4-2 7-5 10-6h6c3 0 4 2 6 4 4 4 8 6 8 22H6z" fill="currentColor" /><path d="M6 46h54" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
);

export function ErrorBox({ children }) {
  if (!children) return null;
  return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{children}</div>;
}

const STATUS_STYLES = {
  Placed: 'bg-blue-50 text-blue-700',
  Shipped: 'bg-amber-50 text-amber-700',
  Delivered: 'bg-green-50 text-green-700',
  Cancelled: 'bg-red-50 text-red-700',
};

export function StatusChip({ status }) {
  return <span className={`chip ${STATUS_STYLES[status] || 'bg-mist'}`}>{status}</span>;
}
