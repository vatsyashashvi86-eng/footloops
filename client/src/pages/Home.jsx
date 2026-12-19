import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from '../lib/router';
import { api } from '../lib/api';
import ProductCard from '../components/ProductCard';
import { ErrorBox, CardSkeleton, ShoeImage, Stars } from '../components/ui';
import { colourway } from '../components/ShoeRender';
import { ArrowIcon, RulerIcon, SparkIcon, TruckIcon, ShieldIcon, ReturnIcon } from '../components/Icons';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { inr, SIZES, titleCase } from '../lib/format';

const HERO_COPY = {
  running: ['Run further.', 'Cushioning that gives back on every mile.'],
  casual: ['Everyday icon.', 'A timeless classic built for all-day wear.'],
  basketball: ['Own the court.', 'Grip, bounce and lockdown for every play.'],
};

const BRAND_STYLE = {
  Nike: { bg: '#111111', fg: '#ffffff', tag: 'Just in: Pegasus 41' },
  Adidas: { bg: '#eef1f6', fg: '#111111', tag: 'Icons like Samba & Stan Smith' },
  Puma: { bg: '#e8481c', fg: '#ffffff', tag: 'NITRO foam collection' },
  'New Balance': { bg: '#dfe3e8', fg: '#111111', tag: 'Made for miles' },
  ASICS: { bg: '#1f3a93', fg: '#ffffff', tag: 'GEL technology' },
};

const off = (p) => (p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0);
const PRICE_BANDS = [
  { label: 'Under ₹5,000', min: 0, max: 5000, q: 'maxPrice=5000' },
  { label: '₹5,000 – ₹10,000', min: 5000, max: 10000, q: 'minPrice=5000&maxPrice=10000' },
  { label: '₹10,000 – ₹15,000', min: 10000, max: 15000, q: 'minPrice=10000&maxPrice=15000' },
  { label: 'Above ₹15,000', min: 15000, max: Infinity, q: 'minPrice=15000' },
];

export default function Home() {
  const [all, setAll] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const location = useLocation();
  const toast = useToast();
  const { recent } = useUI();

  useEffect(() => {
    if (location.state?.denied) toast('That page is for admins only.', 'error');
  }, [location.state, toast]);

  // Load the whole catalogue once and build every section from it
  useEffect(() => {
    api('/products?limit=48&sort=newest')
      .then(async (d) => {
        setAll(d.items);
        const reviewed = [...d.items].filter((p) => p.numReviews > 0).sort((a, b) => b.rating - a.rating).slice(0, 3);
        const lists = await Promise.all(reviewed.map((p) => api(`/products/${p._id}/reviews`).then((r) => r.reviews.slice(0, 1).map((rv) => ({ ...rv, product: p })))));
        setReviews(lists.flat());
      })
      .catch((e) => setError(e.message));
  }, []);

  const s = useMemo(() => {
    if (!all) return null;
    const byRating = [...all].sort((a, b) => b.rating - a.rating || b.numReviews - a.numReviews);
    const featured = ['running', 'casual', 'basketball'].map((c) => byRating.find((p) => p.category === c)).filter(Boolean);
    const deals = [...all].filter((p) => off(p) > 0 && p.totalStock > 0).sort((a, b) => off(b) - off(a));
    const brands = [...new Set(all.map((p) => p.brand))].map((b) => {
      const items = all.filter((p) => p.brand === b);
      return { name: b, count: items.length, maxOff: Math.max(0, ...items.map(off)), hero: [...items].sort((a, b2) => b2.rating - a.rating || b2.price - a.price)[0] };
    }).sort((a, b) => b.count - a.count);
    const premium = [...all].filter((p) => p.price >= 12000).sort((a, b) => b.price - a.price);
    const bands = PRICE_BANDS.map((b) => ({ ...b, count: all.filter((p) => p.price >= b.min && p.price < b.max).length, pick: all.find((p) => p.price >= b.min && p.price < b.max) }));
    return { featured, deals, brands, premium, bands, newest: all.slice(0, 8), best: byRating.slice(0, 8) };
  }, [all]);

  const recentItems = useMemo(() => (all ? recent.map((id) => all.find((p) => p._id === id)).filter(Boolean) : []), [all, recent]);

  if (error) return <div className="container-x py-16"><ErrorBox>{error}</ErrorBox></div>;

  return (
    <>
      <Hero items={s?.featured || []} />
      <QuickLinks />
      {!s ? (
        <section className="container-x mt-16 grid grid-cols-2 gap-5 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}</section>
      ) : (
        <>
          <DealOfTheDay deals={s.deals} />
          <TrendingBrands brands={s.brands} />
          <Carousel title="Trending now" eyebrow="Just in" items={s.newest} link="/shop?sort=newest" />
          <Premium items={s.premium} />
          <section className="container-x mt-20 grid gap-5 lg:grid-cols-2">
            <Promo tone="dark" eyebrow="Limited time" title="Up to 25% off running" text="Save on top-rated trainers from Nike, Adidas, Puma and more." cta="Shop the sale" to="/shop?category=running&sort=price-asc" product={s.featured[0]} />
            <Promo tone="volt" eyebrow="Under ₹5,000" title="Great shoes, smart prices" text="Everyday trainers that look and feel premium for less." cta="Shop under ₹5,000" to="/shop?maxPrice=5000&sort=price-asc" product={s.bands[0].pick} />
          </section>
          <ShopByPrice bands={s.bands} />
          <Grid title="Best sellers" eyebrow="Customer favourites" items={s.best} link="/shop?sort=rating" />
          <SizeFinder />
          {reviews.length > 0 && <Reviews items={reviews} />}
          {recentItems.length > 0 && <Carousel title="Recently viewed" eyebrow="Pick up where you left off" items={recentItems} />}
        </>
      )}
    </>
  );
}

