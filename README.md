# Cart Flow — Complete MERN E-Commerce Application

**“An End-to-End E-Commerce Application with Product Catalog, Cart, Checkout, Payment Integration & Admin Dashboard.”**

Cart Flow is a production-style full-stack MERN (MongoDB, Express.js, React, Node.js) web application built with a cohesive luxury editorial aesthetic, real database-backed APIs, server-side pricing calculations, CSRF-protected HTTP-only cookie authentication, Razorpay payment integration (with a clearly labelled Local Demonstration Mode fallback), and a role-based Admin Dashboard.

---

## Key Features

### Customer Storefront
- **Editorial Homepage (`/`)**: Announcement bar, sticky responsive navigation header with live bag count & search overlay, hero section, database-driven featured categories, trending pieces, new arrivals, best sellers, atelier promotional banner, service guarantees, client reflections (demo reviews clearly labelled), newsletter signup, and full footer.
- **Product Catalog (`/shop`, `/category/:slug`, `/search`)**: Grid/list toggle, live keyword search, category/brand/price-range/rating/availability filters, sorting (newest, best selling, price ascending/descending, highest rated), pagination, and URL query parameter persistence.
- **Product Details (`/product/:slug`)**: Multi-image gallery with enlarged lightbox zoom, SKU, variants (size/color) with per-variant stock validation, wishlist toggle, share link, delivery/return info, verified reviews form, and related products.
- **Wishlist (`/wishlist`)**: Persisted in MongoDB for signed-in users and `localStorage` for guests, synced seamlessly on login, with one-click Move to Bag.
- **Shopping Cart (`/cart`)**: Add/update/remove/clear with confirmation, guest-to-account cart synchronization on login, coupon application (`WELCOME10`, `ATELIER1000`, `SEASON15`), out-of-stock indicators, and **100% server-recalculated pricing** (subtotal, discount, shipping threshold, GST, total).
- **Authentication & Account (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/account`, `/account/addresses`)**: Bcrypt password hashing, HTTP-only SameSite cookies, double-submit CSRF tokens, expiring single-use SHA-256 reset tokens (with dev preview when SMTP is unconfigured), profile management, password updates, and saved address book.
- **Step-Based Checkout & Order Tracking (`/checkout`, `/checkout/success`, `/checkout/cancelled`, `/account/orders/:id`)**: 4-step flow (address, shipping method, review, payment), idempotency key duplicate-order protection, Razorpay test-mode verification & webhook support, clearly labelled Local Demo Payment Mode fallback, order snapshots, timeline tracking, and customer cancellation requests.
- **Informational Pages**: `/about`, `/contact` (backend-validated inbox), `/faq`, `/shipping-policy`, `/return-policy`, `/privacy-policy`, `/terms`, plus custom 404 page and React Error Boundary.

### Admin Management Console (`/admin`)
- Protected by both frontend `AdminRoute` and backend `authenticate + requireRole('admin')` middleware on every `/api/v1/admin/*` route.
- **Overview Dashboard**: Real MongoDB-aggregated KPIs (eligible revenue broken down into live vs demo, total orders, pending orders, customers, products, low-stock alerts), 30-day revenue area chart (Recharts), recent orders, and best-selling pieces.
- **Products & Images**: Full CRUD, variant management, SKU duplicate validation, local image upload (`multer` JPG/PNG/WEBP, 5 MB limit) or HTTPS URLs.
- **Categories**: Create, edit, and safely delete (blocks deletion while products remain attached).
- **Orders**: Filter/search, permitted state-transition enforcement (`pending_payment` → `confirmed` → `processing` → `packed` → `shipped` → `delivered`), tracking number & carrier updates. Payment statuses **cannot** be forged manually from a dropdown.
- **Customers, Coupons, Reviews & Settings**: Account suspension (invalidates active sessions), percentage/fixed coupon rules, review moderation with automatic rating recalculation, store settings, and admin audit log.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, React Router 7, Tailwind CSS 3, Lucide React, Axios, React Hook Form, Zod, Recharts, React Hot Toast |
| Backend | Node.js (>=20), Express 4, MongoDB, Mongoose 8, JWT, bcryptjs, Helmet, CORS, Express Rate Limit, Multer, Nodemailer, Razorpay SDK, Zod |
| Testing & Quality | ESLint 9, Vitest 2, Supertest, MongoDB Memory Server, React Testing Library |

---

## Project Structure

```text
cart-flow/
├── package.json            # Workspace scripts (dev, build, seed, lint, test)
├── .env.example            # Documented environment variable template
├── .gitignore
├── README.md
├── server/
│   ├── src/
│   │   ├── config/         # env validation, MongoDB connector, Razorpay client
│   │   ├── models/         # 12 Mongoose schemas with indexes & snapshots
│   │   ├── middleware/     # auth, CSRF, Zod validator, error handler, rate limits, multer
│   │   ├── validators/     # Zod request validation schemas
│   │   ├── services/       # pricingService, paymentService, orderService, emailService, tokenService
│   │   ├── controllers/    # Feature controllers (incl. adminController)
│   │   ├── routes/         # Versioned /api/v1 REST routes
│   │   ├── utils/          # AppError, asyncHandler, currency, sanitize, slugify, logger
│   │   ├── scripts/        # seed.js, seedAdmin.js, resetDevDb.js
│   │   ├── app.js          # Express app factory
│   │   └── server.js       # Entrypoint with graceful shutdown
│   └── tests/              # Supertest + Vitest + MongoDB Memory Server integration tests
└── client/
    ├── public/images/      # Local editorial hero, promo, and category photography
    └── src/
        ├── components/     # Reusable UI, layout, product, cart, and auth guard components
        ├── context/        # Auth, Cart, Wishlist, StoreSettings providers
        ├── hooks/          # useDebounce, usePageTitle
        ├── pages/          # All customer pages + 10 admin pages
        ├── services/       # Axios client with CSRF interceptor & typed endpoint helpers
        ├── utils/          # INR currency formatting, dates, localStorage helpers
        ├── validations/    # Zod client form schemas
        └── tests/          # Vitest + React Testing Library component tests
```

---

## Local Setup Instructions

### 1. Prerequisites
- **Node.js** `>= 20` and **npm** `>= 10`
- **MongoDB** (either a local MongoDB Community Server OR a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster — *or* set `USE_MEMORY_DB=true` in `server/.env` for an ephemeral zero-setup local demo)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `server/.env` and fill in your values:
```bash
cp .env.example server/.env
```
Minimum required variables:
- `MONGODB_URI` (e.g. `mongodb://127.0.0.1:27017/cartflow` or Atlas URI) — *or* `USE_MEMORY_DB=true` for ephemeral demos only.
- `JWT_SECRET` (random string, 32+ chars in production)
- `COOKIE_SECRET` (random string)
- `CLIENT_URL=http://localhost:5173`

Optional integrations:
- **Razorpay Test Mode**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **SMTP Email**: `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM`

> The backend validates required environment variables on startup and exits with a clear actionable message if any are missing. Never commit `.env` files.

### 4. Seed Demo Catalog & Create Admin Account
Seed 6 categories, 24 luxury products, 3 active coupons, store settings, and clearly labelled demo reviews (safe to re-run — no duplicates):
```bash
npm run seed
```

Create your administrator account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in `server/.env`:
```bash
npm run seed:admin
```

To reset development catalog/order data (asks for explicit `RESET` confirmation; disabled in production):
```bash
npm run db:reset
```

### 5. Run the Application
Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

Or run them separately:
```bash
npm run dev:server   # Backend API on http://localhost:5000
npm run dev:client   # Vite React App on http://localhost:5173
```

---

## Razorpay Test Mode & Local Demo Payment Mode

1. **Using Real Razorpay Test Mode**:
   - Sign in to the Razorpay Dashboard and switch to **Test Mode**.
   - Generate Key ID & Key Secret under *Settings → API Keys*.
   - Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` to `server/.env`.
   - Restart the server. Checkout will automatically open the official Razorpay Checkout modal, verify HMAC-SHA256 signatures on `POST /api/v1/payments/verify/razorpay`, and process idempotent webhooks at `POST /api/v1/payments/razorpay/webhook`.

2. **Local Demonstration Mode (No Keys Configured)**:
   - When Razorpay keys are absent in non-production environments, Cart Flow activates a clearly labelled **Local Demonstration Payment Mode**.
   - Orders use `paymentMode: "demo"` and `paymentStatus: "demo_paid"`, verified against a server-issued cryptographic nonce so the full order lifecycle, stock deduction, cart clearing, and admin dashboard analytics can be demonstrated honestly without pretending a real monetary charge occurred.

---

## Demo Coupons

| Code | Discount | Conditions |
|---|---|---|
| `WELCOME10` | 10% off (max ₹2,000) | Min. order ₹1,500 |
| `ATELIER1000` | Flat ₹1,000 off | Min. order ₹8,000 |
| `SEASON15` | 15% off (max ₹3,500) | Min. order ₹10,000 |

---

## Available Scripts & Testing

```bash
npm run lint          # ESLint across server & client
npm run test          # Run all backend (Supertest) & frontend (RTL) tests
npm run test:server   # Backend API integration tests (uses in-memory MongoDB)
npm run test:client   # Frontend component tests
npm run build         # Production Vite build (client/dist)
```

---

## Security & Remaining Production-Hardening Notes

Implemented protections:
- Password hashing via `bcryptjs` (cost 12 in production, 10 in dev/test).
- HTTP-only, SameSite=`lax` (`secure` in production) JWT cookies with `tokenVersion` revocation.
- Double-submit CSRF cookie + `X-CSRF-Token` verification on state-changing requests.
- Rate limiting on `/api/v1`, `/auth`, and form submission endpoints.
- Helmet security headers, narrow CORS origin allowlist, Mongo operator stripping, Zod input validation, and mass-assignment prevention.
- Strict server-side ownership checks and `requireRole('admin')` middleware on every admin endpoint.
- Timing-safe HMAC-SHA256 Razorpay signature and webhook verification, plus idempotent order finalization.

Recommended before live commercial deployment:
- Configure HTTPS termination and a managed reverse proxy (Nginx / Cloudflare).
- Move local `multer` image uploads to cloud object storage (e.g., S3 / Cloudinary).
- Enable a MongoDB replica set (Atlas provides this by default) so multi-document transactions execute natively instead of standalone compensating rollbacks.
- Configure production SMTP credentials and real Razorpay live keys + webhook endpoint.
- Upgrade `multer` to `2.x` when migrating away from `1.4.5-lts`.
- Add automated Playwright end-to-end tests in CI against a live staging environment.
