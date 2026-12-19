import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { inr, date } from '../../lib/format';
import { Spinner, ErrorBox } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const BLANK = { code: '', description: '', type: 'percent', value: '', minOrder: '', maxDiscount: '', expiresAt: '' };

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');
  const toast = useToast();

  const load = () => api('/admin/coupons').then((d) => setCoupons(d.coupons)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api('/admin/coupons', {
        method: 'POST',
        body: { ...form, value: Number(form.value), minOrder: Number(form.minOrder) || 0, maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null, expiresAt: form.expiresAt || null },
      });
      toast(`Coupon ${form.code.toUpperCase()} created`);
      setForm(BLANK);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggle = async (c) => {
    await api(`/admin/coupons/${c._id}`, { method: 'PATCH', body: { active: !c.active } });
    load();
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="card grid gap-3 p-6 sm:grid-cols-4">
        <h3 className="font-bold sm:col-span-4">New coupon</h3>
        <input className="input uppercase" placeholder="CODE" required value={form.code} onChange={set('code')} />
        <select className="input" value={form.type} onChange={set('type')}><option value="percent">% off</option><option value="flat">₹ off</option></select>
        <input className="input" type="number" min="1" placeholder={form.type === 'percent' ? 'Percent' : 'Amount ₹'} required value={form.value} onChange={set('value')} />
        <input className="input" type="number" min="0" placeholder="Min order ₹" value={form.minOrder} onChange={set('minOrder')} />
        <input className="input sm:col-span-2" placeholder="Description shown to shoppers" value={form.description} onChange={set('description')} />
        <input className="input" type="number" min="0" placeholder="Max discount ₹ (opt.)" value={form.maxDiscount} onChange={set('maxDiscount')} />
        <input className="input" type="date" title="Expiry date (optional)" value={form.expiresAt} onChange={set('expiresAt')} />
        <div className="sm:col-span-4"><ErrorBox>{error}</ErrorBox></div>
        <button className="btn-primary sm:col-span-1">Create coupon</button>
      </form>

      {!coupons ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/50">
              <tr><th className="p-3">Code</th><th className="p-3">Offer</th><th className="p-3">Min order</th><th className="p-3">Expires</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {coupons.map((c) => {
                const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <tr key={c._id}>
                    <td className="p-3 font-bold">{c.code}</td>
                    <td className="p-3">{c.type === 'percent' ? `${c.value}% off` : `${inr(c.value)} off`}{c.maxDiscount ? ` (max ${inr(c.maxDiscount)})` : ''}</td>
                    <td className="p-3">{c.minOrder ? `above ${inr(c.minOrder)}` : '–'}</td>
                    <td className={`p-3 ${expired ? 'text-red-600' : ''}`}>{c.expiresAt ? `${date(c.expiresAt)}${expired ? ' (expired)' : ''}` : 'Never'}</td>
                    <td className="p-3">
                      <button onClick={() => toggle(c)} className={`chip ${c.active ? 'bg-green-100 text-green-800' : 'bg-mist text-ink/60'}`}>{c.active ? 'Active' : 'Disabled'}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