/* Round shortcut tiles under the hero, like big retail apps */
function QuickLinks() {
  const items = [
    ['New arrivals', '/shop?sort=newest', { category: 'running', color: 'Neon Dragonfly', name: 'q1' }],
    ['Running', '/shop?category=running', { category: 'running', color: 'University Red', name: 'q2' }],
    ['Casual', '/shop?category=casual', { category: 'casual', color: 'White / Black / Gum', name: 'q3' }],
    ['Basketball', '/shop?category=basketball', { category: 'basketball', color: 'Team Navy', name: 'q4' }],
    ['Top rated', '/shop?sort=rating', { category: 'running', color: 'Black / Electric Blue', name: 'q5' }],
    ['Under ₹5k', '/shop?maxPrice=5000', { category: 'running', color: 'Black / Silver', name: 'q6' }],
    ['On sale', '/shop?sort=price-asc', { category: 'casual', color: 'Peacoat Blue', name: 'q7' }],
  ];
  return (
    <section className="border-b border-line bg-white">
      <div className="container-x flex gap-6 overflow-x-auto py-6 [scrollbar-width:none] lg:justify-between">
        {items.map(([label, to, p]) => (
          <Link key={label} to={to} className="group flex w-20 shrink-0 flex-col items-center gap-2 text-center sm:w-24">
            <span className="block aspect-square w-full overflow-hidden rounded-full border border-line bg-mist transition group-hover:border-ink">
              <ShoeImage product={p} alt={label} className="h-full w-full scale-125 object-cover" />
            </span>
            <span className="text-xs font-semibold sm:text-sm">{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function useCountdown() {
  const end = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d; };
  const [left, setLeft] = useState(() => end() - new Date());
  useEffect(() => {
    const t = setInterval(() => setLeft(end() - new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const h = Math.floor(left / 3.6e6), m = Math.floor((left % 3.6e6) / 6e4), sec = Math.floor((left % 6e4) / 1000);
  return [h, m, sec].map((n) => String(n).padStart(2, '0'));
}

function DealOfTheDay({ deals }) {
  const [h, m, sec] = useCountdown();
  if (!deals.length) return null;
  const [top, ...rest] = deals;
  return (
    <section className="container-x mt-16">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-flame">Today only</p>
          <h2 className="mt-1 text-3xl font-bold sm:text-4xl">Deals of the day</h2>
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="text-muted">Ends in</span>
          {[h, m, sec].map((v, i) => (
            <span key={i} className="flex items-center gap-2">
              <span className="grid h-10 w-11 place-items-center rounded-lg bg-ink font-display text-lg tabular-nums text-white">{v}</span>
              {i < 2 && <span>:</span>}
            </span>
          ))}
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Link to={`/product/${top._id}`} className="group relative grid overflow-hidden rounded-3xl bg-white sm:grid-cols-2">
          <div className="relative bg-mist">
            <ShoeImage src={top.image} alt={top.name} product={top} className="h-full min-h-[260px] w-full object-cover transition duration-700 group-hover:scale-105" />
            <span className="sticker absolute left-4 top-4 bg-flame text-white">-{off(top)}%</span>
          </div>
          <div className="flex flex-col justify-center gap-2 border border-l-0 border-line p-7 max-sm:border-l max-sm:border-t-0 sm:rounded-r-3xl">
            <p className="text-sm font-semibold text-muted">{top.brand}</p>
            <h3 className="text-2xl font-bold">{top.name}</h3>
            {top.numReviews > 0 && <Stars value={top.rating} count={top.numReviews} />}
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold">{inr(top.price)}</span>
              <span className="text-muted line-through">{inr(top.mrp)}</span>
            </div>
            <p className="text-sm font-semibold text-green-700">You save {inr(top.mrp - top.price)}</p>
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-mist"><div className="h-full w-[68%] rounded-full bg-flame" /></div>
              <p className="mt-1.5 text-xs text-muted">{top.totalStock} pairs left at this price</p>
            </div>
            <span className="btn-primary mt-4 self-start">Grab the deal <ArrowIcon size={16} /></span>
          </div>
        </Link>
        <div className="grid gap-4">
          {rest.slice(0, 3).map((p) => (
            <Link key={p._id} to={`/product/${p._id}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-3 transition hover:border-ink">
              <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-mist">
                <ShoeImage src={p.image} alt={p.name} product={p} className="h-full w-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-muted">{p.brand}</p>
                <p className="truncate font-semibold">{p.name}</p>
                <p className="mt-1 text-sm"><b>{inr(p.price)}</b> <span className="text-muted line-through">{inr(p.mrp)}</span></p>
              </div>
              <span className="chip shrink-0 bg-flame/10 text-flame">-{off(p)}%</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function TrendingBrands({ brands }) {
  return (
    <section className="container-x mt-20">
      <SectionHead eyebrow="Shop your favourites" title="Trending brands" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {brands.map((b, i) => {
          const st = BRAND_STYLE[b.name] || { bg: '#f1f0ec', fg: '#111', tag: '' };
          return (
            <Link
              key={b.name}
              to={`/shop?brand=${encodeURIComponent(b.name)}`}
              className={`group relative flex flex-col overflow-hidden rounded-3xl p-5 transition hover:-translate-y-1 ${i === 0 ? 'col-span-2 lg:col-span-1' : ''}`}
              style={{ background: st.bg, color: st.fg }}
            >
              <p className="font-display text-2xl font-extrabold uppercase tracking-tight">{b.name}</p>
              <p className="mt-1 text-xs opacity-70">{st.tag}</p>
              <div className="my-3 aspect-[4/3]">
                {b.hero && <ShoeImage src={b.hero.image} alt={b.name} product={b.hero} bare className="h-full w-full scale-125 object-cover transition duration-700 group-hover:scale-[1.35]" />}
              </div>
              <div className="mt-auto flex items-center justify-between text-sm">
                <span className="font-semibold">{b.maxOff ? `Up to ${b.maxOff}% off` : `${b.count} styles`}</span>
                <ArrowIcon size={16} />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* Dark "premium" band for the most expensive pairs */
function Premium({ items }) {
  if (!items.length) return null;
  const [lead, ...rest] = items;
  return (
    <section className="mt-20 bg-ink py-16 text-white">
      <div className="container-x">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-volt">The premium edit</p>
            <h2 className="mt-1 text-3xl font-bold sm:text-4xl">Top-tier performance</h2>
            <p className="mt-2 max-w-lg text-white/60">Flagship cushioning, premium materials and the most advanced tech from each brand.</p>
          </div>
          <Link to="/shop?minPrice=12000&sort=price-desc" className="btn border border-white/25 text-white hover:bg-white/10">Shop premium <ArrowIcon size={16} /></Link>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.2fr_2fr]">
          <Link to={`/product/${lead._id}`} className="group relative overflow-hidden rounded-3xl bg-white/5 p-6">
            <span className="sticker bg-volt text-ink">Flagship</span>
            <ShoeImage src={lead.image} alt={lead.name} product={lead} bare className="mx-auto my-4 aspect-[4/3] w-full scale-110 object-cover transition duration-700 group-hover:scale-[1.18]" />
            <p className="text-sm text-white/60">{lead.brand}</p>
            <div className="flex items-end justify-between gap-3">
              <h3 className="text-2xl font-bold">{lead.name}</h3>
              <span className="text-xl font-semibold">{inr(lead.price)}</span>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
            {rest.slice(0, 6).map((p) => (
              <Link key={p._id} to={`/product/${p._id}`} className="group rounded-2xl bg-white/5 p-4 transition hover:bg-white/10">
                <ShoeImage src={p.image} alt={p.name} product={p} bare className="aspect-[4/3] w-full scale-110 object-cover transition duration-700 group-hover:scale-125" />
                <p className="mt-2 text-xs text-white/50">{p.brand}</p>
                <p className="truncate text-sm font-semibold">{p.name}</p>
                <p className="text-sm text-white/80">{inr(p.price)}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ShopByPrice({ bands }) {
  const tints = ['#eaf6ec', '#eef2ff', '#fff3e6', '#f6eefe'];
  return (
    <section className="container-x mt-20">
      <SectionHead eyebrow="Every budget" title="Shop by price" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {bands.map((b, i) => (
          <Link key={b.label} to={`/shop?${b.q}&sort=price-asc`} className="group relative overflow-hidden rounded-3xl p-5 transition hover:-translate-y-1" style={{ background: tints[i] }}>
            <p className="text-sm text-muted">Shoes</p>
            <p className="text-xl font-bold">{b.label}</p>
            <p className="mt-1 text-xs text-muted">{b.count} styles</p>
            <div className="mt-2 aspect-[4/3]">{b.pick && <ShoeImage src={b.pick.image} alt={b.label} product={b.pick} bare className="h-full w-full scale-110 object-cover transition duration-700 group-hover:scale-125" />}</div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function SizeFinder() {
  return (
    <section className="container-x mt-20">
      <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-volt p-8 sm:p-12 md:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-ink/10 px-3 py-1 text-xs font-semibold"><SparkIcon size={14} /> AI fit advisor</span>
          <h2 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">Your perfect size, every time.</h2>
          <p className="mt-3 max-w-md text-ink/70">Tell us your size in another brand. Our AI recommends your size for any shoe in seconds, with the reason why.</p>
        </div>
        <div className="rounded-2xl bg-white p-6">
          <p className="flex items-center gap-2 text-sm font-semibold"><RulerIcon size={18} /> Shop by your size</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {SIZES.map((x) => (
              <Link key={x} to={`/shop?size=${x}`} className="rounded-xl border border-line py-3 text-center text-sm font-semibold transition hover:border-ink hover:bg-ink hover:text-white">UK {x}</Link>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Only shows shoes in stock in your size.</p>
        </div>
      </div>
    </section>
  );
}

function Reviews({ items }) {
  return (
    <section className="container-x mt-20">
      <SectionHead eyebrow="Verified buyers" title="What customers are saying" />
      <div className="grid gap-5 md:grid-cols-3">
        {items.map((r) => (
          <Link key={r._id} to={`/product/${r.product._id}`} className="card flex flex-col p-6 transition hover:border-ink">
            <Stars value={r.rating} />
            <p className="mt-3 flex-1 text-[15px] leading-relaxed">“{r.comment}”</p>
            <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
              <ShoeImage src={r.product.image} alt={r.product.name} product={r.product} className="h-12 w-12 rounded-lg object-cover" />
              <div className="text-sm">
                <p className="font-semibold">{r.name}</p>
                <p className="text-muted">on {r.product.name}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Trust() {
  const items = [
    [ShieldIcon, '100% original', 'Every pair sourced from the brand'],
    [TruckIcon, 'Free delivery', 'On all orders over ₹2,999'],
    [ReturnIcon, 'Easy returns', 'Exchange sizes within 15 days'],
  ];
  return (
    <section className="container-x mt-20 grid gap-4 sm:grid-cols-3">
      {items.map(([Icon, t, d]) => (
        <div key={t} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-mist"><Icon /></span>
          <div><p className="font-semibold">{t}</p><p className="text-sm text-muted">{d}</p></div>
        </div>
      ))}
    </section>
  );
}

/* Full-width hero that rotates through one featured shoe per sport */
function Hero({ items }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (items.length < 2 || paused) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 6000);
    return () => clearInterval(t);
  }, [items.length, paused]);

  const p = items[i];
  if (!p) return <div className="skeleton h-[560px]" />;
  const c = colourway(p.color, p.name);
  const [title, sub] = HERO_COPY[p.category] || HERO_COPY.running;
  const off = p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;

  return (
    <section
      className="relative overflow-hidden transition-colors duration-700"
      style={{ background: `radial-gradient(120% 90% at 70% 40%, #ffffff 0%, ${c.bg} 60%)` }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      {/* Giant background word */}
      <p className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-display text-[22vw] font-extrabold uppercase leading-none tracking-tighter text-black/[0.04]">
        {p.brand}
      </p>
      <div className="container-x relative grid min-h-[560px] items-center gap-6 py-12 md:grid-cols-[1fr_1.15fr]">
        <div key={p._id} className="fade-in order-2 md:order-1">
          <p className="text-sm font-semibold text-muted">{p.brand} · {titleCase(p.category)}</p>
          <h1 className="mt-3 text-5xl font-extrabold leading-[0.98] sm:text-7xl">{title}</h1>
          <p className="mt-4 max-w-md text-lg text-ink/70">{sub} Meet the {p.name}.</p>
          <div className="mt-6 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{inr(p.price)}</span>
            {off > 0 && <span className="text-lg text-muted line-through">{inr(p.mrp)}</span>}
            {off > 0 && <span className="chip bg-flame text-white">-{off}%</span>}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={`/product/${p._id}`} className="btn-primary px-8 py-4 text-base">Shop now</Link>
            <Link to={`/shop?category=${p.category}`} className="btn-ghost px-8 py-4 text-base">Explore {titleCase(p.category)}</Link>
          </div>
          <div className="mt-10 flex items-center gap-3">
            {items.map((x, k) => (
              <button
                key={x._id}
                onClick={() => setI(k)}
                aria-label={`Show ${x.name}`}
                className={`h-16 w-16 overflow-hidden rounded-xl border-2 bg-white transition ${k === i ? 'border-ink' : 'border-transparent opacity-60 hover:opacity-100'}`}
              >
                <ShoeImage src={x.image} alt={x.name} product={x} className="h-full w-full object-cover" />
              </button>
            ))}
            <span className="ml-2 text-xs text-muted"><TruckIcon size={14} className="mr-1 inline" />Free delivery over ₹2,999</span>
          </div>
        </div>
        <Link key={`img-${p._id}`} to={`/product/${p._id}`} className="fade-in order-1 block md:order-2">
          <ShoeImage src={p.image} alt={p.name} product={p} bare className="mx-auto aspect-[4/3] w-full max-w-2xl scale-110 rounded-3xl object-cover drop-shadow-2xl" />
        </Link>
      </div>
    </section>
  );
}

function SectionHead({ eyebrow, title, link, children }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-sm font-semibold text-flame">{eyebrow}</p>}
        <h2 className="mt-1 text-3xl font-bold sm:text-4xl">{title}</h2>
      </div>
      <div className="flex items-center gap-2">
        {children}
        {link && <Link to={link} className="hidden items-center gap-1.5 text-sm font-semibold hover:underline sm:inline-flex">View all <ArrowIcon size={16} /></Link>}
      </div>
    </div>
  );
}

function Carousel({ title, eyebrow, items, loading = false, link }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className="container-x mt-20">
      <SectionHead eyebrow={eyebrow} title={title} link={link}>
        <button onClick={() => scroll(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white hover:border-ink" aria-label="Previous"><ArrowIcon size={16} className="rotate-180" /></button>
        <button onClick={() => scroll(1)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white hover:border-ink" aria-label="Next"><ArrowIcon size={16} /></button>
      </SectionHead>
      <div ref={ref} className="-mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
        {(loading ? Array.from({ length: 4 }, () => null) : items).map((p, k) => (
          <div key={p?._id || k} className="w-[72%] shrink-0 snap-start sm:w-[45%] lg:w-[calc(25%-15px)]">
            {p ? <ProductCard product={p} /> : <CardSkeleton />}
          </div>
        ))}
      </div>
    </section>
  );
}

function Grid({ title, eyebrow, items, loading = false, link }) {
  if (!loading && !items.length) return null;
  return (
    <section className="container-x mt-20">
      <SectionHead eyebrow={eyebrow} title={title} link={link} />
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        {loading ? Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />) : items.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </section>
  );
}

function Promo({ tone, eyebrow, title, text, cta, to, product }) {
  const dark = tone === 'dark';
  return (
    <Link to={to} className={`group relative grid min-h-[300px] grid-cols-[1.1fr_1fr] items-center overflow-hidden rounded-3xl p-8 ${dark ? 'bg-ink text-white' : 'bg-volt text-ink'}`}>
      <div className="relative z-10">
        <p className={`text-sm font-semibold ${dark ? 'text-volt' : 'text-ink/60'}`}>{eyebrow}</p>
        <h3 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">{title}</h3>
        <p className={`mt-2 text-sm ${dark ? 'text-white/70' : 'text-ink/70'}`}>{text}</p>
        <span className={`btn mt-6 ${dark ? 'bg-white text-ink' : 'bg-ink text-white'}`}>{cta} <ArrowIcon size={16} /></span>
      </div>
      {product && (
        <div className="relative h-full">
          <div className={`absolute inset-0 m-auto aspect-square w-full rounded-full ${dark ? 'bg-white/5' : 'bg-white/40'}`} />
          <ShoeImage src={product.image} alt={product.name} product={product} bare className="relative h-full w-full scale-125 rounded-2xl object-cover transition duration-700 group-hover:scale-[1.32]" />
        </div>
      )}
    </Link>
  );
}
