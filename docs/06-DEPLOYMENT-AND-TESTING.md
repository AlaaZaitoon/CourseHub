# 06 — Cloud Deployment & End-to-End QA Testing Guide

## 1. $0 Cloud Deployment Architecture

CourseHub is architected for zero-cost cloud hosting across three managed platforms:

| Component | Folder | Platform | Tier |
| :--- | :--- | :--- | :--- |
| **PostgreSQL Database** | — | **Supabase** | Free Plan |
| **REST API Backend** | `/backend` | **Render** (Web Service) | Free Plan |
| **Static Frontend** | `/frontend` | **Vercel** | Hobby (Free) |

> **Deployment Order Matters:** Deploy **Supabase** first -> then **Render (`/backend`)** -> then **Vercel (`/frontend`)** -> then update Render's `CORS_ORIGIN` with your final Vercel URL.

---

## 2. Step-by-Step Deployment Guide

### Phase A — Provision PostgreSQL on Supabase
1. Create a free account at [supabase.com](https://supabase.com) and click **New Project** (e.g., `coursehub-db`).
2. Set and save a strong database password.
3. Wait ~1–2 minutes for provisioning, then open **Connect** (top bar) -> **Connection String** -> **URI**.
4. **Important Render IPv4 Tip:** Render's free tier runs over IPv4. Select the **Session Pooler** URI (port `5432`, host `aws-0-<region>.pooler.supabase.com`) rather than the IPv6-only direct URI (`db.<project-ref>.supabase.co`), and append `?sslmode=require` if not already included.
   - Example format:
     ```text
     postgresql://postgres.<project-ref>:<DB_PASSWORD>@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require
     ```
5. You do **not** need to run SQL manually in Supabase—the backend's `initDb.js` automatically creates all 8 tables and seeds initial data on first startup. (You can inspect the created tables afterward under Supabase **Table Editor**.)

---

### Phase B — Deploy `/backend` on Render
1. Push your `CourseHub` repository to GitHub.
2. Sign in to [render.com](https://render.com) -> **New +** -> **Web Service**.
3. Connect the `AlaaZaitoon/CourseHub` GitHub repository and configure:
   - **Name:** `coursehub-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start` (runs `node server.js`)
   - **Instance Type:** `Free`
   - **Health Check Path:** `/api/health`
4. Add **Environment Variables** in Render:
   | Key | Value / Notes |
   | :--- | :--- |
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` (or leave unset—Render injects `PORT` automatically) |
   | `DATABASE_URL` | Your Supabase **Session Pooler** URI |
   | `JWT_SECRET` | A strong random 64-char secret string |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CORS_ORIGIN` | Temporarily `*` or `http://localhost:5500`; replace with your exact `https://<app>.vercel.app` URL after Phase C |
5. Click **Create Web Service** and monitor Render **Logs**:
   - Confirm you see database schema initialization, seed confirmation, and `Server listening on port ...`.
6. Verify live health endpoint in browser or curl:
   `https://<your-render-service>.onrender.com/api/health` -> expects `{ "status": "ok", "database": "connected" }`.

> **Free-Tier Cold Start Note:** Render Free services spin down after 15 minutes of inactivity. The first request after sleep can take ~30–50 seconds.

---

### Phase C — Deploy `/frontend` on Vercel
1. Open `frontend/js/config.js` and replace the production placeholder URL with your live Render API URL:
   ```js
   window.COURSEHUB_CONFIG = {
     API_BASE_URL:
       window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
         ? 'http://localhost:5000/api'
         : 'https://<your-render-service>.onrender.com/api',
   };
   ```
2. Commit and push `frontend/js/config.js` to GitHub.
3. Sign in to [vercel.com](https://vercel.com) -> **Add New Project** -> Import `AlaaZaitoon/CourseHub`.
4. Configure Vercel project settings:
   - **Framework Preset:** `Other`
   - **Root Directory:** `frontend`
   - **Build Command:** *(leave empty)*
   - **Output Directory:** `.` *(or leave default)*
5. Click **Deploy**. Note your production domain (e.g., `https://coursehub-frontend.vercel.app`).
6. **Lock Down CORS on Render:** Return to Render -> **Environment** -> set `CORS_ORIGIN=https://coursehub-frontend.vercel.app` and redeploy/save so only your Vercel frontend can make credentialed/browser API requests.

---

## 3. QA Test Cases Checklist

### Part 1 — Postman / API Verification Cases

| ID | Category | Test Case | Expected Result | Status |
| :--- | :--- | :--- | :--- | :---: |
| **API-01** | Health | `GET /api/health` | `200 OK`, `database: "connected"` | [ ] |
| **API-02** | Auth Security | `POST /api/auth/register` with `role: "ADMIN"` | `403 Forbidden` (admin self-registration blocked) | [ ] |
| **API-03** | Auth | `POST /api/auth/register` with valid `STUDENT` & duplicate email test | First returns `201`; duplicate returns `409` | [ ] |
| **API-04** | Auth | `POST /api/auth/login` with seeded `admin`, `instructor`, `student` | `200 OK` with signed JWT; response excludes `password_hash` | [ ] |
| **API-05** | Public Catalog | `GET /api/courses` (no auth) while `PENDING` / `REJECTED` courses exist | `200 OK`, returns **only** `APPROVED` courses | [ ] |
| **API-06** | Catalog Filter | `GET /api/courses?search=Web&category=Web%20Development` | Returns matching approved courses only | [ ] |
| **API-07** | RBAC | Student calls `POST /api/courses` | `403 Forbidden` | [ ] |
| **API-08** | Instructor Flow | Instructor creates course (`POST /api/courses`) | `201 Created` with `status: "PENDING"` | [ ] |
| **API-09** | Ownership Guard | Instructor B tries `POST /api/courses/:id/lessons` on Instructor A's course | `403 Forbidden` | [ ] |
| **API-10** | URL Validation | Instructor adds lesson with `video_url: "javascript:alert(1)"` / non-YouTube URL, or `pdf_url: "javascript:alert(1)"` / `data:...` (while valid `https://` PDF URLs pass) | Unsafe/invalid URLs return `400 Bad Request`; valid `https://` PDFs & YouTube URLs succeed | [ ] |
| **API-11** | Admin Approval | Admin calls `PATCH /api/admin/courses/:id/status` with `{ "status": "APPROVED" }` | `200 OK`; course now appears in `GET /api/courses` | [ ] |
| **API-12** | Enrollment Gate | Student attempts `POST /api/enrollments` for a `PENDING` or `REJECTED` course | `400` or `403` error | [ ] |
| **API-13** | Progress Math | Enroll in 3-lesson course; mark 1 lesson done -> 2 done -> 3 done | Backend returns `33`, `67`, `100` (`Math.round`) | [ ] |
| **API-14** | Progress Idempotency | Re-POST `complete` on an already completed lesson | `200 OK`, no duplicate `lesson_progress` row, `%` unchanged | [ ] |
| **API-15** | Quiz Gate | Student at `< 100%` progress calls `GET /api/quizzes/course/:id` or `POST .../submit` | `403 Forbidden` | [ ] |
| **API-16** | Answer Security | Student at `100%` calls `GET /api/quizzes/course/:id` | `200 OK`; **`correct_option` is NOT in JSON payload** | [ ] |
| **API-17** | Auto-Grade Fail | Student submits answers below `passing_score` | `200 OK`, `passed: false`, no row in `certificates` | [ ] |
| **API-18** | Auto-Grade Pass | Student submits answers `>= passing_score` | `200 OK`, `passed: true`, `certificate_id` (`CERT-XXXXXXXX`) created | [ ] |
| **API-19** | Admin Deactivate | Admin toggles `is_active` to `false` on a student; student calls `/api/auth/me` with old JWT and tries `/api/auth/login` | Both return `403 Forbidden` | [ ] |
| **API-20** | Admin Self-Lock | Admin tries `PATCH /api/admin/users/:ownId/toggle-status` | `400 Bad Request` (cannot deactivate self) | [ ] |

---

### Part 2 — Browser End-to-End (E2E) Verification Cases

| ID | User Role | Scenario | Expected Browser Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| **UI-01** | Guest | Visit `index.html`, search `"Digital"`, filter by category | Catalog updates dynamically; clicking `"View Course"` opens `course.html?id=...` | [ ] |
| **UI-02** | Guest -> Student | Register new Student account on `register.html` | Redirects to `student-dashboard.html`; navbar displays Student links & Logout | [ ] |
| **UI-03** | Instructor | Login on `login.html` -> create course -> add 2 lessons (YouTube + Drive PDF) -> build 3-question quiz | Course shows `PENDING` badge; lessons appear in order; quiz saved cleanly | [ ] |
| **UI-04** | Admin | Login on `login.html` -> approve new course on `admin-dashboard.html` | Course badge changes to `APPROVED`; course appears on `index.html` | [ ] |
| **UI-05** | Student | Enroll in course -> open `learn.html` -> watch YouTube embed & Drive PDF preview | Embedded media renders cleanly without console errors; `"Take Quiz"` button stays locked until `100%` | [ ] |
| **UI-06** | Student | Complete all lessons (`100%`) -> click `"Proceed to Final Quiz"` -> fail once, then retake & pass | Failed attempt allows retake; passing attempt shows score & `"View & Print Certificate"` button | [ ] |
| **UI-07** | Student | Open `certificate.html?id=CERT-...` -> click `"Print / Save as PDF"` | Print preview hides navbar/buttons, formats cleanly in landscape with student name, course, score, date, and ID | [ ] |
| **UI-08** | Instructor | Open Enrolled Students view on `instructor-dashboard.html` | Shows student's name, `100%` progress, and issued certificate ID/score | [ ] |
| **UI-09** | Admin | Deactivate student on `admin-dashboard.html` -> test student login in incognito | Deactivated student sees clear error banner and cannot access protected pages | [ ] |
| **UI-10** | Responsive / XSS | Inspect mobile viewport (`375px`) and test `<script>alert(1)</script>` in course title | Layout remains responsive without overflow; script string renders safely as plain text (no alert popup) | [ ] |
