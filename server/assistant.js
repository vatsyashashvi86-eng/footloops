/**
 * Pera: Footloop's shopping assistant.
 * Uses Claude when ANTHROPIC_API_KEY is set; otherwise answers with built-in rules,
 * so it always works. It only reads data (shoes, coupons, the shopper's own orders).
 */
const db = require('./db');
const { aiEnabled } = require('./ai');

const BRANDS = ['nike', 'adidas', 'puma', 'new balance', 'asics'];
const BRAND_FIT = { nike: 0.5, jordan: 0.5, adidas: 0, puma: 0, 'new balance': -0.5, asics: 0.5, reebok: 0, skechers: -0.5, converse: -0.5, vans: 0 };
const CATS = { running: ['run', 'running', 'jog', 'marathon', 'gym', 'training'], casual: ['casual', 'everyday', 'daily', 'street', 'college', 'office', 'lifestyle'], basketball: ['basketball', 'hoop', 'hoops', 'court'] };
const COLORS = ['black', 'white', 'red', 'blue', 'navy', 'grey', 'gray', 'green', 'pink', 'orange', 'cream'];

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const card = (p) => ({ _id: p._id, name: p.name, brand: p.brand, price: p.price, mrp: p.mrp, image: p.image, category: p.category, color: p.color, rating: p.rating, numReviews: p.numReviews, sizes: p.sizes });
const has = (t, words) => words.some((w) => new RegExp(`\\b${w}`, 'i').test(t));
const activeCoupons = () => db.find('coupons', (c) => c.active && (!c.expiresAt || new Date(c.expiresAt) > new Date())).sort((a, b) => a.minOrder - b.minOrder);
const products = () => db.find('products', (p) => p.isActive);

function parseBudget(t) {
  const m = t.replace(/,/g, '').match(/(under|below|less than|within|upto|up to|max|budget(?: of| is)?|around)?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k|thousand)?/i);
  if (!m || (!m[1] && !m[3] && !/₹|rs|inr|budget/i.test(t))) return null;
  let n = Number(m[2]) * (m[3] ? 1000 : 1);
  if (n < 500 || n > 100000) return null;
  return { max: /around/i.test(m[1] || '') ? n * 1.2 : n, min: /around/i.test(m[1] || '') ? n * 0.8 : 0 };
}
const parseSize = (t) => {
  const m = t.match(/\b(?:uk|size)\s*(\d{1,2}(?:\.5)?)\b/i);
  return m ? Number(m[1]) : null;
};
const findProduct = (t) => products().find((p) => t.toLowerCase().includes(p.name.toLowerCase()));

function recommend(t) {
  let list = products().filter((p) => p.sizes.some((s) => s.stock > 0));
  const notes = [];
  const brand = BRANDS.find((b) => t.toLowerCase().includes(b));
  if (brand) { list = list.filter((p) => p.brand.toLowerCase() === brand); notes.push(list[0]?.brand || brand); }
  const cat = Object.keys(CATS).find((c) => has(t, CATS[c]));
  if (cat) { list = list.filter((p) => p.category === cat); notes.push(cat); }
  const budget = parseBudget(t);
  if (budget) { list = list.filter((p) => p.price <= budget.max && p.price >= budget.min); notes.push(`under ${inr(Math.round(budget.max))}`); }
  const size = parseSize(t);
  if (size) { list = list.filter((p) => p.sizes.some((s) => s.size === size && s.stock > 0)); notes.push(`in stock in UK ${size}`); }
  const color = COLORS.find((c) => has(t, [c]));
  if (color) {
    const byColor = list.filter((p) => p.color.toLowerCase().includes(color === 'gray' ? 'grey' : color));
    if (byColor.length) { list = byColor; notes.push(color); }
  }
  if (/cheap|budget|affordable|low price|lowest/i.test(t)) list.sort((a, b) => a.price - b.price);
  else if (/premium|best|top|expensive|flagship/i.test(t)) list.sort((a, b) => b.price - a.price || b.rating - a.rating);
  else list.sort((a, b) => b.rating - a.rating || b.numReviews - a.numReviews);

  if (!list.length) {
    return { reply: `I couldn't find shoes matching ${notes.join(', ') || 'that'} right now. Try a higher budget, another size, or a different brand.`, products: [] };
  }
  const top = list.slice(0, 3);
  const intro = notes.length ? `Here are my top picks ${notes.length ? `(${notes.join(', ')})` : ''}:` : 'Here are some of our most popular pairs right now:';
  return { reply: `${intro}\n${top.map((p) => `• ${p.brand} ${p.name}, ${inr(p.price)}${p.numReviews ? ` (${p.rating}★)` : ''}`).join('\n')}\nTap a shoe to see sizes and add it to your bag.`, products: top.map(card) };
}

function sizeAdvice(t) {
  const product = findProduct(t);
  const m = t.match(/(\d{1,2}(?:\.5)?)/);
  const otherBrand = Object.keys(BRAND_FIT).find((b) => t.toLowerCase().includes(b) && (!product || b !== product.brand.toLowerCase()));
  if (m && otherBrand) {
    let uk = Number(m[1]);
    if (/\bus\b/i.test(t)) uk -= 1;
    if (/\beu\b/i.test(t)) uk = Math.round((uk - 33.5) / 1.27);
    const target = product ? product.brand.toLowerCase() : null;
    const raw = uk - (BRAND_FIT[otherBrand] ?? 0) + (target ? BRAND_FIT[target] ?? 0 : 0);
    const size = Math.min(11, Math.max(6, Math.round(raw)));
    const where = product ? `the ${product.name}` : 'most Footloop shoes';
    return { reply: `If you wear UK ${uk} in ${otherBrand.replace(/\b\w/g, (c) => c.toUpperCase())}, I'd suggest UK ${size} for ${where}.${product ? '' : ' Tell me which shoe you like for a more exact answer.'} You can also use "Find your size" on any product page.`, products: product ? [card(product)] : [] };
  }
  return { reply: 'Happy to help with sizing! Tell me the size you wear in another brand, for example "I wear UK 9 in Puma, what size in Pegasus 41?". All our shoes come in UK 6 to UK 11, and each product page has a "Find your size" tool.', products: [] };
}

