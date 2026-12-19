import { useEffect, useState } from 'react';
import { Link } from '../../lib/router';
import { api } from '../../lib/api';
import { inr } from '../../lib/format';
import { Spinner, ErrorBox } from '../../components/ui';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [ai, setAi] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders/stats').then(setStats).catch((e) => setError(e.message));
    api('/admin/status').then((d) => setAi(d.ai)).catch(() => {});
  }, []);

  if (error) return <ErrorBox>{error}</ErrorBox>;
  if (!stats) return <Spinner />;

  const tiles = [
    ['Revenue', inr(stats.revenue)],
    ['Orders', stats.orderCount],
    ['Shoes listed', stats.productCount],
    ['Shoppers', stats.userCount],
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">{label}</p>
            <p className="mt-2 font-display text-3xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div className="card p-5 text-sm">
        AI features: {ai === null ? '…' : ai ? <span className="font-semibold text-green-700">Claude API connected</span> : <span className="font-semibold text-amber-700">using built-in fallback (set ANTHROPIC_API_KEY on the server to enable Claude)</span>}
      </div>

      <div className="card p-5">
        <h3 className="text-lg font-bold">Low stock (2 or fewer in a size)</h3>
        {stats.lowStock.length === 0 ? (
          <p className="mt-2 text-sm text-ink/60">All sizes are well stocked.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/10">
            {stats.lowStock.map((p) => (
              <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span><span className="font-semibold">{p.name}</span> <span className="text-ink/50">· {p.brand}</span></span>
                <span className="flex items-center gap-1">
                  {p.sizes.filter((s) => s.stock <= 2).map((s) => (
                    <span key={s.size} className={`chip ${s.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>UK {s.size}: {s.stock}</span>
                  ))}
                  <Link to={`/admin/products/${p._id}/edit`} className="ml-2 font-semibold underline">Restock</Link>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
