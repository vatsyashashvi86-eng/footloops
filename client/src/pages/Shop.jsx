import { useEffect, useState } from 'react';
import { useSearchParams } from '../lib/router';
import { api, qs } from '../lib/api';
import { SIZES, CATEGORIES, titleCase } from '../lib/format';
import ProductCard from '../components/ProductCard';
import { ErrorBox, Empty, CardSkeleton } from '../components/ui';

const PRICE_PRESETS = [
  { label: 'Under ₹5,000', min: '', max: 5000 },
  { label: '₹5,000 – ₹10,000', min: 5000, max: 10000 },
  { label: '₹10,000 – ₹15,000', min: 10000, max: 15000 },
  { label: 'Above ₹15,000', min: 15000, max: '' },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState({ brands: [] });
  const [result, setResult] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const f = {
    q: params.get('q') || '',
    brand: params.get('brand') ? params.get('brand').split(',') : [],
    category: params.get('category') || '',
    size: params.get('size') ? Number(params.get('size')) : '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    sort: params.get('sort') || 'newest',
    page: Number(params.get('page')) || 1,
  };
  const [priceDraft, setPriceDraft] = useState({ min: f.minPrice, max: f.maxPrice });

  useEffect(() => {
    api('/products/meta').then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    setPriceDraft({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });
    const ctrl = new AbortController();
    setLoading(true);
    setError('');
    api(`/products${qs({ ...Object.fromEntries(params), limit: 12 })}`, { signal: ctrl.signal })
      .then(setResult)
      .catch((e) => e.name !== 'AbortError' && setError(e.message))
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [params]);

  const set = (changes) => {
    const next = { ...f, page: 1, ...changes };
    setParams(qs(next).slice(1) ? new URLSearchParams(qs(next).slice(1)) : new URLSearchParams());
  };
  const toggleBrand = (b) => set({ brand: f.brand.includes(b) ? f.brand.filter((x) => x !== b) : [...f.brand, b] });
  const clearAll = () => setParams(new URLSearchParams());
  const activeCount = f.brand.length + (f.category ? 1 : 0) + (f.size ? 1 : 0) + (f.minPrice || f.maxPrice ? 1 : 0) + (f.q ? 1 : 0);

  const sidebar = (
    <div className="space-y-7">
      <div>
        <h4 className="label">Size (UK)</h4>
        <div className="grid grid-cols-3 gap-2">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => set({ size: f.size === s ? '' : s })}
              className={`rounded-xl border py-2 text-sm font-semibold transition ${f.size === s ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
            >
              UK {s}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink/50">Shows only shoes in stock in that size.</p>
      </div>

      <div>
        <h4 className="label">Brand</h4>
        <div className="space-y-2">
          {meta.brands.map((b) => (
            <label key={b} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={f.brand.includes(b)} onChange={() => toggleBrand(b)} />
              {b}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h4 className="label">Category</h4>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => set({ category: f.category === c ? '' : c })}
              className={`chip border px-3 py-1.5 ${f.category === c ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
            >
              {titleCase(c)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="label">Price range</h4>
        <div className="space-y-1.5">
          {PRICE_PRESETS.map((p) => {
            const on = String(f.minPrice) === String(p.min) && String(f.maxPrice) === String(p.max);
            return (
              <button key={p.label} onClick={() => set(on ? { minPrice: '', maxPrice: '' } : { minPrice: p.min, maxPrice: p.max })} className={`block text-sm ${on ? 'font-bold underline' : 'text-ink/70 hover:text-ink'}`}>
                {p.label}
              </button>
            );
          })}
        </div>
        <form
          className="mt-3 flex items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); set({ minPrice: priceDraft.min, maxPrice: priceDraft.max }); }}
        >
          <input type="number" min="0" placeholder="Min" className="input px-2.5 py-2" value={priceDraft.min} onChange={(e) => setPriceDraft({ ...priceDraft, min: e.target.value })} />
          <span className="text-ink/40">–</span>
          <input type="number" min="0" placeholder="Max" className="input px-2.5 py-2" value={priceDraft.max} onChange={(e) => setPriceDraft({ ...priceDraft, max: e.target.value })} />
          <button className="btn-primary px-3 py-2">Go</button>
        </form>
      </div>

      {activeCount > 0 && <button onClick={clearAll} className="btn-ghost w-full">Clear all filters</button>}
    </div>
  );

  return (
    <div className="container-x py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {f.q ? `Results for “${f.q}”` : f.category ? `${titleCase(f.category)} Shoes` : 'All Shoes'}
          </h1>
          <p className="mt-1 text-sm text-ink/60">{loading ? 'Searching…' : `${result.total} ${result.total === 1 ? 'shoe' : 'shoes'}`}{f.size ? ` in stock in UK ${f.size}` : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost lg:hidden" onClick={() => setShowFilters((s) => !s)}>Filters {activeCount ? `(${activeCount})` : ''}</button>
          <select value={f.sort} onChange={(e) => set({ sort: e.target.value })} className="input w-auto rounded-full" aria-label="Sort">
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside className={`${showFilters ? 'block' : 'hidden'} card h-fit p-5 lg:sticky lg:top-28 lg:block`}>{sidebar}</aside>
        <div>
          {error && <ErrorBox>{error}</ErrorBox>}
          {loading ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 xl:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((i) => <CardSkeleton key={i} />)}</div>
          ) : result.items.length === 0 ? (
            <Empty title="No shoes match your filters" text="Try removing a filter or choosing another size." />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-5 gap-y-10 xl:grid-cols-3">
                {result.items.map((p) => <ProductCard key={p._id} product={p} highlightSize={f.size || undefined} />)}
              </div>
              {result.pages > 1 && (
                <div className="mt-10 flex justify-center gap-2">
                  {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => (
                    <button key={n} onClick={() => set({ page: n })} className={`h-10 w-10 rounded-full border text-sm font-semibold ${n === result.page ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
