import { useEffect, useState } from 'react';
import { Link } from '../../lib/router';
import { api, qs } from '../../lib/api';
import { inr } from '../../lib/format';
import { ShoeImage, Spinner, ErrorBox } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function AdminProducts() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();

  const load = (query = q) =>
    api(`/products${qs({ q: query, limit: 48 })}`).then((d) => setItems(d.items)).catch((e) => setError(e.message));

  useEffect(() => { load(''); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async (p) => {
    if (!window.confirm(`Remove "${p.name}" from the store? Past orders will keep their details.`)) return;
    try {
      await api(`/products/${p._id}`, { method: 'DELETE' });
      toast('Shoe removed');
      load();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2">
          <input className="input w-64" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn-ghost">Search</button>
        </form>
        <Link to="/admin/products/new" className="btn-primary">+ Add shoe</Link>
      </div>
      <ErrorBox>{error}</ErrorBox>
      {!items ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/50">
              <tr>
                <th className="p-3">Shoe</th>
                <th className="p-3">Category</th>
                <th className="p-3">Price</th>
                <th className="p-3">Stock per size (UK 6 → 11)</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {items.map((p) => (
                <tr key={p._id}>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <ShoeImage src={p.image} alt={p.name} product={p} className="h-12 w-12 rounded-lg object-cover" />
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-xs text-ink/50">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 capitalize">{p.category}</td>
                  <td className="p-3 font-semibold">{inr(p.price)}</td>
                  <td className="p-3">
                    <div className="flex gap-1">
                      {p.sizes.map((s) => (
                        <span key={s.size} title={`UK ${s.size}`} className={`grid h-7 w-8 place-items-center rounded text-xs font-semibold ${s.stock === 0 ? 'bg-red-100 text-red-700' : s.stock <= 2 ? 'bg-amber-100 text-amber-800' : 'bg-mist'}`}>
                          {s.stock}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="whitespace-nowrap p-3 text-right">
                    <Link to={`/admin/products/${p._id}/edit`} className="font-semibold underline">Edit</Link>
                    <button onClick={() => remove(p)} className="ml-4 font-semibold text-red-600">Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
