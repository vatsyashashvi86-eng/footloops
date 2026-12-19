import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner, ErrorBox } from '../../components/ui';

const ABOUT = {
  users: 'Everyone who signed up. Password is stored hashed. role = user or admin.',
  products: 'Every shoe. sizes = stock for UK 6 to UK 11.',
  carts: 'One cart per user (user = users._id). items = product + size + qty.',
  orders: 'Placed orders (user = users._id). Prices are copied at purchase time.',
  coupons: 'Discount codes, minimum order and expiry.',
  reviews: 'One review per buyer per shoe (user → users, product → products).',
};

// Read-only view of the database, so you can show the exact row that changed
export default function AdminDatabase() {
  const [tables, setTables] = useState(null);
  const [active, setActive] = useState('products');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/admin/db').then((d) => setTables(d.tables)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const rows = useMemo(() => {
    if (!tables) return [];
    const list = [...tables[active]].reverse(); // newest first
    if (!q.trim()) return list;
    const needle = q.toLowerCase();
    return list.filter((r) => JSON.stringify(r).toLowerCase().includes(needle));
  }, [tables, active, q]);

  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!tables) return <Spinner />;

  const summary = (r) => {
    if (active === 'users') return `${r.name} · ${r.email} · ${r.role}`;
    if (active === 'products') return `${r.brand} ${r.name} · ₹${r.price} · stock ${r.sizes.map((s) => `${s.size}:${s.stock}`).join(' ')}${r.isActive ? '' : ' · REMOVED'}`;
    if (active === 'carts') return `user ${r.user.slice(-6)} · ${r.items.length} items${r.coupon ? ` · ${r.coupon}` : ''}`;
    if (active === 'orders') return `user ${r.user.slice(-6)} · ₹${r.total} · ${r.status} · ${r.items.map((i) => `${i.name} UK${i.size}×${i.qty}`).join(', ')}`;
    if (active === 'coupons') return `${r.code} · ${r.type === 'percent' ? r.value + '%' : '₹' + r.value} · min ₹${r.minOrder}${r.active ? '' : ' · disabled'}`;
    if (active === 'reviews') return `${r.name} · ${r.rating}★ · ${r.comment}`;
    return r._id;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {Object.keys(tables).map((t) => (
          <button key={t} onClick={() => { setActive(t); setOpen(null); }} className={`chip border px-3 py-1.5 ${active === t ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-white'}`}>
            {t} <span className="ml-1 opacity-60">{tables[t].length}</span>
          </button>
        ))}
        <button onClick={load} className="btn-ghost ml-auto px-4 py-1.5">↻ Refresh</button>
      </div>
      <p className="text-sm text-ink/60"><span className="font-semibold text-ink">{active}:</span> {ABOUT[active]}</p>
      <input className="input" placeholder={`Search ${active}…`} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="card divide-y divide-ink/5">
        {rows.length === 0 && <p className="p-4 text-sm text-ink/50">No rows.</p>}
        {rows.map((r) => (
          <div key={r._id}>
            <button onClick={() => setOpen(open === r._id ? null : r._id)} className="flex w-full items-center gap-3 p-3 text-left text-sm hover:bg-mist/50">
              <code className="shrink-0 rounded bg-mist px-1.5 py-0.5 text-xs">{r._id.slice(-6)}</code>
              <span className="min-w-0 flex-1 truncate">{summary(r)}</span>
              <span className="text-ink/40">{open === r._id ? '▲' : '▼'}</span>
            </button>
            {open === r._id && (
              <pre className="max-h-96 overflow-auto bg-ink p-4 text-xs leading-relaxed text-volt">{JSON.stringify(r, null, 2)}</pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
