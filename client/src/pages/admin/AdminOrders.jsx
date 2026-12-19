import { useEffect, useState } from 'react';
import { Link } from '../../lib/router';
import { api, qs } from '../../lib/api';
import { inr, dateTime, shortId } from '../../lib/format';
import { Spinner, ErrorBox, StatusChip } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const STATUSES = ['Placed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    setOrders(null);
    api(`/orders${qs({ status: filter })}`).then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  }, [filter]);

  const changeStatus = async (o, status) => {
    if (status === 'Cancelled' && !window.confirm('Cancel this order? Its stock will be put back.')) return;
    try {
      const { order } = await api(`/orders/${o._id}/status`, { method: 'PATCH', body: { status } });
      setOrders((list) => list.map((x) => (x._id === o._id ? { ...x, status: order.status } : x)));
      toast(`Order ${shortId(o._id)} marked ${status}`);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['', ...STATUSES].map((s) => (
          <button key={s || 'all'} onClick={() => setFilter(s)} className={`chip border px-3 py-1.5 ${filter === s ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-white'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>
      <ErrorBox>{error}</ErrorBox>
      {!orders ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <p className="text-ink/60">No orders here yet.</p>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/50">
              <tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3">Update</th></tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="p-3">
                    <Link to={`/orders/${o._id}`} className="font-semibold underline">{shortId(o._id)}</Link>
                    <p className="text-xs text-ink/50">{dateTime(o.createdAt)}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold">{o.user?.name || 'Deleted user'}</p>
                    <p className="text-xs text-ink/50">{o.user?.email}</p>
                  </td>
                  <td className="p-3 text-xs">
                    {o.items.map((i, idx) => <p key={idx}>{i.name} · UK {i.size} × {i.qty}</p>)}
                  </td>
                  <td className="p-3 font-semibold">{inr(o.total)}{o.coupon && <p className="text-xs font-normal text-green-700">{o.coupon}</p>}</td>
                  <td className="p-3"><StatusChip status={o.status} /></td>
                  <td className="p-3">
                    <select className="input py-1.5" value={o.status} disabled={o.status === 'Cancelled'} onChange={(e) => changeStatus(o, e.target.value)}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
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
