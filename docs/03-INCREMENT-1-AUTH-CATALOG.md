# 03 — Increment 1: Database Setup, Authentication, RBAC & Public Catalog

## 1. Increment Goal & Exit Criteria

By the end of **Increment 1**, the platform must have:
1. A bootable Node.js + Express backend connected to PostgreSQL (`pg`) that automatically creates all 8 tables and seeds demo accounts + 2 `APPROVED` courses + 1 `PENDING` course on startup.
2. Working JWT Authentication (`register`, `login`, `me`) with `bcryptjs` password hashing, active-user enforcement (`is_active = TRUE`), and public registration restricted strictly to `STUDENT` and `INSTRUCTOR`.
3. Reusable RBAC middleware (`verifyToken`, `requireRole`).
4. Public catalog endpoints returning **only `APPROVED` courses**, supporting keyword search (`search`) and category filtering (`category`).
5. Responsive Vercel-ready frontend pages (`index.html`, `login.html`, `register.html`, `course.html`) wired via `js/config.js` (`API_BASE_URL`) and `js/api.js`.

---

## 2. Backend Implementation Checklist

### Step 1.1 — Project Initialization & Configuration
- [ ] Create `backend/package.json` with dependencies: `express`, `pg`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv` (and `nodemon` as `devDependency`). Do **not** install npm `crypto`—use Node's built-in `crypto`.
- [ ] Create `backend/.env.example`:
  ```env
  PORT=5000
  NODE_ENV=development
  DATABASE_URL=postgresql://postgres:password@localhost:5432/coursehub
  JWT_SECRET=replace_with_a_strong_64_char_random_secret
  JWT_EXPIRES_IN=7d
  CORS_ORIGIN=http://localhost:5500,http://127.0.0.1:5500
  ```
- [ ] Create `backend/config/env.js`: validates required env vars (`DATABASE_URL`, `JWT_SECRET`) on boot and fails fast with a clear error if missing.

### Step 1.2 — Database Pool, Schema & Auto-Seeder
- [ ] Create `backend/db/pool.js`:
  - Initializes `new Pool({ connectionString: env.DATABASE_URL, ssl: ... })`.
  - Enables `ssl: { rejectUnauthorized: false }` automatically when connecting to Supabase/cloud PostgreSQL (`NODE_ENV === 'production'` or `DATABASE_URL` contains `supabase.co`/`render.com`).
- [ ] Create `backend/db/schema.sql`: copy the exact idempotent 8-table DDL from [`02-DATABASE-DESIGN.md`](./02-DATABASE-DESIGN.md).
- [ ] Create `backend/db/seed.js`:
  - Checks `SELECT COUNT(*)::int AS count FROM users`.
  - Only seeds when `count === 0` inside a SQL transaction (`BEGIN` / `COMMIT` / `ROLLBACK`).
  - Inserts `admin@coursehub.com`, `instructor@coursehub.com`, `student@coursehub.com`, plus 2 `APPROVED` courses (3 lessons & 5-question quiz each) and 1 `PENDING` course (2 lessons & 3-question quiz) using verified embeddable YouTube URLs and valid HTTPS PDF URLs.
- [ ] Create `backend/db/initDb.js`: reads `schema.sql`, executes it via `pool.query()`, then invokes `seedDatabase()`.

### Step 1.3 — Middleware & Server Bootstrap
- [ ] Create `backend/middleware/authMiddleware.js`:
  - Extracts `Authorization: Bearer <token>`.
  - Verifies signature via `jwt.verify(token, env.JWT_SECRET)`.
  - Queries `SELECT user_id, full_name, email, role, is_active FROM users WHERE user_id = $1`.
  - Returns `401` if token missing/invalid or user deleted; returns `403` if `!user.is_active`.
  - Attaches sanitized `req.user` (`{ user_id, full_name, email, role, is_active }`).
  - Also export `optionalAuth` so public endpoints (like course detail) can optionally recognize the logged-in user without failing for guests.
- [ ] Create `backend/middleware/roleMiddleware.js`:
  - `requireRole(...allowedRoles)` checks `req.user && allowedRoles.includes(req.user.role)`; otherwise returns `403 Forbidden`.
- [ ] Create `backend/middleware/errorHandler.js`:
  - `notFoundHandler` (`404`) + centralized `errorHandler` returning `{ success: false, error }`.
- [ ] Create `backend/server.js`:
  - Configures dynamic `cors` middleware:
    - When `env.NODE_ENV !== 'production'`, dynamically allow any origin matching `/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/` (plus non-browser requests with no `Origin` header, e.g., Postman/curl).
    - When `env.NODE_ENV === 'production'`, strictly enforce the comma-separated `CORS_ORIGIN` allowlist (Vercel frontend URL).
  - Configures `express.json({ limit: '1mb' })`.
  - Adds `GET /api/health` (runs `SELECT 1` to confirm DB connectivity).
  - Mounts `/api/auth` and `/api/courses`.
  - Awaits `initDb()` before `app.listen(env.PORT)`.

### Step 1.4 — Auth Endpoints (`/api/auth`)
| Method | Endpoint | Access | Request Body / Query | Response / Rules |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ full_name, email, password, role }` | Rejects `role === 'ADMIN'` (`403`); validates `role` in `['STUDENT', 'INSTRUCTOR']`, password `>= 6` chars, normalized lowercase email; hashes with `bcryptjs` (`10` rounds); returns `201` with `{ token, user }`. |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | Validates password against `password_hash`; checks `is_active === true` (`403` if deactivated); signs JWT (`user_id`, `role`); returns `200` with `{ token, user }`. |
| `GET` | `/api/auth/me` | Authenticated | `Authorization: Bearer <token>` | Returns `200` with current `req.user` (never includes `password_hash`). |