function orderStatus(user) {
  if (!user) return { reply: 'Please log in and I can show your latest order. You can also find all your orders under the account icon → My orders.', products: [] };
  const orders = db.find('orders', (o) => o.user === user._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!orders.length) return { reply: `You haven't placed any orders yet, ${user.name.split(' ')[0]}. Want some recommendations?`, products: [] };
  const o = orders[0];
  const items = o.items.map((i) => `${i.name} (UK ${i.size} × ${i.qty})`).join(', ');
  const next = { Placed: 'It will ship soon.', Shipped: 'It is on its way to you.', Delivered: 'It has been delivered. Enjoy!', Cancelled: 'This order was cancelled.' }[o.status];
  return { reply: `Your latest order #${o._id.slice(-6).toUpperCase()} is ${o.status}. ${next}\nItems: ${items}\nTotal paid: ${inr(o.total)}. You have ${orders.length} order${orders.length > 1 ? 's' : ''} in total, see them all in My orders.`, products: [], link: { to: `/orders/${o._id}`, label: 'View order' } };
}

function storeHelp(t) {
  if (has(t, ['coupon', 'code', 'discount', 'offer', 'promo', 'deal', 'sale'])) {
    const list = activeCoupons();
    return { reply: `Current offers:\n${list.map((c) => `• ${c.code}: ${c.description}`).join('\n')}\nApply a code in your bag before checkout.`, products: [] };
  }
  if (has(t, ['ship', 'deliver', 'shipping'])) return { reply: 'Shipping is free on orders over ₹2,999. Below that it is ₹99. Orders usually move from Placed to Shipped to Delivered, and you can track them in My orders.', products: [] };
  if (has(t, ['return', 'exchange', 'refund'])) return { reply: 'You can return or exchange shoes within 15 days, which makes it easy to swap sizes. (This is a demo store, so no real returns are processed.)', products: [] };
  if (has(t, ['pay', 'card', 'payment'])) return { reply: 'Footloop uses a demo card payment, so no real money moves. Use 4242 4242 4242 4242 with any future expiry and any 3-digit CVV. We only keep the last 4 digits.', products: [] };
  return null;
}

function rules(message, user) {
  const t = String(message || '').trim();
  if (!t || /^(hi|hey|hello|hii+|yo|namaste|help)\b/i.test(t)) {
    return { reply: `Hi${user ? ` ${user.name.split(' ')[0]}` : ''}! I'm Pera, your Footloop shopping assistant. I can recommend shoes, help with sizing, share current offers, and check your order status. What are you looking for?`, products: [] };
  }
  if (has(t, ['order', 'track', 'status', 'where is my', 'my purchase'])) return orderStatus(user);
  if (/what size|which size|my size|\bfit\b|fits|sizing|i wear|runs (small|large|big)|size chart/i.test(t)) return sizeAdvice(t);
  const help = storeHelp(t);
  if (help) return help;
  return recommend(t);
}

async function askClaude(message, history, user) {
  const catalogue = products().map((p) => `${p._id}|${p.brand} ${p.name}|${p.category}|${p.color}|₹${p.price}|rating ${p.rating}|UK sizes in stock: ${p.sizes.filter((s) => s.stock > 0).map((s) => s.size).join(',') || 'none'}`).join('\n');
  const coupons = activeCoupons().map((c) => `${c.code}: ${c.description}`).join('\n');
  const order = user ? orderStatus(user).reply : 'Shopper is not logged in.';
  const system = `You are Pera, the friendly shopping assistant of Footloop, an Indian online store that sells only sneakers and sports shoes (sizes UK 6 to 11).
Answer in 1 to 4 short sentences, plain text, prices in ₹. Only recommend shoes from the catalogue below and never invent products, prices or policies.
Policies: free shipping over ₹2,999 (else ₹99); 15-day returns/exchanges; payment is a demo card (4242 4242 4242 4242).
Catalogue (id|name|category|colour|price|rating|sizes):\n${catalogue}\nActive coupons:\n${coupons}\nShopper's latest order: ${order}
Reply ONLY with JSON: {"reply": "...", "productIds": ["up to 3 ids from the catalogue, or empty"]}`;
  const msgs = [...history.slice(-6).map((h) => ({ role: h.role === 'user' ? 'user' : 'assistant', content: String(h.text).slice(0, 800) })), { role: 'user', content: message }];
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 400, system, messages: msgs }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = await res.json();
  const text = (data.content || []).map((c) => c.text || '').join('');
  const out = JSON.parse(text.match(/\{[\s\S]*\}/)[0]);
  const picks = (out.productIds || []).map((id) => db.byId('products', id)).filter((p) => p && p.isActive).slice(0, 3);
  return { reply: String(out.reply || '').slice(0, 1200), products: picks.map(card) };
}

async function answer(message, history = [], user = null) {
  const clean = String(message || '').slice(0, 500);
  if (aiEnabled()) {
    try {
      return { ...(await askClaude(clean, history, user)), source: 'ai' };
    } catch (err) {
      console.warn('Pera AI failed, using built-in answers:', err.message);
    }
  }
  return { ...rules(clean, user), source: 'rules' };
}

module.exports = { answer };
