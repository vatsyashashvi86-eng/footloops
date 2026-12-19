/**
 * Demo data: 24 shoes, 4 coupons, an admin, a shopper, and a few reviews.
 * Runs automatically when the database is empty. Run `npm run seed` to reset everything.
 */
const db = require('./db');
const { hashPassword } = require('./auth');
const shoes = require('./shoes');

const DEMO_ADMIN = { name: 'Footloop Admin', email: 'admin@footloop.com', password: 'Admin@123', role: 'admin' };
const DEMO_USER = { name: 'Demo Shopper', email: 'shopper@footloop.com', password: 'Shopper@123', role: 'user' };

const REVIEWERS = ['Aarav Mehta', 'Priya Sharma', 'Rohan Iyer', 'Sneha Kapoor'];

const REVIEWS = {
  'Air Zoom Pegasus 41': [
    [5, 'Super comfortable for my daily 5k. Cushioning is soft but still responsive.'],
    [4, 'Great shoe, but it runs small. I had to go half a size up. Quality feels premium.'],
    [5, 'Looks amazing in red and the grip is great even on wet roads in Mumbai monsoon.'],
    [4, 'Comfy and durable, worth the price if you run regularly.'],
  ],
  'Samba OG': [
    [5, 'Classic look, I get compliments every time. Fits true to size.'],
    [4, 'Stylish and well made, though a bit stiff for the first week.'],
    [3, 'Looks great but runs narrow for wide feet. Not very comfortable for long walks.'],
  ],
  'Gel-Kayano 31': [
    [5, 'Best stability shoe I have owned. My knee pain on long runs is gone, super comfortable.'],
    [5, 'Premium quality and very durable. Perfect fit.'],
    [4, 'A bit expensive but worth it. Great support all day.'],
  ],
};

const COUPONS = [
  { code: 'FIRST10', description: '10% off on orders above ₹1,999', type: 'percent', value: 10, minOrder: 1999, maxDiscount: null, expiresAt: null },
  { code: 'FLAT500', description: '₹500 off on orders above ₹4,999', type: 'flat', value: 500, minOrder: 4999, maxDiscount: null, expiresAt: null },
  { code: 'SPORTY15', description: '15% off (up to ₹2,000) on orders above ₹9,999', type: 'percent', value: 15, minOrder: 9999, maxDiscount: 2000, expiresAt: null },
  { code: 'DIWALI25', description: 'Expired festive offer', type: 'percent', value: 25, minOrder: 0, maxDiscount: null, expiresAt: '2025-11-15T00:00:00.000Z' },
];

async function seed() {
  const { refreshProductStats } = require('./api');
  db.reset();

  const mkUser = (u) => db.insert('users', { name: u.name, email: u.email, password: hashPassword(u.password), role: u.role });
  mkUser(DEMO_ADMIN);
  mkUser(DEMO_USER);
  const reviewers = REVIEWERS.map((name) =>
    mkUser({ name, email: name.split(' ')[0].toLowerCase() + '@example.com', password: 'Reviewer@123', role: 'user' })
  );

  // Insert shoes with a small time gap so "newest" sorting is stable
  const base = Date.now() - shoes.length * 60000;
  shoes.forEach((s, i) => {
    const p = db.insert('products', {
      mrp: null, color: '', features: [], ...s,
      rating: 0, numReviews: 0, aiSummary: { text: '', tags: [], basedOn: 0 }, isActive: true,
    });
    p.createdAt = new Date(base + i * 60000).toISOString();
  });

  COUPONS.forEach((c) => db.insert('coupons', { ...c, active: true }));

  for (const [shoeName, list] of Object.entries(REVIEWS)) {
    const product = db.findOne('products', (p) => p.name === shoeName);
    list.forEach(([rating, comment], i) => {
      const user = reviewers[i % reviewers.length];
      db.insert('orders', {
        user: user._id,
        items: [{ product: product._id, name: product.name, brand: product.brand, image: product.image, category: product.category, color: product.color, size: 9, qty: 1, price: product.price }],
        subtotal: product.price, discount: 0, shipping: 0, total: product.price, coupon: null,
        shippingAddress: { fullName: user.name, phone: '9876543210', line1: '12 MG Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
        payment: { method: 'Fake Card', last4: '4242', transactionId: 'FLSEED' + i, status: 'paid' },
        status: 'Delivered',
      });
      db.insert('reviews', { user: user._id, product: product._id, name: user.name, rating, comment });
    });
    await refreshProductStats(product);
  }

  db.saveNow();
  console.log(`Seeded ${db.all('products').length} shoes, ${COUPONS.length} coupons, ${db.all('users').length} users.`);
  console.log(`  Admin:   ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}`);
  console.log(`  Shopper: ${DEMO_USER.email} / ${DEMO_USER.password}`);
}

module.exports = { seed };

if (require.main === module) {
  db.load();
  seed().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
