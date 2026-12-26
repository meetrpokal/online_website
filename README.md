# Aarohi Jewels — Artificial Jewellery E-Commerce Platform

Full-stack MERN e-commerce platform for an Indian artificial jewellery reselling business, featuring a luxury Blush Pink, Ivory & Champagne Gold storefront, customer authentication, MongoDB-backed catalogue/cart/wishlist, Gujarat-scoped checkout, Razorpay payment verification & webhooks, Shiprocket shipping & tracking, and a role-protected Admin Dashboard.

## Technology Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router DOM 7, Axios, Lucide React
- **Backend:** Node.js, Express 5, MongoDB Atlas (Mongoose 9), bcryptjs, JWT, express-rate-limit, Multer
- **External Integrations (optional env-gated):**
  - **Cloudinary** — product image hosting
  - **Razorpay** — online checkout, HMAC SHA256 verification & webhooks (start in **Test Mode**)
  - **Shiprocket** — serviceability, shipment creation, AWB, pickup & tracking webhooks

## Architecture

```text
Customer Browser / Mobile
        │
        ▼
  React + Vite (Vercel)
   ├── Public Storefront (lazy-loaded routes)
   ├── AuthContext (JWT, rememberMe, 401 expiry handling)
   ├── StoreContext (guest localStorage + MongoDB merge/sync)
   └── Admin Console (/admin/*, role-protected)
        │  Axios (VITE_API_BASE_URL)
        ▼
  Express 5 REST API (Render)
   ├── Security headers, CORS allowlist, body sanitization, rate limits
   ├── /api/health, /api/auth, /api/products, /api/cart, /api/wishlist
   ├── /api/addresses, /api/orders, /api/payments, /api/shipping
   └── /api/admin/* (JWT + role === 'admin')
        │
        ├── MongoDB Atlas (Users, Products, Carts, Wishlists, Addresses, Orders, StockMovements, WebhookEvents)
        ├── Cloudinary (optional image uploads)
        ├── Razorpay API & Webhooks (optional test/live payments)
        └── Shiprocket API v2 & Webhooks (optional courier fulfilment)
```

## Folder Structure

```text
.
├── backend/
│   ├── config/          # db.js, storePolicy.js, cloudinary.js, razorpay.js
│   ├── controllers/     # auth, product, cart, wishlist, address, order, payment, shipping, admin
│   ├── data/            # legacy reference catalog (superseded by MongoDB Product)
│   ├── middleware/      # authMiddleware, errorHandler, rateLimiters, security
│   ├── models/          # User, Product, Cart, Wishlist, Address, Order, StockMovement, WebhookEvent
│   ├── routes/          # Express routers mounted under /api
│   ├── scripts/         # seedProducts.js, seedAdmin.js
│   ├── services/        # shiprocketService.js
│   ├── utils/           # validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/images/   # Local jewellery SVG artworks served by Vite
│   ├── src/
│   │   ├── assets/
│   │   ├── components/  # Navbar, Logo, ProductCard, AddressForm, Footer, etc.
│   │   ├── context/     # AuthContext, StoreContext
│   │   ├── data/        # catalog.js, products.js, storeConfig.js
│   │   ├── layouts/     # MainLayout, AdminLayout
│   │   ├── pages/       # Customer storefront + admin/ console pages
│   │   ├── routes/      # AppRoutes (lazy loaded), ProtectedRoute
│   │   ├── services/    # api, auth, product, cart, wishlist, address, order, payment, shipping, admin
│   │   └── utils/       # cartStorage.js, loadRazorpay.js
│   ├── .env.example
│   ├── index.html
│   ├── vercel.json
│   └── vite.config.js
├── render.yaml          # Render Blueprint for backend deployment
├── .gitignore
├── package.json
└── README.md
```

## Local Setup

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Configure environment files:**
   - Copy `backend/.env.example` → `backend/.env` and set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL=http://localhost:5173`.
   - Copy `frontend/.env.example` → `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api`).
3. **Seed initial jewellery products (idempotent):**
   ```bash
   npm --prefix backend run seed:products
   ```