### Step 1.5 — Public Course Catalog Endpoints (`/api/courses`)
| Method | Endpoint | Access | Query / Params | Response / Rules |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/courses` | Public | `?search=<kw>&category=<cat>` | Returns **only** `status = 'APPROVED'` courses joined with instructor `full_name`, `lesson_count`, and `has_quiz` boolean. Case-insensitive `ILIKE` search across `title` and `description`; exact match on `category` when provided. |
| `GET` | `/api/courses/categories` | Public | — | Returns distinct `category` values from `APPROVED` courses sorted alphabetically. |
| `GET` | `/api/courses/:courseId` | Public (`optionalAuth`) | `:courseId` | Returns course metadata, instructor name, quiz summary (`quiz_id`, `title`, `passing_score`, `question_count`), and ordered lesson syllabus (`lesson_id`, `title`, `lesson_order`). If `status !== 'APPROVED'`, returns `404` unless `req.user` is the owning `INSTRUCTOR` or an `ADMIN`. **Note:** Non-enrolled guests see lesson titles/order only (media URLs are served in Increment 2's enrolled player endpoint). |

---

## 3. Frontend Implementation Checklist

### Step 1.6 — Shared Frontend Core (`frontend/js/` & `frontend/css/`)
- [ ] Create `frontend/js/config.js`:
  ```js
  // Single source of truth for backend API URL
  window.COURSEHUB_CONFIG = {
    API_BASE_URL:
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:5000/api'
        : 'https://YOUR-RENDER-BACKEND.onrender.com/api',
  };
  ```
- [ ] Create `frontend/js/api.js`:
  - `apiRequest(endpoint, options)` automatically prepends `window.COURSEHUB_CONFIG.API_BASE_URL`, attaches `Content-Type: application/json` and `Authorization: Bearer <token>` (if stored), parses JSON, and throws structured errors (clearing stale auth on `401`).
  - Exports `escapeHtml(str)` utility so all rendered strings are XSS-safe.
- [ ] Create `frontend/js/auth.js`:
  - Stores/reads `coursehub_token` and `coursehub_user` in `localStorage`.
  - `renderNavbar()` updates header links dynamically based on auth state and role (`Student Dashboard`, `Instructor Studio`, `Admin Panel`, `Logout` vs `Login` / `Register`).
  - `requireAuth(allowedRoles)` protects role-specific pages (redirects to `login.html` or `index.html` if unauthorized).
  - Wires `login.html` and `register.html` form submissions with inline validation & loading states.
- [ ] Create `frontend/css/styles.css`: custom typography polish, badge helpers, and `@media print` certificate base styles.

### Step 1.7 — Public UI Pages
- [ ] `frontend/index.html` + `frontend/js/catalog.js`:
  - Hero banner explaining CourseHub ($0 open learning + verified certificates).
  - Live search bar + category dropdown filter (`All Categories` + dynamic categories from `/api/courses/categories`).
  - Responsive Tailwind grid of `APPROVED` course cards showing title, category badge, instructor name, lesson count, quiz indicator, and `"View Course"` button linking to `course.html?id=<course_id>`.
- [ ] `frontend/login.html`:
  - Email + password login form, inline error alert, and quick-reference demo credentials panel (optional convenience for testing).
  - Role-based redirect after login (`STUDENT` -> `student-dashboard.html`, `INSTRUCTOR` -> `instructor-dashboard.html`, `ADMIN` -> `admin-dashboard.html`).
- [ ] `frontend/register.html`:
  - Full name, email, password, and role selector (`Student` or `Instructor` only).
- [ ] `frontend/course.html` + `frontend/js/course-detail.js`:
  - Displays full course title, category, description, instructor name, syllabus list of ordered lessons, quiz availability summary, and `"Enroll for Free"` / `"Login to Enroll"` CTA (enrollment action completed in Increment 2).

---

## 4. Increment 1 Verification Gate

Before proceeding to Increment 2, verify:
1. Starting `backend` creates all 8 tables and seeds the 3 accounts + 2 courses without duplicating rows on a second restart.
2. `POST /api/auth/register` rejects `role: "ADMIN"` (`403`) and succeeds for `STUDENT` and `INSTRUCTOR` (`201`).
3. `POST /api/auth/login` returns a valid JWT for `student@coursehub.com`, `instructor@coursehub.com`, and `admin@coursehub.com`.
4. `GET /api/courses` returns only `APPROVED` courses and filters accurately by `search` and `category`.
5. `frontend/index.html` displays seeded courses, search works, and login/register redirect cleanly by role.
