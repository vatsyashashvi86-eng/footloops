import { NavLink } from '../../lib/router';

const LINKS = [
  ['/admin', 'Dashboard', true],
  ['/admin/products', 'Products'],
  ['/admin/products/new', '+ Add shoe'],
  ['/admin/orders', 'Orders'],
  ['/admin/coupons', 'Coupons'],
  ['/admin/database', 'Database'],
];

export default function AdminLayout({ children }) {
  return (
    <div className="container-x py-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="chip bg-volt">Admin</span>
        <h1 className="text-3xl font-bold">Store manager</h1>
      </div>
      <div className="grid gap-8 lg:grid-cols-[200px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col">
          {LINKS.map(([to, label, end]) => (
            <NavLink
              key={to}
              to={to}
              end={end || to === '/admin/products'}
              className={({ isActive }) => `whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold ${isActive ? 'bg-ink text-paper' : 'hover:bg-mist'}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
