# Deploying StudySprint on Render (Single Web Service)

StudySprint is configured to run as a **single Render Web Service**: the Express backend serves both the `/api/*` endpoints and the compiled React SPA (`dist/`) from the **same origin** in production.

---

## 1. Render Service Settings

Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repository (or deploy directly using [`render.yaml`](../render.yaml)):

| Setting | Value |
| --- | --- |
| **Runtime** | `Node` (Node.js 24 recommended via `NODE_VERSION` or `.node-version` if needed) |
| **Branch** | `main` |
| **Root Directory** | *(leave blank — repository root)* |
| **Build Command** | `npm ci --include=dev && npm --prefix server ci --include=dev && npm run build` |
| **Start Command** | `npm --prefix server start` |
| **Health Check Path** | `/api/health` |

> **Why `--include=dev` in Build Command?** Vite (`vite`) and TypeScript (`tsc`) are `devDependencies`. Using `--include=dev` ensures the production build succeeds even when `NODE_ENV=production` is already set during the build phase.

---

## 2. Required Environment Variables

Set these in **Render → Environment** (never commit real values to Git):

| Variable | Value / Source | Required |
| --- | --- | --- |
| `NODE_ENV` | `production` | Yes |
| `MONGODB_URI` | Your MongoDB Atlas connection string (`mongodb+srv://...`) | Yes |
| `SESSION_SECRET` | Cryptographically random string, **minimum 32 characters** (`generateValue: true` in `render.yaml`) | Yes |
| `CLIENT_URL` | Exact HTTPS URL of your Render service (e.g. `https://studysprint.onrender.com`, no trailing slash). Falls back to `RENDER_EXTERNAL_URL` if unset. | Recommended |
| `PORT` | Injected automatically by Render (defaults to `5000` locally) | Auto |

---

## 3. MongoDB Atlas Network Access

Because Render outbound IPs are dynamic on free/standard plans, allow connections from your Render service in **MongoDB Atlas → Network Access** (or use Render's static outbound IPs on paid plans). Always use a dedicated database user with least-privilege permissions (`readWrite` on the target database only).

---

## 4. Production Security Notes

- **Host & port binding:** Express binds explicitly to `0.0.0.0` using Render's injected `PORT` (defaults to `5000` locally).
- **Same-origin architecture:** The frontend calls relative `/api/*` paths, served by the same Express process as `dist/`. Zero cross-origin cookie workarounds are required.
- **Reverse proxy & HTTPS cookies:** In production (`NODE_ENV=production`), Express enables `trust proxy` (`1` hop) and `session({ proxy: true })`. Both `studyos.sid` (`HttpOnly`) and `studyos.csrf` use `Secure` and `SameSite=Lax` over HTTPS.
- **CSRF protection:** State-changing `/api` requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify both the allowed `Origin`/`Referer` header (against `CLIENT_URL`) and the double-submit + session-bound `X-CSRF-Token` header using constant-time comparison.
- **SPA refresh handling:** All `/api/*` routes are registered first (unknown `/api/*` paths return JSON `404`). Non-API `GET`/`HEAD` requests without a missing static file extension return `dist/index.html` with `Cache-Control: no-cache`, so React Router routes such as `/dashboard`, `/subjects/import`, and `/rooms/:id` work after browser refresh. Hashed Vite assets under `/assets/` are served with `Cache-Control: public, max-age=31536000, immutable`.
- **Helmet security headers:** Active in production (`x-powered-by` disabled, `nosniff`, `HSTS`, `frameguard`, `same-site` CORP). `contentSecurityPolicy` is currently disabled to avoid breaking PDF.js workers, Recharts inline styles, and Google Fonts without dedicated browser CSP testing.

---

## 5. Local Development (Unchanged)

Local development continues using Vite's dev proxy (`http://localhost:5173` → `http://localhost:5000`):

```bash
npm run dev
```
