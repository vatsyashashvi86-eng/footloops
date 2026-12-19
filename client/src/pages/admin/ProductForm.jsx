import { useEffect, useState } from 'react';
import { useNavigate, useParams } from '../../lib/router';
import { api } from '../../lib/api';
import { SIZES, CATEGORIES, titleCase } from '../../lib/format';
import { ShoeImage, Spinner, ErrorBox } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

const BLANK = {
  name: '',
  brand: '',
  category: 'running',
  price: '',
  mrp: '',
  color: '',
  image: '',
  description: '',
  features: '',
  sizes: SIZES.map((size) => ({ size, stock: 5 })),
};

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(BLANK);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editing) return setForm(BLANK);
    api(`/products/${id}?admin=1`)
      .then(({ product: p }) =>
        setForm({ ...BLANK, ...p, mrp: p.mrp || '', features: (p.features || []).join('\n'), sizes: p.sizes })
      )
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setStock = (size, stock) =>
    setForm({ ...form, sizes: form.sizes.map((s) => (s.size === size ? { ...s, stock: Math.max(0, Number(stock) || 0) } : s)) });

  const generate = async () => {
    setError('');
    setAiNote('');
    if (!form.name || !form.brand) return setError('Enter the name and brand first, then let AI write the description.');
    setAiBusy(true);
    try {
      const r = await api('/admin/ai/description', { method: 'POST', body: { name: form.name, brand: form.brand, category: form.category } });
      setForm((f) => ({ ...f, description: r.description, features: r.features.join('\n') }));
      setAiNote(r.source === 'ai' ? 'Written by AI. Edit anything before saving.' : 'Drafted from a template (no AI key on server). Edit before saving.');
    } catch (e) {
      setError(e.message);
    } finally {
      setAiBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const body = {
      ...form,
      price: Number(form.price),
      mrp: form.mrp ? Number(form.mrp) : null,
      features: form.features.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    try {
      const { product } = await api(editing ? `/products/${id}` : '/products', { method: editing ? 'PUT' : 'POST', body });
      toast(editing ? 'Shoe updated' : 'Shoe added to the store');
      navigate(editing ? '/admin/products' : `/product/${product._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  const words = form.description.trim() ? form.description.trim().split(/\s+/).length : 0;

  return (
    <form onSubmit={save} className="space-y-6">
      <h2 className="text-2xl font-bold">{editing ? `Edit: ${form.name}` : 'Add a new shoe'}</h2>
      <ErrorBox>{error}</ErrorBox>

      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        <div><label className="label">Name</label><input className="input" required value={form.name} onChange={set('name')} placeholder="Air Zoom Pegasus 41" /></div>
        <div><label className="label">Brand</label><input className="input" required value={form.brand} onChange={set('brand')} placeholder="Nike" list="brands" />
          <datalist id="brands">{['Nike', 'Adidas', 'Puma', 'New Balance', 'ASICS'].map((b) => <option key={b} value={b} />)}</datalist>
        </div>
        <div><label className="label">Category</label>
          <select className="input" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
          </select>
        </div>
        <div><label className="label">Colour</label><input className="input" value={form.color} onChange={set('color')} placeholder="Black / White" /></div>
        <div><label className="label">Price (₹)</label><input className="input" type="number" min="0" required value={form.price} onChange={set('price')} /></div>
        <div><label className="label">MRP (₹, optional, for showing a discount)</label><input className="input" type="number" min="0" value={form.mrp} onChange={set('mrp')} /></div>
        <div className="sm:col-span-2">
          <label className="label">Image URL</label>
          <div className="flex gap-3">
            <input className="input" required value={form.image} onChange={set('image')} placeholder="https://…" />
            <ShoeImage src={form.image} alt={form.name} product={form} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
          </div>
        </div>
      </div>

      <div className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold">Description</h3>
          <button type="button" onClick={generate} disabled={aiBusy} className="btn-volt px-4 py-2">
            {aiBusy ? 'Writing…' : 'Write with AI'}
          </button>
        </div>
        {aiNote && <p className="rounded-lg bg-volt/30 px-3 py-2 text-xs">{aiNote}</p>}
        <div>
          <textarea className="input min-h-[130px]" required value={form.description} onChange={set('description')} placeholder="60 to 80 words about the shoe…" />
          <p className="mt-1 text-xs text-ink/50">{words} words</p>
        </div>
        <div>
          <label className="label">Feature points (one per line)</label>
          <textarea className="input min-h-[90px]" value={form.features} onChange={set('features')} placeholder={'Responsive foam\nBreathable mesh\nRubber outsole'} />
        </div>
      </div>

      <div className="card p-6">
        <h3 className="font-bold">Stock per size</h3>
        <p className="text-sm text-ink/60">A size with 0 stock shows as out of stock and can't be added to carts.</p>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {form.sizes.map((s) => (
            <div key={s.size}>
              <label className="label text-center">UK {s.size}</label>
              <input className={`input text-center font-semibold ${Number(s.stock) === 0 ? 'border-red-300 bg-red-50' : ''}`} type="number" min="0" value={s.stock} onChange={(e) => setStock(s.size, e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button className="btn-primary px-8 py-3" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add shoe'}</button>
        <button type="button" className="btn-ghost" onClick={() => navigate('/admin/products')}>Cancel</button>
      </div>
    </form>
  );
}
