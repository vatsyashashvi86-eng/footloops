/**
 * All API routes for Footloop. Every route returns JSON.
 * Node is single-threaded and the stock checks below have no "await" between
 * "check stock" and "reduce stock", so two buyers can never both get the last pair.
 */
const crypto = require('crypto');
const db = require('./db');
const { hashPassword, checkPassword, signToken, verifyToken, safeUser } = require('./auth');
const { recommendSize, writeDescription, summariseReviews, aiEnabled } = require('./ai');

const SIZES = [6, 7, 8, 9, 10, 11];
const CATEGORIES = ['running', 'casual', 'basketball'];
const STATUSES = ['Placed', 'Shipped', 'Delivered', 'Cancelled'];
const FREE_SHIPPING_ABOVE = 2999;
const SHIPPING_FEE = 99;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/* ------------------------------------------------------------------ */
/* Router                                                               */
/* ------------------------------------------------------------------ */

const routes = [];
function route(method, pattern, ...handlers) {
  const keys = [];
  const rx = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '/?$');
  routes.push({ method, rx, keys, handlers });
}

async function handle(req, res, url) {
  const match = routes.find((r) => r.method === req.method && r.rx.test(url.pathname));
  if (!match) throw new HttpError(404, `Not found: ${req.method} ${url.pathname}`);
  const values = url.pathname.match(match.rx).slice(1);
  const ctx = {
    req,
    params: Object.fromEntries(match.keys.map((k, i) => [k, decodeURIComponent(values[i])])),
    query: Object.fromEntries(url.searchParams),
    body: req.body || {},
    user: null,
    status: 200,
  };
  let result;
  for (const h of match.handlers) result = await h(ctx);
  return { status: ctx.status, body: result };
}

/* ------------------------------------------------------------------ */
/* Middleware                                                           */
/* ------------------------------------------------------------------ */

// Needs a valid login token. The role is read from the database, never from the browser.
function protect(ctx) {
  const header = ctx.req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Please log in to continue.');
  const payload = verifyToken(token);
  if (!payload) throw new HttpError(401, 'Your session has expired. Please log in again.');
  const user = db.byId('users', payload.id);
  if (!user) throw new HttpError(401, 'Account not found. Please log in again.');
  ctx.user = user;
}

