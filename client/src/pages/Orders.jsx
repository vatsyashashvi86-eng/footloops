import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import { api } from '../lib/api';
import { inr, date, shortId } from '../lib/format';
import { ShoeImage, Spinner, Empty, ErrorBox, StatusChip } from '../components/ui';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders/mine').then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="container-x py-10"><ErrorBox>{error}</ErrorBox></div>;
  if (!orders) return <Spinner />;
  if (!orders.length) return <div className="container-x py-20"><Empty title="No orders yet" text="When you place an order, it will appear here." action="Start shopping" /></div>;

  return (
    <div className="container-x py-10">
      <h1 className="mb-8 text-3xl font-bold sm:text-4xl">My orders</h1>
      <div className="space-y-4">
        {orders.map((o) => (
          <Link key={o._id} to={`/orders/${o._id}`} className="card block p-5 transition hover:border-ink">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">Order {shortId(o._id)}</p>
                <p className="text-sm text-ink/60">{date(o.createdAt)} · {o.items.reduce((s, i) => s + i.qty, 0)} items</p>
              </div>
              <div className="flex items-center gap-4">
                <StatusChip status={o.status} />
                <span className="text-lg font-bold">{inr(o.total)}</span>
              </div>
            </div>
            <div className="mt-4 flex gap-2 overflow-x-auto">
              {o.items.map((i, idx) => (
                <div key={idx} className="flex shrink-0 items-center gap-2 rounded-xl bg-mist/60 p-2 pr-4">
                  <ShoeImage src={i.image} alt={i.name} product={i} className="h-12 w-12 rounded-lg object-cover" />
                  <div className="text-xs">
                    <p className="font-semibold">{i.name}</p>
                    <p className="text-ink/60">UK {i.size} × {i.qty}</p>
                  </div>
                </div>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
