import { useState } from 'react';
import { Navigate, useNavigate } from '../lib/router';
import { api } from '../lib/api';
import { inr } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { ShoeImage, ErrorBox, Spinner } from '../components/ui';
import { OrderSummary } from './Cart';

// Turns browser coordinates into a city + pincode using free reverse-geocoding services
async function reverseGeocode(lat, lon) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
    const d = await r.json();
    if (d.city || d.locality || d.postcode) {
      return { city: d.city || d.locality || '', state: d.principalSubdivision || '', pincode: (d.postcode || '').replace(/\s/g, '') };
    }
  } catch { /* try the next service */ }
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
  const d = await r.json();
  const a = d.address || {};
  return { city: a.city || a.town || a.village || a.county || '', state: a.state || '', pincode: (a.postcode || '').replace(/\s/g, '') };
}

const formatCard = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
const formatExpiry = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export default function Checkout() {
  const { user } = useAuth();
  const { cart, loading, refresh } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState({ fullName: user?.name || '', phone: '', line1: '', city: '', state: '', pincode: '' });
  const [card, setCard] = useState({ nameOnCard: '', cardNumber: '', expiry: '', cvv: '' });
  const [locating, setLocating] = useState(false);
  const [locMsg, setLocMsg] = useState('');
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  if (loading && !cart.items.length) return <Spinner />;
  if (!cart.items.length && !paying) return <Navigate to="/cart" replace />;

  const locateMe = () => {
    setLocMsg('');
    if (!navigator.geolocation) return setLocMsg('Your browser does not support location.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const place = await reverseGeocode(coords.latitude, coords.longitude);
          setAddress((a) => ({ ...a, city: place.city || a.city, state: place.state || a.state, pincode: place.pincode || a.pincode }));
          setLocMsg(place.pincode ? `Filled in ${place.city}, ${place.pincode}` : `Filled in ${place.city}. Please add your pincode.`);
        } catch {
          setLocMsg('Could not look up your address. Please type it in.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setLocMsg(err.code === 1 ? 'Location permission was denied. Please type your address.' : 'Could not get your location.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const pay = async (e) => {
    e.preventDefault();
    setError('');
    setPaying(true);
    try {
      const { order } = await api('/orders', { method: 'POST', body: { address, payment: { ...card, cardNumber: card.cardNumber.replace(/\s/g, '') } } });
      await refresh();
      toast('Payment successful, order placed!');
      navigate(`/orders/${order._id}?new=1`, { replace: true });
    } catch (err) {
      setError(err.message);
      setPaying(false);
      refresh();
    }
  };

  const a = (key, label, props = {}) => (
    <div className={props.wide ? 'sm:col-span-2' : ''}>
      <label className="label" htmlFor={key}>{label}</label>
      <input id={key} className="input" required value={address[key]} onChange={(e) => setAddress({ ...address, [key]: e.target.value })} {...props.input} />
    </div>
  );

  return (
    <div className="container-x py-10">
      <h1 className="mb-8 text-3xl font-bold sm:text-4xl">Checkout</h1>
      <form onSubmit={pay} className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">1. Delivery address</h2>
              <button type="button" onClick={locateMe} disabled={locating} className="btn-ghost px-4 py-2">
                {locating ? 'Locating…' : 'Use my location'}
              </button>
            </div>
            {locMsg && <p className="mt-2 text-sm text-ink/70">{locMsg}</p>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {a('fullName', 'Full name', { input: { autoComplete: 'name' } })}
              {a('phone', 'Phone (10 digits)', { input: { inputMode: 'numeric', autoComplete: 'tel', maxLength: 13 } })}
              {a('line1', 'House no., street, area', { wide: true, input: { autoComplete: 'street-address' } })}
              {a('city', 'City', { input: { autoComplete: 'address-level2' } })}
              {a('state', 'State', { input: { autoComplete: 'address-level1' } })}
              {a('pincode', 'Pincode', { input: { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' } })}
            </div>
          </section>

          <section className="card p-6">
            <h2 className="text-xl font-bold">2. Payment</h2>
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Demo payment, no real money.</strong> Use any 16-digit number like <code className="font-semibold">4242 4242 4242 4242</code>, a future expiry and any 3-digit CVV. Card <code>4000 0000 0000 0002</code> always declines.
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="noc">Name on card</label>
                <input id="noc" className="input" required value={card.nameOnCard} onChange={(e) => setCard({ ...card, nameOnCard: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="cn">Card number</label>
                <input id="cn" className="input font-mono tracking-wider" required inputMode="numeric" placeholder="4242 4242 4242 4242" value={card.cardNumber} onChange={(e) => setCard({ ...card, cardNumber: formatCard(e.target.value) })} autoComplete="off" />
              </div>
              <div>
                <label className="label" htmlFor="exp">Expiry (MM/YY)</label>
                <input id="exp" className="input font-mono" required placeholder="12/28" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} autoComplete="off" />
              </div>
              <div>
                <label className="label" htmlFor="cvv">CVV</label>
                <input id="cvv" className="input font-mono" required type="password" inputMode="numeric" maxLength={3} placeholder="123" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) })} autoComplete="off" />
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <div className="card space-y-3 p-5">
            {cart.items.map((i) => (
              <div key={i._id} className="flex items-center gap-3">
                <ShoeImage src={i.product.image} alt={i.product.name} product={i.product} className="h-14 w-14 rounded-lg object-cover" />
                <div className="flex-1 text-sm">
                  <p className="font-semibold">{i.product.name}</p>
                  <p className="text-ink/60">UK {i.size} × {i.qty}</p>
                </div>
                <span className="text-sm font-semibold">{inr(i.lineTotal)}</span>
              </div>
            ))}
          </div>
          <OrderSummary cart={cart}>
            <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
            <button className="btn-volt mt-4 w-full py-4 text-base" disabled={paying}>
              {paying ? 'Processing payment…' : `Pay ${inr(cart.total)}`}
            </button>
            <p className="mt-2 text-center text-xs text-ink/50">Secure demo checkout. Card numbers are never stored.</p>
          </OrderSummary>
        </div>
      </form>
    </div>
  );
}