4. **Create initial Admin account (no public admin signup):**
   Set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_MOBILE` (10-digit Indian), and `ADMIN_PASSWORD` (8+ chars) locally in `backend/.env`, then run:
   ```bash
   npm --prefix backend run seed:admin
   ```
5. **Start servers independently:**
   ```bash
   npm run dev:backend   # http://localhost:5000 (health: GET /api/health)
   npm run dev:frontend  # http://localhost:5173
   ```

## External Services Setup

### Cloudinary (Product Images)
Add locally in `backend/.env`:
```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```
When unset, `GET /api/admin/uploads/status` reports `configured: false` and uploads safely return `503`.

### Razorpay (Start in Test Mode)
Add test-mode keys (`rzp_test_...`) in `backend/.env`:
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_test_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```
Webhook endpoint: `POST https://<your-backend>/api/payments/webhook`  
Subscribe to: `payment.captured`, `payment.failed`, `refund.created`, `refund.processed`.

### Shiprocket
Add actual credentials and jewellery box dimensions in `backend/.env`:
```env
SHIPROCKET_EMAIL=your_api_user_email
SHIPROCKET_PASSWORD=your_api_user_password
SHIPROCKET_API_BASE_URL=https://apiv2.shiprocket.in/v1/external
SHIPROCKET_PICKUP_LOCATION=ExactPickupLocationName
SHIPROCKET_PICKUP_PINCODE=380009
SHIPROCKET_PACKAGE_LENGTH_CM=...
SHIPROCKET_PACKAGE_BREADTH_CM=...
SHIPROCKET_PACKAGE_HEIGHT_CM=...
SHIPROCKET_PACKAGE_WEIGHT_KG=...
SHIPROCKET_WEBHOOK_TOKEN=your_random_webhook_token
```
Webhook endpoint: `POST https://<your-backend>/api/shipping/webhook` (token header `x-api-key`).

## Deployment

### Backend on Render
1. Push repository to GitHub (verify `.env` files are ignored by Git).
2. In **Render → New → Blueprint**, select this repo (`render.yaml` is pre-configured with `rootDir: backend`, `buildCommand: npm ci`, `startCommand: npm start`, `healthCheckPath: /api/health`).
3. Populate all `sync: false` environment variables in Render Dashboard (`CLIENT_URL` = your Vercel URL, e.g. `https://your-store.vercel.app`).
4. Verify `GET https://<your-render-url>/api/health` returns `"database": "connected"`.

### Frontend on Vercel
1. In **Vercel → Add New Project**, import this repo.
2. Set **Root Directory** to `frontend`.
3. Framework preset: **Vite** (`npm run build`, output `dist`). `frontend/vercel.json` handles SPA rewrites and security headers.
4. Set environment variable: `VITE_API_BASE_URL=https://<your-render-url>/api`.
5. Deploy, then copy the live Vercel URL back into Render's `CLIENT_URL` (comma-separate if keeping custom domain + `.vercel.app`).

### Custom Domain Setup
1. **Frontend domain (`yourdomain.com` / `www.yourdomain.com`):** Add in **Vercel → Project Settings → Domains** and create the DNS `A` / `CNAME` records Vercel shows.
2. **Backend subdomain (`api.yourdomain.com`):** Add in **Render → Service Settings → Custom Domains** and add the `CNAME` record pointing to `<service>.onrender.com`.
3. Update `CLIENT_URL` on Render (`https://yourdomain.com,https://www.yourdomain.com`) and `VITE_API_BASE_URL` on Vercel (`https://api.yourdomain.com/api`), then redeploy.
4. Update Razorpay & Shiprocket webhook URLs to `https://api.yourdomain.com/api/...`.

## Troubleshooting

- **MongoDB `Protocol and host list are required`:** Password in `MONGODB_URI` likely contains unencoded `@` (`%40`) or `#` (`%23`). URL-encode special characters in password only.
- **CORS blocked (`403`):** Add exact frontend origin (including `https://`, no trailing slash) to `CLIENT_URL` in backend env.
- **Razorpay/Shiprocket/Cloudinary returns `503`:** Expected until real credentials are configured in `backend/.env`.
- **Order payment stuck `pending`:** Verify Razorpay webhook URL and `RAZORPAY_WEBHOOK_SECRET`, or use **Retry Payment** on `/orders/:id`.
