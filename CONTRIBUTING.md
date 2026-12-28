# Contributing to StudySprint

Thank you for contributing to **StudySprint** (part of Script Winter of Code / SWOC)! This guide covers local setup, project architecture, coding conventions, testing, and pull request guidelines.

---

## 1. Before You Start

1. Browse open issues and comment on **one** available issue with a short outline of your approach. Wait for assignment before opening a PR.
2. Fork the repository and clone your fork locally.
3. Create a focused branch from the default branch:

```bash
git switch -c feat/short-description
# or fix/short-description, docs/short-description
```

4. Keep the `legacy/` directory untouched — it preserves the original StudySprint HTML/CSS/JS prototype.

---

## 2. Architecture Overview

StudySprint is a full-stack TypeScript monorepo with a React frontend at the repository root and an Express/MongoDB backend inside `server/`.

| Layer | Technologies | Key directories |
| --- | --- | --- |
| **Frontend** | React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router 7, Lucide React, Recharts 3, Framer Motion 12, PDF.js (`pdfjs-dist`) | `src/pages/`, `src/components/`, `src/context/`, `src/hooks/`, `src/services/`, `src/utils/`, `src/types/`, `src/config/` |
| **Backend** | Node.js 20+, Express 4, TypeScript, MongoDB, Mongoose 8, Zod, Argon2id, `express-session` + `connect-mongo`, Helmet, CORS, `express-rate-limit` | `server/src/config/`, `controllers/`, `middleware/`, `models/`, `routes/`, `services/`, `validators/`, `utils/`, `types/` |
| **Tests** | Vitest, Supertest, `mongodb-memory-server` (isolated in-memory DB) | `server/tests/` |

---

## 3. Local Setup & Installation

### Prerequisites
- **Node.js** 20+ and **npm** 10+
- **MongoDB** (local MongoDB Community Server on `mongodb://127.0.0.1:27017` or a MongoDB Atlas free-tier cluster)

### Install dependencies

```bash
npm install
npm --prefix server install
```

### Configure environment variables

Copy the example environment file to `server/.env` and set your own local values:

```bash
# macOS / Linux
cp server/.env.example server/.env

# Windows PowerShell
Copy-Item server\.env.example server\.env
```

Generate a strong session secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

> **Never commit `server/.env`, database URIs, passwords, or session secrets.** `.gitignore` excludes all `.env` files while keeping `server/.env.example`.

---

## 4. Development Workflow

Run both frontend (`http://localhost:5173`) and backend (`http://localhost:5000`) together:

```bash
npm run dev
```

Or start each process separately:

```bash
npm run dev:client   # Vite dev server (proxies /api -> http://localhost:5000)
npm run dev:server   # Express API with tsx watch
```

Use consistent origins (`http://localhost:5173` matching `CLIENT_URL` in `server/.env`) to avoid CORS/CSRF mismatches.

---

## 5. Coding Conventions

- **Strict TypeScript:** Avoid `any`, keep exported APIs and DTOs explicitly typed, and fix unused variables/imports.
- **Light-mode baseline & CSS variables:** StudySprint currently ships in **light mode only** (`color-scheme: light`). Reuse the `:root` CSS variables in `src/styles/index.css` so dark mode can be implemented cleanly in a dedicated issue.
- **Centralized config:** Place shared public constants (such as the repository URL) in `src/config/site.ts` instead of duplicating literals across components.
- **Safe date handling:** Use helpers in `src/utils/date.ts` (`formatShortDate`, `daysUntil`, `toLocalDateKey`, `relativeDateFromNow`) so date-only strings (`YYYY-MM-DD`) never shift across timezones or DST transitions.
- **Security & validation:**
  - Validate every API request body with strict Zod schemas.
  - Protect private routes with `requireAuth` and verify resource ownership (`ownerId` / room membership) on the backend.
  - Keep CSRF protection (`X-CSRF-Token` + `studyos.csrf` cookie + allowed `Origin`) enabled on state-changing routes.
  - Never render untrusted HTML (`dangerouslySetInnerHTML`) or store auth tokens in `localStorage`.
  - Keep Guest Mode / browser-only data isolated from authenticated accounts.
- **Real data only:** Do not add fake testimonials, fabricated statistics, or hardcoded user syllabi. Place any real test PDFs outside the repository.
- **UI accessibility:** Use semantic HTML, visible focus states, Lucide React icons (no emojis as UI icons), and responsive layouts from `320px` to `1920px`.

---

## 6. Testing & Verification Commands

Run all checks before opening a pull request:

```bash
npm run typecheck   # Strict TypeScript checks (frontend, node config, server)
npm test            # Vitest + Supertest suite using an isolated in-memory MongoDB
npm run build       # Production builds for both frontend (dist/) and backend (server/dist/)
```

All integration tests run against `mongodb-memory-server`, so they never touch your development or production database.

---

## 7. Pull Request Guidelines

- Keep each PR focused on a single issue or logical change.
- Include in your PR description:
  - `Closes #<issue-number>`
  - A concise summary of what changed and why
  - Steps taken to test (including `typecheck`, `test`, and `build` output)
  - Screenshots for visual/UI changes (desktop and mobile widths)
- Use synthetic/sample data only — never upload personal university files, real credentials, or `.env` snapshots.
- Address review feedback with follow-up commits on the same branch.
- If you get stuck, ask for help in the linked issue with clear reproduction steps and error messages.