function adminOnly(ctx) {
  if (!ctx.user || ctx.user.role !== 'admin') throw new HttpError(403, 'Admins only.');
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const totalStock = (p) => p.sizes.reduce((s, x) => s + x.stock, 0);
const publicProduct = (p) => ({ ...p, totalStock: totalStock(p) });
const normaliseSizes = (sizes = []) => {
  const map = new Map(sizes.map((s) => [Number(s.size), Math.max(0, Math.floor(Number(s.stock) || 0))]));
  return SIZES.map((size) => ({ size, stock: map.get(size) || 0 }));
};
const getProduct = (id) => {
  const p = db.byId('products', id);
  if (!p) throw new HttpError(404, 'Shoe not found.');
  return p;
};

function evaluateCoupon(c, subtotal) {
  if (!c.active) return { ok: false, message: `Coupon ${c.code} is no longer active.` };
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { ok: false, message: `Coupon ${c.code} has expired.` };
  if (subtotal <= c.minOrder) {
    return {
      ok: false,
      message: `Coupon ${c.code} needs an order above ₹${c.minOrder.toLocaleString('en-IN')}. Add ₹${(c.minOrder - subtotal + 1).toLocaleString('en-IN')} more.`,
    };
  }
  let discount = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value;
  if (c.maxDiscount) discount = Math.min(discount, c.maxDiscount);
  return { ok: true, discount: Math.min(discount, subtotal) };
}

function getCart(userId) {
  let cart = db.findOne('carts', (c) => c.user === userId);
  if (!cart) cart = db.insert('carts', { user: userId, items: [], coupon: null });
  return cart;
}

function summariseCart(cart) {
  const items = [];
  for (const item of cart.items) {
    const p = db.byId('products', item.product);
    if (!p) continue;
    const stock = p.sizes.find((s) => s.size === item.size)?.stock ?? 0;
    items.push({
      _id: item._id,
      product: { _id: p._id, name: p.name, brand: p.brand, image: p.image, price: p.price, category: p.category, color: p.color },
      size: item.size,
      qty: item.qty,
      stock,
      lineTotal: p.price * item.qty,
      problem: !p.isActive ? 'No longer sold' : stock === 0 ? 'Out of stock' : stock < item.qty ? `Only ${stock} left` : null,
    });
  }
  const subtotal = items.reduce((s, l) => s + l.lineTotal, 0);
  let discount = 0;
  let coupon = null;
  let couponMessage = null;
  if (cart.coupon) {
    const c = db.findOne('coupons', (x) => x.code === cart.coupon);
    if (!c) couponMessage = `Coupon ${cart.coupon} does not exist.`;
    else {
      const r = evaluateCoupon(c, subtotal);
      if (r.ok) {
        discount = r.discount;
        coupon = { code: c.code, description: c.description };
      } else couponMessage = r.message;
    }
  }
  const shipping = subtotal === 0 || subtotal - discount >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  return {
    items,
    count: items.reduce((s, l) => s + l.qty, 0),
    subtotal,
    discount,
    shipping,
    total: subtotal - discount + shipping,
    coupon,
    couponMessage,
    freeShippingAbove: FREE_SHIPPING_ABOVE,
  };
}

async function refreshProductStats(product) {
  const reviews = db.find('reviews', (r) => r.product === product._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  product.numReviews = reviews.length;
  product.rating = reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 0;
  if (reviews.length >= 3) {
    const s = await summariseReviews(product, reviews);
    product.aiSummary = { text: s.text, tags: s.tags, basedOn: reviews.length, updatedAt: new Date().toISOString() };
  } else {
    product.aiSummary = { text: '', tags: [], basedOn: 0 };
  }
  db.save();
}

const withUser = (order) => {
  const u = db.byId('users', order.user);
  return { ...order, user: u ? { _id: u._id, name: u.name, email: u.email } : null };
};

/* ------------------------------------------------------------------ */
/* Auth                                                                 */
/* ------------------------------------------------------------------ */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

route('POST', '/api/auth/register', (ctx) => {
  const name = String(ctx.body.name || '').trim().slice(0, 60);
  const email = String(ctx.body.email || '').trim().toLowerCase();
  const password = String(ctx.body.password || '');
  if (!name) throw new HttpError(400, 'Please enter your name.');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
  if (db.findOne('users', (u) => u.email === email)) throw new HttpError(409, 'An account with this email already exists.');
  // Every new signup is a normal user. The role is never taken from the form.
  const user = db.insert('users', { name, email, password: hashPassword(password), role: 'user' });
  ctx.status = 201;
  return { token: signToken(user), user: safeUser(user) };
});

route('POST', '/api/auth/login', (ctx) => {
  const email = String(ctx.body.email || '').trim().toLowerCase();
  const password = String(ctx.body.password || '');
  if (!email || !password) throw new HttpError(400, 'Please enter your email and password.');
  const user = db.findOne('users', (u) => u.email === email);
  if (!user || !checkPassword(password, user.password)) throw new HttpError(401, 'Wrong email or password.');
  return { token: signToken(user), user: safeUser(user) };
});

route('GET', '/api/auth/me', protect, (ctx) => ({ user: safeUser(ctx.user) }));

/* ------------------------------------------------------------------ */
/* Products                                                             */
/* ------------------------------------------------------------------ */

route('GET', '/api/products', (ctx) => {
  const { q, brand, size, minPrice, maxPrice, category, sort } = ctx.query;
  let list = db.find('products', (p) => p.isActive);

  if (q && q.trim()) {
    const words = q.trim().toLowerCase().split(/\s+/);
    list = list.filter((p) => {
      const hay = `${p.name} ${p.brand} ${p.category} ${p.color}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }
  if (brand) {
    const brands = brand.split(',').map((b) => b.trim().toLowerCase()).filter(Boolean);
    if (brands.length) list = list.filter((p) => brands.includes(p.brand.toLowerCase()));
  }
  if (category) {
    const cats = category.split(',');
    list = list.filter((p) => cats.includes(p.category));
  }
  if (size) {
    // Only shoes that actually have this size in stock
    const s = Number(size);
    list = list.filter((p) => p.sizes.some((x) => x.size === s && x.stock > 0));
  }
  if (minPrice) list = list.filter((p) => p.price >= Number(minPrice));
  if (maxPrice) list = list.filter((p) => p.price <= Number(maxPrice));

  const sorters = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating || b.numReviews - a.numReviews,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  };
  list = [...list].sort(sorters[sort] || sorters.newest);

  const page = Math.max(1, Number(ctx.query.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(ctx.query.limit) || 24));
  const total = list.length;
  return {
    items: list.slice((page - 1) * limit, page * limit).map(publicProduct),
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  };
});

route('GET', '/api/products/meta', () => {
  const active = db.find('products', (p) => p.isActive);
  const prices = active.map((p) => p.price);
  return {
    brands: [...new Set(active.map((p) => p.brand))].sort(),
    categories: CATEGORIES,
    sizes: SIZES,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
  };
});

route('GET', '/api/products/:id', (ctx) => {
  const product = getProduct(ctx.params.id);
  if (!product.isActive && ctx.query.admin !== '1') throw new HttpError(404, 'Shoe not found.');
  const related = db
    .find('products', (p) => p._id !== product._id && p.isActive && (p.category === product.category || p.brand === product.brand))
    .slice(0, 4)
    .map(publicProduct);
  return { product: publicProduct(product), related };
});

route('POST', '/api/products/:id/size-help', async (ctx) => {
  const product = getProduct(ctx.params.id);
  const otherBrand = String(ctx.body.otherBrand || '').trim().slice(0, 40);
  const otherSize = Number(ctx.body.otherSize);
  const system = ['UK', 'US', 'EU'].includes(ctx.body.system) ? ctx.body.system : 'UK';
  if (!otherBrand) throw new HttpError(400, 'Tell us which brand you usually wear.');
  if (!otherSize || otherSize < 3 || otherSize > 50) throw new HttpError(400, 'Please enter a valid size.');
  const rec = await recommendSize({ product, otherBrand, otherSize, system });
  const stock = product.sizes.find((s) => s.size === rec.size)?.stock ?? 0;
  return { ...rec, inStock: stock > 0 };
});

function productFields(body, existing = {}) {
  const out = { ...existing };
  const str = (v) => String(v ?? '').trim();
  if (body.name !== undefined) out.name = str(body.name);
  if (body.brand !== undefined) out.brand = str(body.brand);
  if (body.image !== undefined) out.image = str(body.image);
  if (body.description !== undefined) out.description = str(body.description);
  if (body.color !== undefined) out.color = str(body.color);
  if (body.category !== undefined) out.category = str(body.category);
  if (body.price !== undefined) out.price = Number(body.price);
  if (body.mrp !== undefined) out.mrp = body.mrp ? Number(body.mrp) : null;
  if (body.features !== undefined) {
    const f = Array.isArray(body.features) ? body.features : String(body.features).split('\n');
    out.features = f.map((s) => String(s).trim()).filter(Boolean).slice(0, 6);
  }
  if (body.sizes !== undefined) out.sizes = normaliseSizes(body.sizes);
  if (body.isActive !== undefined) out.isActive = Boolean(body.isActive);

  if (!out.name) throw new HttpError(400, 'Please enter the shoe name.');
  if (!out.brand) throw new HttpError(400, 'Please enter the brand.');
  if (!CATEGORIES.includes(out.category)) throw new HttpError(400, 'Category must be running, casual or basketball.');
  if (!Number.isFinite(out.price) || out.price <= 0) throw new HttpError(400, 'Please enter a valid price.');
  if (!out.image) throw new HttpError(400, 'Please add an image URL.');
  return out;
}

route('POST', '/api/products', protect, adminOnly, (ctx) => {
  const fields = productFields(ctx.body, { mrp: null, color: '', description: '', features: [], sizes: normaliseSizes() });
  const product = db.insert('products', {
    ...fields, rating: 0, numReviews: 0, aiSummary: { text: '', tags: [], basedOn: 0 }, isActive: true,
  });
  ctx.status = 201;
  return { product: publicProduct(product) };
});

route('PUT', '/api/products/:id', protect, adminOnly, (ctx) => {
  const product = getProduct(ctx.params.id);
  const fields = productFields(ctx.body, product);
  return { product: publicProduct(db.update('products', product._id, fields)) };
});

// Soft delete: the shoe disappears from the store, old orders still show it
route('DELETE', '/api/products/:id', protect, adminOnly, (ctx) => {
  const product = getProduct(ctx.params.id);
  db.update('products', product._id, { isActive: false });
  return { message: 'Shoe removed from the store.' };
});

/* ------------------------------------------------------------------ */
/* Reviews                                                              */
/* ------------------------------------------------------------------ */

const hasBought = (userId, productId) =>
  db.all('orders').some((o) => o.user === userId && o.status !== 'Cancelled' && o.items.some((i) => i.product === productId));

route('GET', '/api/products/:id/reviews', (ctx) => {
  getProduct(ctx.params.id);
  const reviews = db.find('reviews', (r) => r.product === ctx.params.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { reviews };
});

route('GET', '/api/products/:id/reviews/can-review', protect, (ctx) => ({
  canReview: hasBought(ctx.user._id, ctx.params.id),
  myReview: db.findOne('reviews', (r) => r.user === ctx.user._id && r.product === ctx.params.id),
}));

route('POST', '/api/products/:id/reviews', protect, async (ctx) => {
  const product = getProduct(ctx.params.id);
  const rating = Number(ctx.body.rating);
  const comment = String(ctx.body.comment || '').trim().slice(0, 1000);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Please pick a rating from 1 to 5 stars.');
  if (comment.length < 5) throw new HttpError(400, 'Please write a few words about the shoe.');
  if (!hasBought(ctx.user._id, product._id)) throw new HttpError(403, 'Only customers who bought this shoe can review it.');

  let review = db.findOne('reviews', (r) => r.user === ctx.user._id && r.product === product._id);
  if (review) review = db.update('reviews', review._id, { rating, comment, name: ctx.user.name });
  else review = db.insert('reviews', { user: ctx.user._id, product: product._id, name: ctx.user.name, rating, comment });

  await refreshProductStats(product);
  ctx.status = 201;
  return { review, product: publicProduct(product) };
});

/* ------------------------------------------------------------------ */
/* Cart (saved in the database for each user)                           */
/* ------------------------------------------------------------------ */

route('GET', '/api/cart', protect, (ctx) => summariseCart(getCart(ctx.user._id)));

route('POST', '/api/cart', protect, (ctx) => {
  const size = Number(ctx.body.size);
  const qty = Math.max(1, Math.min(10, Number(ctx.body.qty) || 1));
  const product = db.byId('products', String(ctx.body.productId || ''));
  if (!product || !product.isActive) throw new HttpError(404, 'Shoe not found.');

  const row = product.sizes.find((s) => s.size === size);
  if (!row) throw new HttpError(400, 'Please choose a size between UK 6 and UK 11.');
  if (row.stock <= 0) throw new HttpError(400, `UK ${size} is out of stock.`);

  const cart = getCart(ctx.user._id);
  const existing = cart.items.find((i) => i.product === product._id && i.size === size);
  const newQty = (existing ? existing.qty : 0) + qty;
  if (newQty > row.stock) {
    throw new HttpError(400, `Only ${row.stock} left in UK ${size}${existing ? ` and you already have ${existing.qty} in your cart` : ''}.`);
  }
  if (existing) existing.qty = newQty; // same shoe + same size: add 1 to the quantity
  else cart.items.push({ _id: db.newId(), product: product._id, size, qty }); // otherwise a new row
  db.update('carts', cart._id, {});
  ctx.status = 201;
  return summariseCart(cart);
});

route('PATCH', '/api/cart/:itemId', protect, (ctx) => {
  const qty = Number(ctx.body.qty);
  if (!Number.isInteger(qty) || qty < 1) throw new HttpError(400, 'Quantity must be at least 1.');
  const cart = getCart(ctx.user._id);
  const item = cart.items.find((i) => i._id === ctx.params.itemId);
  if (!item) throw new HttpError(404, 'Item not in your cart.');
  const stock = db.byId('products', item.product)?.sizes.find((s) => s.size === item.size)?.stock ?? 0;
  if (qty > stock) throw new HttpError(400, `Only ${stock} left in UK ${item.size}.`);
  item.qty = qty;
  db.update('carts', cart._id, {});
  return summariseCart(cart);
});

route('DELETE', '/api/cart/:itemId', protect, (ctx) => {
  const cart = getCart(ctx.user._id);
  const before = cart.items.length;
  cart.items = cart.items.filter((i) => i._id !== ctx.params.itemId);
  if (cart.items.length === before) throw new HttpError(404, 'Item not in your cart.');
  db.update('carts', cart._id, {});
  return summariseCart(cart);
});

route('POST', '/api/cart/coupon', protect, (ctx) => {
  const code = String(ctx.body.code || '').trim().toUpperCase();
  if (!code) throw new HttpError(400, 'Please enter a coupon code.');
  const coupon = db.findOne('coupons', (c) => c.code === code);
  if (!coupon) throw new HttpError(400, `"${code}" is not a valid coupon code.`);
  const cart = getCart(ctx.user._id);
  const summary = summariseCart(cart);
  if (!summary.items.length) throw new HttpError(400, 'Add something to your cart before applying a coupon.');
  const r = evaluateCoupon(coupon, summary.subtotal);
  if (!r.ok) throw new HttpError(400, r.message);
  db.update('carts', cart._id, { coupon: code });
  return summariseCart(cart);
});

route('DELETE', '/api/cart/coupon/remove', protect, (ctx) => {
  const cart = getCart(ctx.user._id);
  db.update('carts', cart._id, { coupon: null });
  return summariseCart(cart);
});

route('GET', '/api/coupons', () => ({
  coupons: db
    .find('coupons', (c) => c.active && (!c.expiresAt || new Date(c.expiresAt) > new Date()))
    .sort((a, b) => a.minOrder - b.minOrder)
    .map(({ code, description, minOrder }) => ({ code, description, minOrder })),
}));

/* ------------------------------------------------------------------ */
/* Orders + fake payment                                                */
/* ------------------------------------------------------------------ */

// Test card 4000 0000 0000 0002 always declines, so you can demo a failed payment.
function fakePay({ cardNumber, expiry, cvv, nameOnCard }, amount) {
  const digits = String(cardNumber || '').replace(/\s+/g, '');
  if (!String(nameOnCard || '').trim()) return { ok: false, message: 'Please enter the name on the card.' };
  if (!/^\d{16}$/.test(digits)) return { ok: false, message: 'Card number must be 16 digits.' };
  const m = String(expiry || '').match(/^(\d{2})\/(\d{2})$/);
  if (!m) return { ok: false, message: 'Expiry must be in MM/YY format.' };
  const month = Number(m[1]);
  if (month < 1 || month > 12 || new Date(2000 + Number(m[2]), month, 0, 23, 59, 59) < new Date()) {
    return { ok: false, message: 'This card has expired.' };
  }
  if (!/^\d{3}$/.test(String(cvv || ''))) return { ok: false, message: 'CVV must be 3 digits.' };
  if (digits === '4000000000000002') return { ok: false, message: 'Payment declined by the bank (test card). Try another card.' };
  if (amount <= 0) return { ok: false, message: 'Nothing to pay for.' };
  return { ok: true, last4: digits.slice(-4), transactionId: 'FL' + crypto.randomBytes(5).toString('hex').toUpperCase() };
}

function validateAddress(a = {}) {
  const labels = { fullName: 'full name', phone: 'phone number', line1: 'address', city: 'city', state: 'state', pincode: 'pincode' };
  const out = {};
  for (const [k, label] of Object.entries(labels)) {
    out[k] = String(a[k] || '').trim().slice(0, 120);
    if (!out[k]) throw new HttpError(400, `Please enter your ${label}.`);
  }
  const phone = out.phone.replace(/\D/g, '');
  if (phone.length < 10 || phone.length > 12) throw new HttpError(400, 'Please enter a valid 10-digit phone number.');
  if (!/^\d{6}$/.test(out.pincode)) throw new HttpError(400, 'Pincode must be 6 digits.');
  return out;
}

route('POST', '/api/orders', protect, (ctx) => {
  const cart = getCart(ctx.user._id);
  const summary = summariseCart(cart);
  if (!summary.items.length) throw new HttpError(400, 'Your cart is empty.');
  const problem = summary.items.find((i) => i.problem);
  if (problem) throw new HttpError(400, `${problem.product.name} (UK ${problem.size}): ${problem.problem}. Please update your cart.`);
  if (cart.coupon && !summary.coupon) throw new HttpError(400, summary.couponMessage || 'Your coupon is no longer valid.');

  const address = validateAddress(ctx.body.address);
  const pay = fakePay(ctx.body.payment || {}, summary.total);
  if (!pay.ok) throw new HttpError(402, pay.message);

  // Reduce the stock for each size (already checked above, nothing can run in between)
  for (const item of summary.items) {
    const product = db.byId('products', item.product._id);
    product.sizes.find((s) => s.size === item.size).stock -= item.qty;
    product.updatedAt = new Date().toISOString();
  }

  const order = db.insert('orders', {
    user: ctx.user._id,
    items: summary.items.map((i) => ({
      product: i.product._id, name: i.product.name, brand: i.product.brand, image: i.product.image, category: i.product.category, color: i.product.color,
      size: i.size, qty: i.qty, price: i.product.price,
    })),
    subtotal: summary.subtotal,
    discount: summary.discount,
    shipping: summary.shipping,
    total: summary.total,
    coupon: summary.coupon?.code || null,
    shippingAddress: address,
    payment: { method: 'Fake Card', last4: pay.last4, transactionId: pay.transactionId, status: 'paid' },
    status: 'Placed',
  });
  db.update('carts', cart._id, { items: [], coupon: null });
  ctx.status = 201;
  return { order };
});

route('GET', '/api/orders/mine', protect, (ctx) => ({
  orders: db.find('orders', (o) => o.user === ctx.user._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
}));

route('GET', '/api/orders/stats', protect, adminOnly, () => {
  const orders = db.all('orders');
  return {
    revenue: orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0),
    orderCount: orders.length,
    productCount: db.find('products', (p) => p.isActive).length,
    userCount: db.find('users', (u) => u.role === 'user').length,
    lowStock: db
      .find('products', (p) => p.isActive && p.sizes.some((s) => s.stock <= 2))
      .slice(0, 10)
      .map(({ _id, name, brand, sizes }) => ({ _id, name, brand, sizes })),
  };
});

route('GET', '/api/orders', protect, adminOnly, (ctx) => ({
  orders: db
    .find('orders', (o) => !ctx.query.status || o.status === ctx.query.status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 200)
    .map(withUser),
}));

route('PATCH', '/api/orders/:id/status', protect, adminOnly, (ctx) => {
  const status = ctx.body.status;
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Invalid status.');
  const order = db.byId('orders', ctx.params.id);
  if (!order) throw new HttpError(404, 'Order not found.');
  if (order.status === 'Cancelled' && status !== 'Cancelled') throw new HttpError(400, 'A cancelled order cannot be reopened.');
  if (status === 'Cancelled' && order.status !== 'Cancelled') {
    // Put the stock back
    for (const i of order.items) {
      const p = db.byId('products', i.product);
      const row = p?.sizes.find((s) => s.size === i.size);
      if (row) row.stock += i.qty;
    }
  }
  return { order: withUser(db.update('orders', order._id, { status })) };
});

// Owner or admin only. Anyone else gets "not found", even with a real order id.
route('GET', '/api/orders/:id', protect, (ctx) => {
  const order = db.byId('orders', ctx.params.id);
  if (!order || (order.user !== ctx.user._id && ctx.user.role !== 'admin')) throw new HttpError(404, 'Order not found.');
  return { order: withUser(order) };
});

/* ------------------------------------------------------------------ */
/* Admin extras                                                         */
/* ------------------------------------------------------------------ */

route('POST', '/api/admin/ai/description', protect, adminOnly, async (ctx) => {
  const name = String(ctx.body.name || '').trim();
  const brand = String(ctx.body.brand || '').trim();
  const category = String(ctx.body.category || '').trim();
  if (!name || !brand || !category) throw new HttpError(400, 'Fill in the name, brand and category first.');
  return writeDescription({ name, brand, category });
});

route('GET', '/api/admin/status', protect, adminOnly, () => ({ ai: aiEnabled() }));

route('GET', '/api/admin/coupons', protect, adminOnly, () => ({
  coupons: [...db.all('coupons')].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
}));

route('POST', '/api/admin/coupons', protect, adminOnly, (ctx) => {
  const b = ctx.body;
  const code = String(b.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new HttpError(400, 'Code must be 3 to 20 letters or numbers.');
  if (db.findOne('coupons', (c) => c.code === code)) throw new HttpError(409, 'That coupon code already exists.');
  if (!['percent', 'flat'].includes(b.type)) throw new HttpError(400, 'Choose % off or ₹ off.');
  const value = Number(b.value);
  if (!(value > 0) || (b.type === 'percent' && value > 90)) throw new HttpError(400, 'Enter a valid discount value.');
  const coupon = db.insert('coupons', {
    code,
    description: String(b.description || '').trim() || (b.type === 'percent' ? `${value}% off` : `₹${value} off`),
    type: b.type,
    value,
    minOrder: Number(b.minOrder) || 0,
    maxDiscount: Number(b.maxDiscount) || null,
    expiresAt: b.expiresAt ? new Date(b.expiresAt + 'T23:59:59').toISOString() : null,
    active: true,
  });
  ctx.status = 201;
  return { coupon };
});

route('PATCH', '/api/admin/coupons/:id', protect, adminOnly, (ctx) => {
  const c = db.update('coupons', ctx.params.id, { active: Boolean(ctx.body.active) });
  if (!c) throw new HttpError(404, 'Coupon not found.');
  return { coupon: c };
});

// A read-only view of every table, for showing "the row in the database" during a demo
route('GET', '/api/admin/db', protect, adminOnly, () => {
  const tables = {};
  for (const t of db.TABLES) {
    tables[t] = db.all(t).map((r) => (t === 'users' ? { ...r, password: '•••• (hashed)' } : r));
  }
  return { tables };
});

/* ------------------------------------------------------------------ */
/* Pera: shopping assistant chat (login optional)                       */
/* ------------------------------------------------------------------ */

route('POST', '/api/assistant', async (ctx) => {
  // Logged-in shoppers can ask about their own orders; everyone else can still chat
  const header = ctx.req.headers.authorization || '';
  const payload = header.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null;
  const user = payload ? db.byId('users', payload.id) : null;
  const message = String(ctx.body.message || '').trim();
  if (!message) throw new HttpError(400, 'Please type a message.');
  const history = Array.isArray(ctx.body.history) ? ctx.body.history.slice(-10) : [];
  return require('./assistant').answer(message, history, user);
});

module.exports = { handle, HttpError, refreshProductStats };
