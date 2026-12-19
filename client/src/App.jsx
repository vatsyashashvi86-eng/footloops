import { useEffect } from 'react';
import { useLocation, matchPath, Params } from './lib/router';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import Pera from './components/Pera';
import Saved from './pages/Saved';
import { RequireAuth, RequireAdmin } from './components/Guards';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import { Login, Register } from './pages/Auth';
import NotFound from './pages/NotFound';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import AdminProducts from './pages/admin/AdminProducts';
import ProductForm from './pages/admin/ProductForm';
import AdminOrders from './pages/admin/AdminOrders';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminDatabase from './pages/admin/AdminDatabase';

// access: 'public' | 'user' (must be logged in) | 'admin' (must be an admin)
const ROUTES = [
  ['/', Home, 'public'],
  ['/shop', Shop, 'public'],
  ['/product/:id', ProductDetail, 'public'],
  ['/login', Login, 'public'],
  ['/register', Register, 'public'],
  ['/saved', Saved, 'public'],
  ['/cart', Cart, 'user'],
  ['/checkout', Checkout, 'user'],
  ['/orders', Orders, 'user'],
  ['/orders/:id', OrderDetail, 'user'],
  ['/admin', Dashboard, 'admin'],
  ['/admin/products', AdminProducts, 'admin'],
  ['/admin/products/new', ProductForm, 'admin'],
  ['/admin/products/:id/edit', ProductForm, 'admin'],
  ['/admin/orders', AdminOrders, 'admin'],
  ['/admin/coupons', AdminCoupons, 'admin'],
  ['/admin/database', AdminDatabase, 'admin'],
];

function Page() {
  const { pathname } = useLocation();
  for (const [path, Component, access] of ROUTES) {
    const params = matchPath(path, pathname);
    if (!params) continue;
    // key makes React start fresh when moving between e.g. "new" and "edit"
    let el = <Component key={pathname} />;
    if (access === 'user') el = <RequireAuth>{el}</RequireAuth>;
    if (access === 'admin') el = <RequireAdmin><AdminLayout>{el}</AdminLayout></RequireAdmin>;
    return <Params value={params}>{el}</Params>;
  }
  return <NotFound />;
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0); // braces matter: newer browsers return a Promise from scrollTo
  }, [pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Page />
      </main>
      <Footer />
      <CartDrawer />
      {!pathname.startsWith('/admin') && <Pera />}
    </div>
  );
}
