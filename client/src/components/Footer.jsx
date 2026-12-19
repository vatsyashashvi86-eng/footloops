import { Link } from '../lib/router';
import { Logo } from './Navbar';
import { TruckIcon, ReturnIcon, ShieldIcon, RulerIcon } from './Icons';

const PERKS = [
  [TruckIcon, 'Free delivery', 'On orders over ₹2,999'],
  [ReturnIcon, '15-day returns', 'Easy exchanges on size'],
  [RulerIcon, 'AI size help', 'Find your fit in seconds'],
  [ShieldIcon, '100% authentic', 'Sourced from the brands'],
];

export default function Footer() {
  return (
    <footer className="mt-24">
      <div className="border-y border-line bg-white">
        <div className="container-x grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {PERKS.map(([Icon, title, text]) => (
            <div key={title} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mist"><Icon /></span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-ink text-white">
        <div className="container-x grid gap-10 py-14 md:grid-cols-5">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
              Sneakers and sports shoes from Nike, Adidas, Puma, New Balance and ASICS, in every size from UK 6 to UK 11.
            </p>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold">Shop</h4>
            <ul className="space-y-2 text-sm text-white/60">
              <li><Link to="/shop?category=running" className="hover:text-white">Running</Link></li>
              <li><Link to="/shop?category=casual" className="hover:text-white">Casual</Link></li>
              <li><Link to="/shop?category=basketball" className="hover:text-white">Basketball</Link></li>
              <li><Link to="/shop?maxPrice=5000" className="hover:text-white">Under ₹5,000</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold">Help</h4>
            <ul className="space-y-2 text-sm text-white/60">
              <li><Link to="/orders" className="hover:text-white">Order status</Link></li>
              <li>Shipping &amp; delivery</li>
              <li>Returns &amp; exchanges</li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-semibold">Account</h4>
            <ul className="space-y-2 text-sm text-white/60">
              <li><Link to="/login" className="hover:text-white">Sign in</Link></li>
              <li><Link to="/register" className="hover:text-white">Create account</Link></li>
              <li><Link to="/saved" className="hover:text-white">Wishlist</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="container-x flex flex-wrap justify-between gap-2 py-5 text-xs text-white/40">
            <span>© {new Date().getFullYear()} Footloop. All rights reserved.</span>
            <span>Demo store: payments are simulated.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
