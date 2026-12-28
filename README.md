# StudySprint

**Your entire academic life, organized.**

StudySprint is an open-source collaborative academic productivity platform designed for university students to manage subjects, syllabus revision, tasks, notes, examinations, study sessions, and academic progress in one calm workspace.

Built for **Script Winter of Code (SWOC)**, evolved from the original **StudySprint** prototype (preserved intact inside [`legacy/`](./legacy/)).

---

## Current Status

| Layer | Status | Details |
| --- | --- | --- |
| **Landing Page & Workspace UI (Phase 1)** | Available | React 19, TypeScript, Vite 6, Tailwind CSS v4, clean light-mode design system, Recharts snapshot analytics |
| **Revision Tracker** | Available (local-only) | Add, complete, filter, delete with confirmation, progress ring, character countdown |
| **Backend API, MongoDB & Auth (Phase 2)** | Available | Express, TypeScript, Mongoose, Argon2id hashing, HttpOnly cookie sessions backed by MongoDB, CSRF protection, rate limiting |
| **Profile Management** | Database-backed | View and edit name, university, course, semester stored in MongoDB |
| **Subjects & Smart Syllabus Analyzer (Phase 3+)** | Available | Full CRUD, browser-side PDF.js layout-aware extraction (10 MB max, scanned PDF warning, reading-order sorting & per-page font prominence), multi-subject hierarchical parser (`Subject → Unit → Main Topic → Original Description + Subtopics`), collapsible review preview with side-by-side PDF viewer, bulk import with conflict resolution (`Skip` / `Copy` / `Replace`), unit/topic status tracker (`Not Started`, `In Progress`, `Completed`, `Needs Revision`), MongoDB-backed with Guest Mode support |
| **Study Rooms & Collaboration (Phase 4)** | Available | Create/join rooms with cryptographic invite codes, OWNER/MEMBER RBAC, shared syllabus copy with individual + group progress, Kanban task board (status selector, filters, deadlines, overdue alerts), resource link library (http/https only), member management, sanitized server-generated activity feed |
| **Personal Tasks, Exams, Notes & Focus Timer (Phase 5)** | Available | MongoDB-backed personal tasks (`All`/`Today`/`Upcoming`/`Overdue`/`Completed`/`Assigned to Me` linked live to Study Rooms), examinations with local-date countdowns & real syllabus-unit preparation progress, private plain-text notes (tags, pinning, grid/list, unsaved warnings), timestamp-based Pomodoro timer (deduplicated focus sessions), real analytics with lazy-loaded Recharts/PDF.js bundles |
| **Resources Library (Personal)** | Future SWOC | Collaborative room resources are live in Study Rooms; personal resource library planned |

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the MongoDB schema and entity relationship diagram, and [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for single-service Render deployment instructions.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router 7, Lucide React, Recharts 3, Framer Motion 12
- **Backend:** Node.js, Express 4, TypeScript, MongoDB, Mongoose 9, Zod 4, Argon2id (`argon2`), `express-session` + `connect-mongo`, Helmet, CORS, `express-rate-limit`
- **Testing:** Vitest, Supertest, `mongodb-memory-server` (isolated temporary test DB)

---

## Prerequisites

- **Node.js** 20+ (tested on v24.19.0)
- **npm** 10+
- **MongoDB** (either a local MongoDB Community Server running on `mongodb://127.0.0.1:27017` or a free MongoDB Atlas connection string)

---

## Installation

### 1. Install frontend & root dependencies

```bash
npm install
```

### 2. Install backend dependencies

```bash
cd server
npm install
cd ..
```

### 3. Configure environment variables

Copy the example environment file and configure your MongoDB URI and session secret:

```bash
cp server/.env.example server/.env
```

On Windows PowerShell:

```powershell
Copy-Item server\.env.example server\.env
```

Edit `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/studyos
SESSION_SECRET=replace-with-a-strong-random-string-at-least-32-chars
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Generate a strong secret using Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

> **Security:** Never commit `server/.env` or paste credentials into issues/PRs. `.gitignore` excludes all `.env` files while keeping `server/.env.example`.

---

## Running Locally

Start both frontend (`http://localhost:5173`) and backend (`http://localhost:5000`) together:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev:client   # Vite dev server (proxies /api -> http://localhost:5000)
npm run dev:server   # Express API with tsx watch
```

### Other Useful Scripts

```bash
npm run build        # Build both frontend (dist/) and backend (server/dist/)
npm run build:client # Type-check & build frontend
npm run build:server # Compile backend TypeScript
npm run typecheck    # Strict TypeScript checks for frontend & backend
npm run test         # Run backend integration tests on an isolated in-memory MongoDB
```

---

## API Endpoints

All state-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) require a valid CSRF token via the `X-CSRF-Token` header obtained from `GET /api/auth/csrf` (or returned from login/register/me), matching the `studyos.csrf` cookie and allowed `Origin`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MongoDB connection status (never exposes credentials) |
| `GET` | `/api/auth/csrf` | Public | Issue a CSRF token and set the `studyos.csrf` cookie |
| `POST` | `/api/auth/register` | Public | Create user account (`name`, `email`, `password`), hash with Argon2id, start session |
| `POST` | `/api/auth/login` | Public | Verify credentials, regenerate session ID, set HttpOnly cookie |
| `POST` | `/api/auth/logout` | Session | Destroy MongoDB session and clear session/CSRF cookies |
| `GET` | `/api/auth/me` | Required | Restore current authenticated user & CSRF token |
| `GET` | `/api/users/profile` | Required | Fetch authenticated user's safe profile |
| `PATCH` | `/api/users/profile` | Required + CSRF | Update `name`, `university`, `course`, `semester`, or `avatar` (strict Zod schema) |
| `GET` | `/api/subjects` | Required | List user's subjects (supports `?search=` and `?semester=`) |
| `POST` | `/api/subjects/import` | Required + CSRF | Bulk multi-subject import with conflict detection (`skip`, `copy`, `replace` preserving completed topics) |
| `POST` | `/api/subjects` | Required + CSRF | Create subject with optional parsed units/topics (`409` on duplicate unless confirmed) |
| `GET` | `/api/subjects/:id` | Required | Fetch single owned subject with computed progress |
| `PATCH` | `/api/subjects/:id` | Required + CSRF | Update subject metadata (`name`, `code`, `semester`, `color`, `description`) |
| `DELETE` | `/api/subjects/:id` | Required + CSRF | Delete owned subject and all nested units/topics |
| `POST` / `PATCH` / `DELETE` | `/api/subjects/:id/units[/:unitId]` | Required + CSRF | Add, rename, or delete units inside an owned subject |
| `POST` / `PATCH` / `DELETE` | `/api/subjects/:id/units/:unitId/topics[/:topicId]` | Required + CSRF | Add, rename, change status (`not_started` / `in_progress` / `completed` / `needs_revision`), or delete topics |
| `PATCH` | `/api/subjects/:id/units/:unitId/reorder-topics` | Required + CSRF | Persist reordered topic IDs inside a unit |
| `GET` | `/api/rooms/summary/dashboard` | Required | Caller's rooms, assigned tasks, deadlines, and recent collaborative activity |
| `GET` / `POST` | `/api/rooms` | Required (+CSRF on POST) | List caller's rooms or create a new private room (creator = `OWNER`) |
| `POST` | `/api/rooms/join` | Required + CSRF + Rate limit | Join a room using a valid, non-expired invite code |
| `GET` / `PATCH` / `DELETE` | `/api/rooms/:roomId` | Member / Owner | View room details (invite code only for `OWNER`), update, or cascade-delete |
| `POST` | `/api/rooms/:roomId/leave` | Member | Leave room (owners must delete room first) |
| `POST` | `/api/rooms/:roomId/regenerate-code` | Owner + CSRF | Rotate invite code and invalidate previous code |
| `GET` / `DELETE` | `/api/rooms/:roomId/members[/:memberId]` | Member / Owner | List members or remove a member (unassigns pending tasks) |
| `GET` / `POST` | `/api/rooms/:roomId/syllabus[/share]` | Member / Owner | View individual + group progress or share a decoupled copy of a personal subject |
| `PATCH` | `/api/rooms/:roomId/syllabus/topics/:topicId/progress` | Member + CSRF | Update caller's personal status on a shared syllabus topic |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/rooms/:roomId/tasks[/:taskId]` | Member / Owner | Collaborative tasks & Kanban board (members update status on own assigned tasks) |
| `GET` / `POST` / `DELETE` | `/api/rooms/:roomId/resources[/:resourceId]` | Member / Owner | Share/filter safe `http`/`https` resource links (delete own or owner moderation) |
| `GET` | `/api/rooms/:roomId/activity` | Member | Server-generated room activity log (never exposes invite codes or secrets) |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/tasks[/:id]` | Required (+CSRF) | Personal task CRUD with `view`, `subjectId`, `priority`, `status`, `search`, `sort` |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/exams[/:id]` | Required (+CSRF) | Examination CRUD with local-date countdown & syllabus-unit preparation % |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/notes[/:id]` | Required (+CSRF) | Private note CRUD with subject/unit/topic links, tags, pinning, search |
| `GET` / `POST` | `/api/focus/sessions` | Required (+CSRF) | Timestamp-based focus sessions deduplicated via `clientSessionId` |
| `GET` | `/api/analytics/summary` | Required | Real aggregated syllabus, task, focus-time, and exam-prep analytics |

---

## Future Contribution Opportunities (SWOC)

Reserved for open-source contributors after Phase 4:

- Real-time synchronization using Socket.IO
- Group discussion chat
- Video conferencing integration
- AI-generated collaborative study plans
- Advanced role hierarchy (moderators, ownership transfer)
- Drag-and-drop Kanban task board reordering
- Cloud file storage for PDFs and attachments
- Push / email notifications
- Attendance tracking
- Achievement badges and study streaks

### Authentication & Isolation Workflow

1. Frontend calls `GET /api/auth/me` with `credentials: 'include'` on boot to restore cookie-backed sessions.
2. No authentication tokens are ever stored in `localStorage`.
3. Passwords are hashed with **Argon2id** and `passwordHash` is excluded from queries and responses.
4. On login/registration, the Express session ID is regenerated to prevent session fixation.
5. Local workspace data is scoped strictly by account ID (`studyos.data.v1.user_<id>`). Guest Mode (`studyos.data.v1` + non-destructive migration of `studySprint.v1`) stays separate and is never auto-associated with a new account.

---

## Project Structure

```text
├── docs/ARCHITECTURE.md    # Proposed MongoDB entity relationships for Phase 3+
├── legacy/                 # Original StudySprint HTML/CSS/JS app (preserved)
├── public/                 # Static frontend assets
├── server/                 # Node.js + Express + TypeScript + MongoDB backend
│   ├── src/
│   │   ├── config/         # Zod env validation & Mongoose connection
│   │   ├── controllers/    # Auth & user route handlers
│   │   ├── middleware/     # Auth guard, CSRF check, validation, error handler
│   │   ├── models/         # Mongoose models (User, Subject, Room, Task, Exam, Note, FocusSession)
│   │   ├── routes/         # Express routers with rate limiting
│   │   ├── services/       # Argon2id auth & profile business logic
│   │   ├── types/          # SafeUser & express-session augmentation
│   │   ├── utils/          # Cookie options, CSRF tokens, AppError
│   │   ├── validators/     # Strict Zod request schemas
│   │   ├── app.ts          # Express app factory
│   │   └── server.ts       # Entrypoint with graceful shutdown
│   ├── tests/              # Vitest + Supertest integration tests
│   └── .env.example        # Environment variable template
├── src/                    # React + TypeScript + Tailwind frontend
│   ├── components/auth/    # ProtectedRoute, GuestRoute, AuthLayout
│   ├── components/subjects/# SyllabusPreview, PdfPagePreview, ImportConflictModal
│   ├── context/            # AuthContext, StudyContext, SubjectContext, ToastContext
│   ├── pages/              # Landing, Login, Register, Profile, Dashboard, etc.
│   ├── types/              # Subject, SyllabusDocument, Room, Productivity types
│   ├── utils/              # pdfExtractor, syllabusParser, formatting helpers
│   └── services/           # api.ts, authService.ts, subjectService.ts, scoped storage.ts
├── .github/                # PR template & GitHub Actions CI workflow
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── ISSUES.md
├── LICENSE
└── SECURITY.md
```

---

## Deploying on Render (Single Web Service)

StudySprint runs as a single Node.js web service on Render: Express binds to `0.0.0.0:$PORT`, serves the built React app from `dist/` with React Router SPA fallback, and serves all `/api/*` routes from the same origin.

| Setting | Value |
| --- | --- |
| **Runtime** | `Node` |
| **Branch** | `main` |
| **Root Directory** | *(blank — repository root)* |
| **Build Command** | `npm ci --include=dev && npm --prefix server ci --include=dev && npm run build` |
| **Start Command** | `npm --prefix server start` |
| **Health Check Path** | `/api/health` |

Set these environment variables in **Render → Environment** (or deploy via [`render.yaml`](./render.yaml)):

- `NODE_ENV=production`
- `MONGODB_URI` *(MongoDB Atlas connection string)*
- `SESSION_SECRET` *(cryptographically random string, 32+ characters)*
- `CLIENT_URL` *(exact HTTPS service URL with no trailing slash; falls back to `RENDER_EXTERNAL_URL` if unset)*
- `PORT` *(injected automatically by Render)*

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for reverse-proxy cookie/CSRF details, MongoDB Atlas network access notes, and caching headers.

---

## Troubleshooting

- **Backend exits with `Could not connect to MongoDB`:** Start local MongoDB (`mongod` / Windows service) or update `MONGODB_URI` in `server/.env` with your MongoDB Atlas URI.
- **`Invalid server environment configuration`:** Ensure `server/.env` exists and `SESSION_SECRET` is at least 16 characters (32+ in production).
- **CORS or CSRF errors in development:** Open the frontend at `http://localhost:5173` (matching `CLIENT_URL` in `server/.env`) rather than mixing `localhost` and `127.0.0.1`.
- **Guest Mode topics missing after signing in:** By design, guest/local topics are isolated from authenticated accounts so one user never sees another user's local data. Sign out or use Guest Mode to view local `studySprint.v1` data.

---

## Contributing & License

Read [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md), [`SECURITY.md`](./SECURITY.md), and [`ISSUES.md`](./ISSUES.md) before opening a pull request. Licensed under the [MIT License](./LICENSE).
