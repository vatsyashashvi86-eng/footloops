// Quick API test of the brief's "done when" list. Run: node tests/api-test.js (server must be running)
const BASE = process.env.BASE || 'http://localhost:3000';
let pass = 0, fail = 0;
const ok = (cond, name) => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); };
async function call(path, { method = 'GET', body, token } = {}) {
  const r = await fetch(BASE + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json() };
}
(async () => {
  const email = `test${Date.now()}@mail.com`;
  const reg = await call('/auth/register', { method: 'POST', body: { name: 'Test User', email, password: 'secret12', role: 'admin' } });
  ok(reg.status === 201 && reg.data.user.role === 'user', 'Sign up works and ignores a "role" sent from the form');
  const T = reg.data.token;

  const list = await call('/products?size=9');
  ok(list.data.items.every((p) => p.sizes.find((s) => s.size === 9).stock > 0), 'Filter UK 9 returns only shoes in stock in UK 9');
  const shoe = list.data.items[0];
  const before = shoe.sizes.find((s) => s.size === 9).stock;

  ok((await call('/cart')).status === 401, 'Cart needs login');
  const add = await call('/cart', { method: 'POST', token: T, body: { productId: shoe._id, size: 9 } });
  ok(add.status === 201 && add.data.count === 1, 'Add to cart (UK 9)');

  const oos = (await call('/products?limit=48')).data.items.find((p) => p.sizes.some((s) => s.stock === 0));
  const oosSize = oos.sizes.find((s) => s.stock === 0).size;
  const bad = await call('/cart', { method: 'POST', token: T, body: { productId: oos._id, size: oosSize } });
  ok(bad.status === 400, `Out-of-stock size rejected: "${bad.data.message}"`);

  const c1 = await call('/cart/coupon', { method: 'POST', token: T, body: { code: 'DIWALI25' } });
  ok(c1.status === 400 && /expired/.test(c1.data.message), 'Expired coupon shows clear message');
  const c2 = await call('/cart/coupon', { method: 'POST', token: T, body: { code: 'NOPE' } });
  ok(c2.status === 400 && /not a valid/.test(c2.data.message), 'Wrong coupon shows clear message');
  const c3 = await call('/cart/coupon', { method: 'POST', token: T, body: { code: 'first10' } });
  ok(c3.status === 200 && c3.data.discount === Math.round(shoe.price * 0.1), 'FIRST10 gives 10% off');

  const address = { fullName: 'Test User', phone: '9876543210', line1: '1 Main St', city: 'Pune', state: 'MH', pincode: '411001' };
  const declined = await call('/orders', { method: 'POST', token: T, body: { address, payment: { nameOnCard: 'T', cardNumber: '4000000000000002', expiry: '12/30', cvv: '123' } } });
  ok(declined.status === 402, 'Declined test card blocks the order');
  const order = await call('/orders', { method: 'POST', token: T, body: { address, payment: { nameOnCard: 'T', cardNumber: '4242424242424242', expiry: '12/30', cvv: '123' } } });
  ok(order.status === 201 && order.data.order.payment.last4 === '4242', 'Fake payment places the order');
  const after = (await call('/products/' + shoe._id)).data.product.sizes.find((s) => s.size === 9).stock;
  ok(after === before - 1, `Stock for UK 9 dropped by 1 (${before} -> ${after})`);
  const mine = await call('/orders/mine', { token: T });
  ok(mine.data.orders.some((o) => o._id === order.data.order._id), 'Order appears in order history');
  const empty = await call('/orders', { method: 'POST', token: T, body: { address } });
  ok(empty.status === 400 && /empty/.test(empty.data.message), 'Checkout with an empty cart is blocked');

  ok((await call('/products', { method: 'POST', token: T, body: {} })).status === 403, 'Normal user cannot use admin actions');
  const other = await call('/auth/register', { method: 'POST', body: { name: 'Other', email: 'o' + email, password: 'secret12' } });
  ok((await call('/orders/' + order.data.order._id, { token: other.data.token })).status === 404, "User cannot open another user's order");

  const admin = await call('/auth/login', { method: 'POST', body: { email: 'admin@footloop.com', password: 'Admin@123' } });
  const created = await call('/products', { method: 'POST', token: admin.data.token, body: { name: 'Test Runner X', brand: 'Nike', category: 'running', price: 4999, image: 'https://example.com/x.jpg', description: 'Test', sizes: [{ size: 9, stock: 3 }] } });
  ok(created.status === 201, 'Admin adds a new shoe');
  ok((await call('/products?q=Test Runner X')).data.items.length === 1, 'New shoe appears in the store');
  const desc = await call('/admin/ai/description', { method: 'POST', token: admin.data.token, body: { name: 'Pegasus', brand: 'Nike', category: 'running' } });
  const words = desc.data.description.split(/\s+/).length;
  ok(words >= 60 && words <= 80 && desc.data.features.length === 3, `AI description: ${words} words + 3 features`);
  const size = await call('/products/' + shoe._id + '/size-help', { method: 'POST', body: { otherBrand: 'Puma', otherSize: 9, system: 'UK' } });
  ok(size.data.size >= 6 && size.data.size <= 11 && size.data.reason, 'AI size helper returns a size and a reason');
  const rv = await call('/products/' + shoe._id + '/reviews', { method: 'POST', token: T, body: { rating: 5, comment: 'Very comfortable shoe' } });
  ok(rv.status === 201, 'Buyer can review');
  const rv2 = await call('/products/' + shoe._id + '/reviews', { method: 'POST', token: other.data.token, body: { rating: 5, comment: 'Never bought it' } });
  ok(rv2.status === 403, 'Non-buyer cannot review');
  await call('/products/' + created.data.product._id, { method: 'DELETE', token: admin.data.token });

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
