# 👟 Footloop: Online store for sneakers and sports shoes

**Live URL:** https://footloops.onrender.com  
**GitHub:** https://github.com/vatsyashashvi86-eng/footloops

Footloop is a complete shoe store in **one Node.js app**. It has no database to set up, no API keys and no build step, so it runs with a single command.

| Login | Email | Password |
|---|---|---|
| Admin | `admin@footloop.com` | `Admin@123` |
| Shopper | `shopper@footloop.com` | `Shopper@123` |

Fake card for checkout: `4242 4242 4242 4242`, any future expiry (e.g. `12/30`), any CVV (e.g. `123`). Card `4000 0000 0000 0002` always declines.

---

## 🚀 Deploy in 5 minutes (Render, free)

**Step 1: Put the code on GitHub (no Git commands needed)**
1. Go to github.com → **+** (top right) → **New repository** → name it `footloop` → **Public** → **Create repository**.
2. On the next page, click **"uploading an existing file"**.
3. Open the unzipped `footloop` folder, select **everything inside it** (server.js, package.json, the `public`, `server` and `client` folders…), drag it onto the GitHub page and click **Commit changes**.

**Step 2: Deploy on Render**
1. Go to render.com and click **Get Started**. Sign up with your GitHub account.
2. Click **New +** → **Web Service** → choose your `footloop` repo → **Connect**.
3. Fill in only these:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** **Free**
4. Click **Deploy Web Service**. After about 2 minutes, the log shows `Footloop is running`.
5. Click the link at the top (`https://footloop-xxxx.onrender.com`). **That's your live URL.** ✅

There are no environment variables to set, and the demo shoes and logins are created automatically.

> ⏰ The free plan **sleeps after 15 minutes** with no visitors, and the first visit then takes about 50 seconds. Open your link a minute before your demo.
> 🔄 On the free plan the data **resets to the demo data** whenever the server restarts or sleeps, so orders placed earlier disappear. That's fine for a demo: place a fresh order while presenting.

---

## 💻 Run on your own computer

You only need **Node.js 18 or newer** (nodejs.org). Then run:

```bash
cd footloop
node server.js
```

Open **http://localhost:3000**. No `npm install` is needed to run the app.

- Reset the demo data: `npm run seed`
- Run the automatic API tests while the server is running: `npm test`

---

## 🧰 Tech stack

| Part | What | Why |
|---|---|---|
| Frontend | **React 19 + Tailwind CSS 4**, bundled with esbuild into `public/app.js` and `public/styles.css` | Already built, so the server just sends the files |
| Backend | **Node.js** built-in `http` module (REST API at `/api/...`) | No packages to install, nothing to break |
| Database | **JSON-file database** (`data/db.json`), created automatically | No account or setup. Admin → **Database** shows every table live |
| Auth | Passwords hashed with **scrypt**; login tokens are **JWT** (HMAC-SHA256); role `user`/`admin` stored in the DB | Built into Node |
| AI | Anthropic Claude API if `ANTHROPIC_API_KEY` is set, otherwise built-in rule-based logic | Works with or without a key |

## 📁 Folder structure

```
footloop/
├── server.js            ← start here: serves the website + API, creates the database
├── server/
│   ├── api.js           ← all API routes (products, cart, orders, coupons, reviews, admin)
│   ├── db.js            ← tiny JSON database (tables saved to data/db.json)
│   ├── auth.js          ← password hashing + login tokens
│   ├── ai.js            ← AI size helper, AI description, AI review summary
│   ├── assistant.js     ← Pera, the shopping assistant chat
│   ├── seed.js          ← demo data loader
│   └── shoes.js         ← the 24 demo shoes
├── client/src/          ← React source code (pages, components, router)
├── public/              ← built website (index.html, app.js, styles.css)
├── build.mjs            ← rebuilds public/ after you edit client/ (npm install && npm run build)
├── tests/api-test.js    ← 21 automatic checks of the brief's rules
└── render.yaml          ← optional one-click Render Blueprint
```

## 🗄️ Database tables

