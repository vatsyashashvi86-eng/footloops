# CLAUDE.md: project rules for Footloop

## What this is
Footloop is an online store selling only sneakers and sports shoes. One Node.js app:
- `server.js` serves the API (`/api/*`) and the prebuilt React site (`public/`).
- `server/db.js` is a JSON-file database (`data/db.json`), auto-seeded when empty.
- `client/src/` is the React 19 + Tailwind 4 source. `npm run build` rebuilds `public/app.js` and `public/styles.css`.
- Runtime has **zero npm dependencies**. Keep it that way, so deploy stays `node server.js`.

## Business rules (never break these)
- Every shoe has sizes UK 6–11, each with its own stock (`product.sizes`).
- A size with 0 stock can't be added to the cart. Enforce this on the **server**.
- Placing an order reduces stock for that size. No `await` between checking and reducing stock.
- Roles are `user` and `admin`, stored in the DB. Admin routes use `protect, adminOnly`. Signup always creates a `user`.
- Cart, checkout and orders require login. Users only see their own orders (404 otherwise).
- Payment is fake: store only the last 4 digits.
- Prices are in INR (₹).

## Conventions
- API routes live in `server/api.js` via `route(method, path, ...handlers)`. Throw `HttpError(status, 'plain English message')`.
- Frontend uses the small router in `client/src/lib/router.jsx` (same names as React Router) and `api()` from `client/src/lib/api.js`.
- Every AI feature in `server/ai.js` must have a non-AI fallback.
- After changing the API, run `npm test`. After changing `client/`, run `npm run build` and commit `public/`.

## Secrets
Never commit `data/`, `.env` or API keys.
