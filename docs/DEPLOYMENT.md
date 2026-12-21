# EventPilot — Deployment Guide

> **Note:** Do not deploy publicly without explicit project-team approval. Below is the complete free-tier deployment blueprint using **Vercel**, **Render**, and **MongoDB Atlas**.

## 1. Database — MongoDB Atlas (Free M0 Replica Set)

1. Create a free M0 cluster in MongoDB Atlas (replica set enabled by default — supports ACID transactions & GridFS).
2. Create a database user with strong random credentials (readWrite on `eventpilot`).
3. Configure Network Access allowlist (`0.0.0.0/0` only if required by dynamic Render IPs, or Render outbound IPs if available).
4. Copy the connection string: `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/eventpilot?retryWrites=true&w=majority`.

## 2. Backend — Render (Node.js Web Service)

1. Connect the GitHub repository to Render.
2. Set **Root Directory:** `server`
3. Set **Build Command:** `npm install && npm run build`
4. Set **Start Command:** `npm start`
5. Configure **Environment Variables** on Render:
   ```env
   NODE_ENV=production
   PORT=10000
   MONGODB_URI=<your-atlas-uri>
   USE_IN_MEMORY_DB=false
   JWT_ACCESS_SECRET=<64-hex-random-secret>
   JWT_REFRESH_SECRET=<64-hex-random-secret>
   QR_TOKEN_SECRET=<64-hex-random-secret>
   JWT_ACCESS_EXPIRES_IN=15m
   JWT_REFRESH_EXPIRES_DAYS=7
   ALLOWED_ORIGINS=https://<your-vercel-domain>.vercel.app
   COOKIE_SECURE=true
   COOKIE_SAME_SITE=none
   WAITLIST_SWEEP_INTERVAL_MS=60000
   ALLOW_DEMO_SEED=false
   ```
6. Verify health endpoint: `https://<your-render-service>.onrender.com/api/v1/health`

> **Render Cold Start Note:** Free-tier Render instances sleep after inactivity. EventPilot performs lazy `expireStaleOffers()` checks on registration and waitlist reads/writes so expired offers are immediately processed upon wake-up even before the next 60 s background sweep tick.

> **Poster Persistence Note:** Event posters are stored in MongoDB **GridFS**, so they survive Render restarts and redeploys automatically.

## 3. Frontend — Vercel (Vite Static App)

1. Import the same repository in Vercel.
2. Set **Root Directory:** `client`
3. Set **Framework Preset:** `Vite`
4. **Build Command:** `npm run build` | **Output Directory:** `dist`
5. Set **Environment Variable:**
   ```env
   VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1
   ```
6. Add `client/vercel.json` rewrite rule for SPA client-side routing if deploying directly:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```

## 4. Cross-Origin Cookies & CSRF Check

Because `*.vercel.app` and `*.onrender.com` are cross-site domains:
- Ensure `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`, and exact `ALLOWED_ORIGINS` (no trailing slash).
- Optional: attach custom subdomains under a shared apex domain (e.g., `app.example.com` + `api.example.com`) for first-party cookie reliability even under strict browser third-party cookie settings.