| Table | Stores | Connects to |
|---|---|---|
| `users` | name, email, hashed password, role (user/admin) | – |
| `products` | name, brand, price, MRP, image, description, features, category, **stock per size UK 6–11**, rating, AI summary | – |
| `carts` | one per user: items (product + size + qty), applied coupon | user → users, product → products |
| `orders` | items (price copied at purchase), totals, coupon, address, fake payment (last 4 digits only), status | user → users, product → products |
| `coupons` | code, % or ₹ off, minimum order, max discount, expiry, active | – |
| `reviews` | rating 1–5 + comment, one per buyer per shoe | user → users, product → products |

## ✅ Features

**Core (from the brief):** sign up and log in, a product list from the database, search plus filters for **brand, size (in stock only) and price range** (and category), product page, cart saved in the DB for each user, fake-payment checkout, order history, and an admin page to add and edit shoes with stock per size.

**Footloop rules:** every shoe has UK 6–11 with its own stock. A 0-stock size can't be added (blocked in the UI **and** on the server). Placing an order reduces stock for that size. 24 shoes from 5 brands (Nike, Adidas, Puma, New Balance, ASICS).

**Beyond the minimum:**
- 🔐 **Roles and private pages:** admin pages and actions check the role on the server. Cart, checkout and orders need a login. You can't open another user's order.
- 📍 **Use my location:** fills the city, state and pincode at checkout.
- 📏 **AI size helper** on the product page.
- ✍️ **AI product description** (60–80 words + 3 features) in the admin form, editable before saving.
- ⭐ **Reviews and ratings** (buyers only), average and count, plus an **AI "Customers say" summary** with tags once a shoe has 3+ reviews.
- 🎟️ **Coupons:** `FIRST10` (10% off above ₹1,999), `FLAT500`, `SPORTY15`, and `DIWALI25` (expired) with clear error messages. Admins can create and disable coupons.
- 📊 Admin dashboard (revenue, orders, low-stock alerts), order status updates (cancelling puts stock back), and a **live Database viewer** for showing the exact row that changed.
- 🎨 **Clean retail design:** premium, minimal, mobile-first UI with line icons, hover size previews and image-led categories.
- 💬 **Pera, the AI shopping assistant:** a chat button on every page. It recommends shoes by budget, sport, brand or size (with clickable shoe cards), answers questions about coupons, shipping, returns and payment, gives size advice, and shows a logged-in shopper their latest order status. It uses Claude when `ANTHROPIC_API_KEY` is set, otherwise built-in rules. It only reads data and never changes carts or orders.
- 🛍️ **Slide-in cart drawer** with a free-shipping progress bar, **♡ saved/wishlist** page, skeleton loading, and a **sticky "add to bag" bar** on phones.
- Declining test card, discount badges, "selling fast" stickers, related shoes, and "shop by vibe" / "what's your size?" shortcuts.

## 🧪 Test list

Checked with `npm test` (API) and an automated browser run of the full shopper and admin journey:

| # | Test | Result |
|---|---|---|
| 1 | New user signs up, filters UK 9, adds a shoe, pays with the fake card, sees the order in history | Pass |
| 2 | Stock for that size drops by 1 in the database (5 → 4) | Pass |
| 3 | Out-of-stock size can't be added to the cart (button disabled + API refuses) | Pass |
| 4 | Admin adds a new shoe and it appears in the store | Pass |
| 5 | Logged-out visitor opening `/cart` is sent to login | Pass |
| 6 | Shopper typing `/admin` is sent away ("admins only"); admin API refuses with 403 | Pass |
| 7 | User can't open another user's order by changing the id ("Order not found") | Pass |
| 8 | Expired coupon (`DIWALI25`) and wrong code (`NOPE`) show clear messages; `FIRST10` gives 10% off | Pass |
| 9 | Checkout with an empty cart is blocked | Pass |
| 10 | Declined test card (`4000 0000 0000 0002`) places no order | Pass |
| 11 | Only buyers can review a shoe | Pass |
| 12 | Signup ignores a "role: admin" sent from the form | Pass |

## 🔒 Secrets
There are no passwords or keys in the code. The login-token secret is created automatically on the server (or set `JWT_SECRET`). The optional `ANTHROPIC_API_KEY` goes only in Render → Environment, never in GitHub. Full card numbers are never stored.
