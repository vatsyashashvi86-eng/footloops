import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import { BagIcon, HeartIcon, SearchIcon, UserIcon, MenuIcon, CloseIcon } from './Icons';

export function Logo({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Footloop home">
      <span className={`grid h-8 w-8 place-items-center rounded-lg ${light ? 'bg-volt' : 'bg-ink'}`}>
        <svg viewBox="0 0 64 64" className="h-5 w-5"><path d="M8 40c6 0 10-3 14-8s8-10 16-10c4 0 6 2 6 5 0 6-8 13-22 13H8z" fill={light ? '#111' : '#d7ff3a'} /></svg>
      </span>
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? 'text-white' : ''}`}>FOOTLOOP</span>
    </Link>
  );
}

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { cart } = useCart();
  const { saved, openDrawer } = useUI();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);

  useEffect(() => {
    setMenu(false);
    setAccount(false);
  }, [location.pathname, location.search]);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  const link = ({ isActive }) => `relative py-1 text-sm font-medium transition ${isActive ? 'text-ink after:absolute after:inset-x-0 after:-bottom-[22px] after:h-0.5 after:bg-ink' : 'text-ink/70 hover:text-ink'}`;
  const iconBtn = 'relative grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-mist';
  const badge = 'absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-white';

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-ink py-2 text-center text-xs font-medium text-white/90">
        Free shipping on orders over ₹2,999 · New customers get 10% off with code <span className="font-bold text-volt">FIRST10</span>
      </div>
      <div className="border-b border-line bg-white/95 backdrop-blur">
        <div className="container-x flex h-16 items-center gap-6">
          <button className={`${iconBtn} md:hidden`} onClick={() => setMenu((m) => !m)} aria-label="Menu">{menu ? <CloseIcon /> : <MenuIcon />}</button>
          <Logo />
          <nav className="ml-6 hidden items-center gap-7 md:flex">
            <NavLink to="/shop" end className={link}>New &amp; Featured</NavLink>
            <NavLink to="/shop?category=running" className={link}>Running</NavLink>
            <NavLink to="/shop?category=casual" className={link}>Casual</NavLink>
            <NavLink to="/shop?category=basketball" className={link}>Basketball</NavLink>
          </nav>
          <form onSubmit={submit} className="relative ml-auto hidden w-64 lg:block" role="search">
            <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-full rounded-full bg-mist py-2.5 pl-10 pr-4 text-sm outline-none transition focus:bg-white focus:ring-1 focus:ring-ink" aria-label="Search shoes" />
          </form>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            {isAdmin && <Link to="/admin" className="btn-volt mr-1 hidden px-4 py-2 text-xs sm:inline-flex">Admin</Link>}
            <Link to="/saved" className={iconBtn} aria-label="Wishlist">
              <HeartIcon />
              {saved.length > 0 && <span className={badge}>{saved.length}</span>}
            </Link>
            <div className="relative">
              <button onClick={() => (user ? setAccount((a) => !a) : navigate('/login'))} className={iconBtn} aria-label="Account" aria-expanded={account}>
                <UserIcon />
              </button>
              {account && user && (
                <div className="fade-in absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-white p-1.5 text-sm shadow-pop">
                  <p className="px-3 py-2 text-xs text-muted">Signed in as<br /><span className="font-semibold text-ink">{user.email}</span></p>
                  <Link to="/orders" className="block rounded-lg px-3 py-2 hover:bg-mist">My orders</Link>
                  <Link to="/saved" className="block rounded-lg px-3 py-2 hover:bg-mist">Wishlist</Link>
                  {isAdmin && <Link to="/admin" className="block rounded-lg px-3 py-2 hover:bg-mist">Admin panel</Link>}
                  <button onClick={() => { logout(); navigate('/'); }} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-mist">Log out</button>
                </div>
              )}
            </div>
            <button onClick={user ? openDrawer : () => navigate('/cart')} className={iconBtn} aria-label={`Cart, ${cart.count} items`}>
              <BagIcon />
              {cart.count > 0 && <span className={badge}>{cart.count}</span>}
            </button>
          </div>
        </div>
        {menu && (
          <div className="border-t border-line bg-white md:hidden">
            <div className="container-x flex flex-col gap-1 py-4 text-base font-medium">
              <form onSubmit={submit} className="mb-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shoes" className="input" /></form>
              <Link to="/shop" className="py-2">New &amp; Featured</Link>
              <Link to="/shop?category=running" className="py-2">Running</Link>
              <Link to="/shop?category=casual" className="py-2">Casual</Link>
              <Link to="/shop?category=basketball" className="py-2">Basketball</Link>
              <hr className="my-2 border-line" />
              {user && <Link to="/orders" className="py-2">My orders</Link>}
              {isAdmin && <Link to="/admin" className="py-2">Admin panel</Link>}
              {user ? (
                <button onClick={() => { logout(); navigate('/'); }} className="py-2 text-left">Log out</button>
              ) : (
                <Link to="/login" className="py-2">Sign in / Join</Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
