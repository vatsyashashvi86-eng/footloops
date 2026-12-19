import { useEffect, useState } from 'react';
import { Link, useNavigate } from '../lib/router';
import { api } from '../lib/api';
import { inr } from '../lib/format';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { ShoeImage, Spinner, Empty } from '../components/ui';

export function OrderSummary({ cart, children }) {
  return (
    <div className="card p-6">
      <h3 className="text-lg font-bold">Order summary</h3>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between"><dt className="text-ink/60">Subtotal ({cart.count} {cart.count === 1 ? 'item' : 'items'})</dt><dd>{inr(cart.subtotal)}</dd></div>
        {cart.discount > 0 && (
          <div className="flex justify-between text-green-700"><dt>Coupon {cart.coupon?.code}</dt><dd>−{inr(cart.discount)}</dd></div>
        )}
        <div className="flex justify-between"><dt className="text-ink/60">Shipping</dt><dd>{cart.shipping ? inr(cart.shipping) : 'Free'}</dd></div>
        <div className="flex justify-between border-t border-ink/10 pt-3 text-base font-bold"><dt>Total</dt><dd>{inr(cart.total)}</dd></div>
      </dl>
      {cart.shipping > 0 && cart.freeShippingAbove && (
        <p className="mt-3 rounded-lg bg-volt/30 px-3 py-2 text-xs">Add {inr(cart.freeShippingAbove - (cart.subtotal - cart.discount))} more for free shipping.</p>
      )}
      {children}
    </div>
  );
}

export default function Cart() {
  const { cart, loading, update, remove, applyCoupon, removeCoupon } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [couponMsg, setCouponMsg] = useState(null);
  const [offers, setOffers] = useState([]);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    api('/coupons').then((d) => setOffers(d.coupons)).catch(() => {});
  }, []);

  const run = async (id, fn) => {
    setBusyId(id);
    try {
      await fn();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const apply = async (e, c = code) => {
    e?.preventDefault();
    setCouponMsg(null);
    try {
      await applyCoupon(c);
      setCouponMsg({ ok: true, text: `Coupon ${c.toUpperCase()} applied!` });
      setCode('');
    } catch (err) {
      setCouponMsg({ ok: false, text: err.message });
    }
  };

  if (loading && !cart.items.length) return <Spinner />;
  if (!cart.items.length) {
    return <div className="container-x py-20"><Empty title="Your bag is empty" text="Find a pair you love and it will show up here." action="Start shopping" /></div>;
  }

  const hasProblem = cart.items.some((i) => i.problem);

  return (
    <div className="container-x py-10">
      <h1 className="mb-8 text-3xl font-bold sm:text-4xl">Bag</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {cart.items.map((item) => (
            <div key={item._id} className={`card flex gap-4 p-4 ${busyId === item._id ? 'opacity-60' : ''}`}>
              <Link to={`/product/${item.product._id}`} className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-mist">
                <ShoeImage src={item.product.image} alt={item.product.name} product={item.product} className="h-full w-full object-cover" />
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">{item.product.brand}</p>
                    <Link to={`/product/${item.product._id}`} className="font-display text-lg font-bold hover:underline">{item.product.name}</Link>
                    <p className="text-sm text-ink/60">Size UK {item.size}</p>
                  </div>
                  <p className="font-bold">{inr(item.lineTotal)}</p>
                </div>
                {item.problem && <p className="mt-1 text-sm font-semibold text-red-600">{item.problem}</p>}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center rounded-full border border-ink/15 bg-white">
                    <button className="h-9 w-9 text-lg disabled:opacity-30" disabled={item.qty <= 1 || busyId} onClick={() => run(item._id, () => update(item._id, item.qty - 1))} aria-label="Decrease">−</button>
                    <span className="w-8 text-center text-sm font-semibold">{item.qty}</span>
                    <button className="h-9 w-9 text-lg disabled:opacity-30" disabled={item.qty >= item.stock || busyId} onClick={() => run(item._id, () => update(item._id, item.qty + 1))} aria-label="Increase">+</button>
                  </div>
                  <button className="text-sm font-semibold text-ink/50 hover:text-red-600" onClick={() => run(item._id, () => remove(item._id))}>Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <div className="card p-6">
            <h3 className="font-semibold">Promo code</h3>
            {cart.coupon ? (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-green-50 px-4 py-3">
                <div>
                  <p className="font-bold text-green-800">{cart.coupon.code}</p>
                  <p className="text-xs text-green-700">{cart.coupon.description}</p>
                </div>
                <button className="text-sm font-semibold underline" onClick={() => { removeCoupon(); setCouponMsg(null); }}>Remove</button>
              </div>
            ) : (
              <form onSubmit={apply} className="mt-3 flex gap-2">
                <input className="input uppercase" placeholder="e.g. FIRST10" value={code} onChange={(e) => setCode(e.target.value)} />
                <button className="btn-primary" disabled={!code.trim()}>Apply</button>
              </form>
            )}
            {cart.couponMessage && <p className="mt-2 text-sm text-red-600">{cart.couponMessage}</p>}
            {couponMsg && <p className={`mt-2 text-sm ${couponMsg.ok ? 'text-green-700' : 'text-red-600'}`}>{couponMsg.text}</p>}
            {!cart.coupon && offers.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Available offers</p>
                {offers.map((o) => (
                  <button key={o.code} onClick={(e) => apply(e, o.code)} className="flex w-full items-center justify-between rounded-xl border border-dashed border-line px-3 py-2 text-left text-sm hover:border-ink">
                    <span><span className="font-bold">{o.code}</span> <span className="text-ink/60">· {o.description}</span></span>
                    <span className="text-xs font-semibold">Apply</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <OrderSummary cart={cart}>
            <button className="btn-primary mt-5 w-full py-3.5 text-base" disabled={hasProblem} onClick={() => navigate('/checkout')}>
              Checkout
            </button>
            {hasProblem && <p className="mt-2 text-center text-xs text-red-600">Fix the items marked above to continue.</p>}
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
