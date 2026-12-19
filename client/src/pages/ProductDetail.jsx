import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useLocation } from '../lib/router';
import { api } from '../lib/api';
import { inr, date, titleCase } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { ShoeImage, Stars, Spinner, Empty, ErrorBox, HeartButton } from '../components/ui';
import ProductCard from '../components/ProductCard';

// Gallery views: side, other side, toe close-up, heel close-up
const VIEWS = [
  { label: 'Side view', transform: 'none', origin: 'center' },
  { label: 'Other side', transform: 'scaleX(-1)', origin: 'center' },
  { label: 'Toe detail', transform: 'scale(1.45)', origin: '75% 60%' },
  { label: 'Heel detail', transform: 'scale(1.45)', origin: '25% 55%' },
];

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { add } = useCart();
  const { openDrawer, addRecent } = useUI();
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [size, setSize] = useState(null);
  const [view, setView] = useState(0);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  const load = useCallback(() => {
    setError('');
    return api(`/products/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    setData(null);
    setSize(null);
    setView(0);
    load();
  }, [load]);

  useEffect(() => {
    if (data?.product?._id) addRecent(data.product._id);
  }, [data, addRecent]);

  if (error) return <div className="container-x py-20"><Empty title="Shoe not found" text={error} action="Back to the shop" /></div>;
  if (!data) return <Spinner />;

  const { product, related } = data;
  const off = product.mrp && product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  const selected = product.sizes.find((s) => s.size === size);
  const soldOut = product.sizes.every((s) => s.stock === 0);
  const buyLabel = soldOut ? 'Sold out' : adding ? 'Adding…' : !user ? 'Sign in to add to bag' : size ? `Add to bag · UK ${size}` : 'Add to bag';

  const addToCart = async () => {
    setAddError('');
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    if (!size) {
      setAddError('Please select a size.');
      document.getElementById('sizes')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setAdding(true);
    try {
      await add(product._id, size);
      openDrawer();
    } catch (e) {
      setAddError(e.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="container-x pb-28 pt-8 lg:pb-8">
      <nav className="mb-6 text-sm text-ink/50">
        <Link to="/shop" className="hover:text-ink">Shop</Link> / <Link to={`/shop?category=${product.category}`} className="hover:text-ink">{titleCase(product.category)}</Link> / <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="h-fit lg:sticky lg:top-28">
        <div className="relative overflow-hidden rounded-3xl bg-mist">
          <ShoeImage
            src={product.image}
            alt={product.name}
            product={product}
            className="aspect-square h-full w-full object-cover transition duration-500"
            style={{ transform: VIEWS[view].transform, transformOrigin: VIEWS[view].origin }}
          />
          <HeartButton id={product._id} className="absolute right-4 top-4 h-12 w-12 text-xl" />
          {off > 0 && <span className="sticker absolute left-4 top-4 bg-flame text-white">-{off}%</span>}
        </div>
        <div className="mt-3 grid grid-cols-4 gap-3">
          {VIEWS.map((v, k) => (
            <button key={v.label} onClick={() => setView(k)} aria-label={v.label} className={`overflow-hidden rounded-xl border-2 bg-mist transition ${view === k ? 'border-ink' : 'border-transparent hover:border-line'}`}>
              <ShoeImage src={product.image} alt={v.label} product={product} className="aspect-square w-full object-cover" style={{ transform: v.transform, transformOrigin: v.origin }} />
            </button>
          ))}
        </div>
        </div>

        <div>
          <Link to={`/shop?brand=${encodeURIComponent(product.brand)}`} className="text-sm font-semibold uppercase tracking-wider text-muted hover:text-ink">{product.brand}</Link>
          <h1 className="mt-1 text-4xl font-bold leading-tight sm:text-5xl">{product.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {product.numReviews > 0 ? (
              <a href="#reviews"><Stars value={product.rating} showValue count={product.numReviews} /></a>
            ) : (
              <span className="text-ink/50">No reviews yet</span>
            )}
            <span className="chip bg-mist capitalize">{product.category}</span>
            {product.color && <span className="text-ink/60">{product.color}</span>}
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{inr(product.price)}</span>
            {off > 0 && (
              <>
                <span className="text-lg text-ink/40 line-through">{inr(product.mrp)}</span>
                <span className="chip bg-flame text-white">{off}% off</span>
              </>
            )}
          </div>
          <p className="text-xs text-ink/50">Inclusive of all taxes</p>

          {/* Size picker */}
          <div className="mt-7">
            <div className="flex items-center justify-between">
              <h3 className="label mb-0">Select size (UK)</h3>
              {selected && (
                <span className={`text-xs font-semibold ${selected.stock <= 3 ? 'text-flame' : 'text-green-700'}`}>
                  {selected.stock <= 3 ? `Only ${selected.stock} left` : 'In stock'}
                </span>
              )}
            </div>
            <div id="sizes" className="mt-3 grid grid-cols-6 gap-2">
              {product.sizes.map((s) => {
                const out = s.stock === 0;
                return (
                  <button
                    key={s.size}
                    disabled={out}
                    onClick={() => { setSize(s.size); setAddError(''); }}
                    title={out ? 'Out of stock' : `${s.stock} in stock`}
                    className={`relative rounded-xl border py-3.5 text-sm font-semibold transition ${
                      out ? 'cursor-not-allowed border-line bg-mist text-ink/30 line-through'
                        : size === s.size ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                    }`}
                  >
                    {s.size}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-ink/50">Crossed-out sizes are out of stock and can't be added to your bag.</p>
          </div>

          <div className="mt-6 space-y-3">
            <ErrorBox>{addError}</ErrorBox>
            <button onClick={addToCart} disabled={adding || soldOut} className="btn-primary w-full py-4 text-lg">
              {buyLabel}
            </button>
          </div>

          <SizeHelper product={product} onPick={setSize} />

          <div className="mt-8 border-t border-ink/10 pt-6">
            <h3 className="text-lg font-bold">Product details</h3>
            <p className="mt-2 leading-relaxed text-ink/75">{product.description}</p>
            {product.features?.length > 0 && (
              <ul className="mt-4 space-y-2">
                {product.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm"><span className="mt-0.5 text-volt [-webkit-text-stroke:0.5px_#111110]">●</span>{f}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Sticky buy bar on phones so the button is always in reach */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{product.name}</p>
          <p className="text-sm">{inr(product.price)}{size ? ` · UK ${size}` : ' · pick a size'}</p>
        </div>
        <button onClick={addToCart} disabled={adding || soldOut} className="btn-primary px-6 py-3">{soldOut ? "Sold out" : "Add to bag"}</button>
      </div>

      <Reviews product={product} onChanged={load} />

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold sm:text-3xl">You may also like</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

/* ----------------------------- AI size helper ----------------------------- */

function SizeHelper({ product, onPick }) {
  const [form, setForm] = useState({ otherBrand: '', otherSize: '', system: 'UK' });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const ask = async (e) => {
    e.preventDefault();
    setErr('');
    setRes(null);
    setBusy(true);
    try {
      setRes(await api(`/products/${product._id}/size-help`, { method: 'POST', body: form }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card mt-6 p-5">
      <div className="flex items-center gap-2">
        <span className="chip bg-volt">AI</span>
        <h3 className="font-semibold">Find your size</h3>
      </div>
      <p className="mt-1 text-sm text-ink/60">Tell us your usual size in another brand.</p>
      <form onSubmit={ask} className="mt-4 grid grid-cols-[1fr_90px_80px_auto] gap-2">
        <input className="input" placeholder="Brand, e.g. Puma" value={form.otherBrand} onChange={(e) => setForm({ ...form, otherBrand: e.target.value })} required />
        <input className="input" type="number" step="0.5" placeholder="Size" value={form.otherSize} onChange={(e) => setForm({ ...form, otherSize: e.target.value })} required />
        <select className="input px-2" value={form.system} onChange={(e) => setForm({ ...form, system: e.target.value })}>
          <option>UK</option><option>US</option><option>EU</option>
        </select>
        <button className="btn-primary px-4" disabled={busy}>{busy ? '…' : 'Ask'}</button>
      </form>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      {res && (
        <div className="mt-4 rounded-xl bg-volt/30 p-4">
          <p className="font-bold">We recommend UK {res.size} {!res.inStock && <span className="text-sm font-normal text-flame">(currently out of stock)</span>}</p>
          <p className="mt-1 text-sm text-ink/75">{res.reason}</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[11px] text-ink/50">{res.source === 'ai' ? 'AI recommendation' : 'Based on brand fit data'}</span>
            {res.inStock && <button onClick={() => onPick(res.size)} className="text-sm font-semibold underline">Select UK {res.size}</button>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Reviews ----------------------------- */

function Reviews({ product, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [can, setCan] = useState({ canReview: false, myReview: null });
  const [form, setForm] = useState({ rating: 0, comment: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api(`/products/${product._id}/reviews`).then((d) => setReviews(d.reviews)).catch(() => {});
    if (user) {
      api(`/products/${product._id}/reviews/can-review`)
        .then((d) => {
          setCan(d);
          if (d.myReview) setForm({ rating: d.myReview.rating, comment: d.myReview.comment });
        })
        .catch(() => {});
    }
  }, [product._id, user]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!form.rating) return setErr('Please choose a star rating.');
    setBusy(true);
    try {
      await api(`/products/${product._id}/reviews`, { method: 'POST', body: form });
      toast(can.myReview ? 'Review updated' : 'Thanks for your review!');
      load();
      onChanged();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const s = product.aiSummary;

  return (
    <section id="reviews" className="mt-16 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <h2 className="text-2xl font-bold sm:text-3xl">Reviews</h2>
        <div className="mt-3 flex items-center gap-3">
          <span className="font-display text-5xl font-bold">{product.numReviews ? product.rating.toFixed(1) : '–'}</span>
          <div>
            <Stars value={product.rating} size="text-lg" />
            <p className="text-sm text-ink/60">{product.numReviews} {product.numReviews === 1 ? 'review' : 'reviews'}</p>
          </div>
        </div>

        {s?.text && product.numReviews >= 3 && (
          <div className="mt-6 rounded-2xl bg-ink p-6 text-white">
            <h3 className="font-semibold">Customers say</h3>
            <p className="mt-2 text-sm leading-relaxed text-paper/80">{s.text}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.tags.map((t) => <span key={t} className="chip bg-white/10 text-white">{t}</span>)}
            </div>
            <p className="mt-3 text-[11px] text-paper/50">✦ AI-generated from customer reviews</p>
          </div>
        )}

        <div className="mt-6">
          {!user ? (
            <p className="text-sm text-ink/60"><Link to="/login" className="font-semibold underline">Log in</Link> to review this shoe.</p>
          ) : !can.canReview ? (
            <p className="rounded-xl bg-mist p-4 text-sm text-ink/70">Only customers who bought this shoe can write a review.</p>
          ) : (
            <form onSubmit={submit} className="card space-y-3 p-5">
              <h3 className="font-bold">{can.myReview ? 'Update your review' : 'Write a review'}</h3>
              <div className="flex gap-1 text-3xl">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setForm({ ...form, rating: n })} className={n <= form.rating ? 'text-ink' : 'text-ink/20'} aria-label={`${n} stars`}>★</button>
                ))}
              </div>
              <textarea className="input min-h-[100px]" placeholder="How's the fit, comfort and quality?" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
              {err && <p className="text-sm text-red-600">{err}</p>}
              <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Submit review'}</button>
            </form>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {reviews.length === 0 && <p className="text-ink/50">No reviews yet. Be the first!</p>}
        {reviews.map((r) => (
          <div key={r._id} className="card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-mist text-sm font-bold">{r.name.charAt(0)}</span>
                <div>
                  <p className="text-sm font-bold">{r.name} <span className="ml-1 chip bg-green-100 text-green-800">Verified buyer</span></p>
                  <p className="text-xs text-ink/50">{date(r.createdAt)}</p>
                </div>
              </div>
              <Stars value={r.rating} />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink/80">{r.comment}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
