import { useEffect } from 'react';
import { Link, useNavigate } from '../lib/router';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import { useToast } from '../context/ToastContext';
import { ShoeImage } from './ui';
import { CloseIcon, TruckIcon } from './Icons';
import { inr } from '../lib/format';

// Slides in from the right after "Add to bag", so shoppers can keep browsing or check out fast
export default function CartDrawer() {
  const { drawerOpen, closeDrawer } = useUI();
  const { cart, remove } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;
  const go = (to) => { closeDrawer(); navigate(to); };
  const spent = cart.subtotal - cart.discount;
  const toFree = cart.freeShippingAbove ? cart.freeShippingAbove - spent : 0;
  const pct = cart.freeShippingAbove ? Math.min(100, (spent / cart.freeShippingAbove) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Your bag">
      <button className="fade-in absolute inset-0 bg-black/40" onClick={closeDrawer} aria-label="Close bag" />
      <aside className="slide-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="text-lg font-bold">Your bag <span className="font-normal text-muted">({cart.count})</span></h2>
          <button onClick={closeDrawer} className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist" aria-label="Close"><CloseIcon /></button>
        </div>

        {cart.items.length > 0 && (
          <div className="border-b border-line px-6 py-4 text-sm">
            <p className="flex items-center gap-2">
              <TruckIcon size={18} />
              {toFree > 0 ? <>You're <b>{inr(toFree)}</b> away from free delivery</> : <>You've unlocked <b>free delivery</b></>}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist">
              <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 divide-y divide-line overflow-y-auto px-6">
          {cart.items.length === 0 && (
            <div className="py-20 text-center">
              <p className="font-semibold">Your bag is empty</p>
              <p className="mt-1 text-sm text-muted">Shoes you add will appear here.</p>
              <button onClick={() => go('/shop')} className="btn-primary mt-6">Shop now</button>
            </div>
          )}
          {cart.items.map((i) => (
            <div key={i._id} className="fade-in flex gap-4 py-5">
              <ShoeImage src={i.product.image} alt={i.product.name} product={i.product} className="h-24 w-24 shrink-0 rounded-xl bg-mist object-cover" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-2">
                  <Link to={`/product/${i.product._id}`} onClick={closeDrawer} className="truncate font-semibold hover:underline">{i.product.name}</Link>
                  <span className="shrink-0 font-semibold">{inr(i.lineTotal)}</span>
                </div>
                <p className="text-sm text-muted">{i.product.brand}</p>
                <p className="text-sm text-muted">Size UK {i.size} · Qty {i.qty}</p>
                {i.problem && <p className="text-xs font-semibold text-flame">{i.problem}</p>}
                <button className="mt-auto self-start text-xs font-medium text-muted underline hover:text-ink" onClick={() => remove(i._id).catch((e) => toast(e.message, 'error'))}>Remove</button>
              </div>
            </div>
          ))}
        </div>

        {cart.items.length > 0 && (
          <div className="space-y-3 border-t border-line px-6 py-5">
            <div className="flex justify-between font-semibold"><span>Subtotal</span><span>{inr(cart.subtotal)}</span></div>
            <p className="text-xs text-muted">Shipping and coupons are calculated at checkout.</p>
            <button onClick={() => go('/checkout')} className="btn-primary w-full py-3.5" disabled={cart.items.some((i) => i.problem)}>Checkout</button>
            <button onClick={() => go('/cart')} className="btn-ghost w-full py-3.5">View bag</button>
          </div>
        )}
      </aside>
    </div>
  );
}
