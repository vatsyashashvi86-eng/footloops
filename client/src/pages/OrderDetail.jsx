import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from '../lib/router';
import { api } from '../lib/api';
import { inr, dateTime, shortId } from '../lib/format';
import { ShoeImage, Spinner, Empty, StatusChip } from '../components/ui';

const STEPS = ['Placed', 'Shipped', 'Delivered'];

export default function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message));
  }, [id]);

  // Another user's order (or a made-up id) comes back as "not found" from the server
  if (error) return <div className="container-x py-20"><Empty title="Order not found" text="This order doesn't exist or doesn't belong to your account." action="View my orders" to="/orders" /></div>;
  if (!order) return <Spinner />;

  const stepIndex = STEPS.indexOf(order.status);
  const a = order.shippingAddress;

  return (
    <div className="container-x py-10">
      {params.get('new') && (
        <div className="fade-in mb-8 rounded-2xl border border-green-200 bg-green-50 p-6 sm:p-8">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-green-600 text-lg font-bold text-white">✓</span>
          <h1 className="mt-3 text-3xl font-bold">Thank you! Your order is placed.</h1>
          <p className="mt-1 text-ink/70">Payment of {inr(order.total)} received (fake card ending {order.payment.last4}). Transaction ID {order.payment.transactionId}.</p>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/orders" className="text-sm text-ink/50 hover:text-ink">← My orders</Link>
          <h2 className="text-3xl font-bold">Order {shortId(order._id)}</h2>
          <p className="text-sm text-ink/60">Placed {dateTime(order.createdAt)}</p>
        </div>
        <StatusChip status={order.status} />
      </div>

      {order.status !== 'Cancelled' && (
        <div className="card mb-6 p-6">
          <div className="flex items-center">
            {STEPS.map((s, i) => (
              <div key={s} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center">
                  <span className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${i <= stepIndex ? 'bg-ink text-white' : 'bg-mist text-ink/40'}`}>{i < stepIndex ? '✓' : i + 1}</span>
                  <span className={`mt-2 text-xs font-semibold ${i <= stepIndex ? '' : 'text-ink/40'}`}>{s}</span>
                </div>
                {i < STEPS.length - 1 && <div className={`mx-2 mb-6 h-1 flex-1 rounded ${i < stepIndex ? 'bg-ink' : 'bg-mist'}`} />}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="card divide-y divide-ink/10">
          {order.items.map((i, idx) => (
            <div key={idx} className="flex items-center gap-4 p-4">
              <ShoeImage src={i.image} alt={i.name} product={i} className="h-20 w-20 rounded-xl object-cover" />
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">{i.brand}</p>
                <Link to={`/product/${i.product}`} className="font-bold hover:underline">{i.name}</Link>
                <p className="text-sm text-ink/60">UK {i.size} · Qty {i.qty} · {inr(i.price)} each</p>
              </div>
              <p className="font-bold">{inr(i.price * i.qty)}</p>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="card p-5 text-sm">
            <h3 className="mb-3 font-bold">Payment</h3>
            <div className="space-y-1.5">
              <div className="flex justify-between"><span className="text-ink/60">Subtotal</span><span>{inr(order.subtotal)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-green-700"><span>Coupon {order.coupon}</span><span>−{inr(order.discount)}</span></div>}
              <div className="flex justify-between"><span className="text-ink/60">Shipping</span><span>{order.shipping ? inr(order.shipping) : 'Free'}</span></div>
              <div className="flex justify-between border-t border-ink/10 pt-2 text-base font-bold"><span>Total paid</span><span>{inr(order.total)}</span></div>
              <p className="pt-2 text-xs text-ink/50">{order.payment.method} •••• {order.payment.last4}</p>
            </div>
          </div>
          <div className="card p-5 text-sm">
            <h3 className="mb-2 font-bold">Delivering to</h3>
            <p className="font-semibold">{a.fullName}</p>
            <p className="text-ink/70">{a.line1}, {a.city}, {a.state} {a.pincode}</p>
            <p className="text-ink/70">Phone: {a.phone}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
