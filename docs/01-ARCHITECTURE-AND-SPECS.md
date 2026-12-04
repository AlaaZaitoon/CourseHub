# 01 — System Architecture & Technical Specifications

## 1. Architectural Vision

**CourseHub** follows a **3-Tier Modular Web Architecture** with strict separation of concerns and independent deployment boundaries:

```text
+-----------------------------------+
|     Tier 1: Presentation Layer    |  Vercel (Static Hosting)
|   HTML5 + Tailwind CSS + Vanilla  |  - /frontend/*.html
|   JS (Single API_BASE_URL config) |  - /frontend/js/*.js
+-----------------+-----------------+
                  | HTTPS / REST JSON (JWT Bearer Auth)
                  v
+-----------------------------------+
|    Tier 2: Application / API      |  Render (Node.js Web Service)
|  Express.js Modular REST Backend  |  - /backend/routes/
|  RBAC + Auto-Grading + Progress   |  - /backend/controllers/
+-----------------+-----------------+
                  | TLS / TCP (pg Pool via DATABASE_URL)
                  v
+-----------------------------------+
|      Tier 3: Data Persistence     |  Supabase (Managed PostgreSQL)
|   8 Normalized Tables (3NF)       |  - Referential Integrity
|   Idempotent Init + Seed Script   |  - Unique & Check Constraints
+-----------------------------------+
```

### Key Architectural Decisions
1. **Decoupled Static Frontend (`/frontend`):** Uses pure HTML5, Tailwind CSS (via CDN for zero build-step complexity), and modular ES-style or cleanly scoped Vanilla JS scripts. All backend URLs read exclusively from `frontend/js/config.js` (`API_BASE_URL`).
2. **Modular REST API (`/backend`):** Organized cleanly into `config/`, `db/`, `middleware/`, `controllers/`, `routes/`, and `utils/`.
3. **Stateless JWT Authentication + Live Account Status Check:** Authentication issues signed JWTs (`jsonwebtoken`), while `authMiddleware` queries `users.is_active` so deactivated accounts are blocked immediately even before token expiry.
4. **Reuse-Oriented Engineering:** Relies only on standard, lightweight, well-known libraries:
   - `express` — HTTP routing and middleware pipeline
   - `pg` — PostgreSQL connection pooling and parameterized queries
   - `jsonwebtoken` — JWT signing and verification
   - `bcryptjs` — Password hashing and constant-time comparison
   - `cors` — Controlled cross-origin access between Vercel and Render
   - `dotenv` — Environment variable loading in local development
   - `crypto` — Node.js built-in core module (no npm package install needed) for cryptographically random certificate IDs (`CERT-XXXXXXXX`)

---

## 2. Target Repository Folder Tree

```text
CourseHub/
├── docs/
│   ├── 01-ARCHITECTURE-AND-SPECS.md
│   ├── 02-DATABASE-DESIGN.md
│   ├── 03-INCREMENT-1-AUTH-CATALOG.md
│   ├── 04-INCREMENT-2-COURSES-PROGRESS.md
│   ├── 05-INCREMENT-3-QUIZZES-CERTIFICATES.md
│   └── 06-DEPLOYMENT-AND-TESTING.md
├── backend/
│   ├── config/
│   │   └── env.js                      # Env var validation (PORT, DATABASE_URL, JWT_SECRET, CORS_ORIGIN)
│   ├── db/
│   │   ├── pool.js                     # Shared pg.Pool configured for local & Supabase SSL
│   │   ├── schema.sql                  # Idempotent CREATE TABLE IF NOT EXISTS DDL
│   │   ├── seed.js                     # Demo users, 2 full courses, lessons, quizzes, questions
│   │   └── initDb.js                   # Executes schema.sql and runs seed.js safely
│   ├── middleware/
│   │   ├── authMiddleware.js           # verifyToken (JWT + active user DB check)
│   │   ├── roleMiddleware.js           # requireRole(...roles) RBAC guard
│   │   └── errorHandler.js             # 404 + centralized JSON error middleware
│   ├── controllers/
│   │   ├── authController.js           # register, login, getMe
│   │   ├── courseController.js         # public catalog, course detail, instructor CRUD, student roster
│   │   ├── lessonController.js         # add, update, delete ordered lessons
│   │   ├── enrollmentController.js     # enroll, myEnrollments, course player data, markLessonComplete
│   │   ├── quizController.js           # instructor quiz/question builder, student gated fetch & auto-grade
│   │   ├── certificateController.js    # fetch/verify certificate
│   │   └── adminController.js          # list/moderate courses, list/toggle user active status
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── courseRoutes.js
│   │   ├── lessonRoutes.js
│   │   ├── enrollmentRoutes.js
│   │   ├── quizRoutes.js
│   │   ├── certificateRoutes.js
│   │   └── adminRoutes.js
│   ├── utils/
│   │   ├── urlValidator.js             # YouTube embed & Google Drive PDF URL sanitizer/normalizer
│   │   └── certGenerator.js            # Generates unique 'CERT-XXXXXXXX' IDs using Node crypto
│   ├── .env.example
│   ├── package.json
│   └── server.js                       # Express entrypoint, mounts routes, calls initDb()
├── frontend/
│   ├── css/
│   │   └── styles.css                  # Custom UI polish + @media print rules for certificates
│   ├── js/
│   │   ├── config.js                   # Exports/sets API_BASE_URL for local vs Render
│   │   ├── api.js                      # Shared fetch() wrapper (JSON headers, Bearer token, error parsing)
│   │   ├── auth.js                     # Session storage, role guards, dynamic navbar state
│   │   ├── catalog.js                  # Search, category filter, approved course cards
│   │   ├── course-detail.js            # Course syllabus preview & Enroll button
│   │   ├── student.js                  # Student dashboard + Learn page + Mark Lesson Completed
│   │   ├── quiz.js                     # Quiz attempt UI + score feedback
│   │   ├── certificate.js              # Certificate rendering + window.print()
│   │   ├── instructor.js               # Create course, add lessons, quiz builder, student progress view
│   │   └── admin.js                    # Course Approve/Reject + User Activate/Deactivate
│   ├── index.html                      # Public landing page & Approved Course Catalog
│   ├── login.html                      # Sign in page
│   ├── register.html                   # Student / Instructor registration
│   ├── course.html                     # Public approved course details & enroll action
│   ├── student-dashboard.html          # Enrolled courses, progress bars, earned certificates
│   ├── learn.html                      # Video/PDF lesson player & progress tracker
│   ├── quiz.html                       # 100%-gated MCQ quiz interface
│   ├── certificate.html                # Printable Certificate of Completion
│   ├── instructor-dashboard.html       # Instructor workspace
│   └── admin-dashboard.html            # Admin moderation workspace
├── .gitignore
└── README.md
```

---

## 3. Role-Based Access Control (RBAC) Matrix

| Capability / Action | Public (Unauth) | Student | Instructor | Admin |
| :--- | :---: | :---: | :---: | :---: |
| Register (`STUDENT` or `INSTRUCTOR`) | Yes | - | - | - |
| Self-register as `ADMIN` | **No** | **No** | **No** | **No (Seeded Only)** |
| Login (requires `is_active = TRUE`) | Yes | Yes | Yes | Yes |
| Browse/Search/Filter `APPROVED` Courses | Yes | Yes | Yes | Yes |
| View `PENDING` / `REJECTED` Courses | **No** | **No** | Own Only | All |
| Enroll in `APPROVED` Course | **No** | Yes | **No** | **No** |
| Watch Lessons & Mark Lesson Completed | **No** | Enrolled Only | Own Course Preview | Inspect Only |
| Attempt Course MCQ Quiz | **No** | Enrolled + `progress == 100%` | **No** | **No** |
| View & Print Own Certificate | Public Verify by ID* | Own Earned Certs | **No** | Any Cert |
| Create Course (`PENDING` by default) | **No** | **No** | Yes | **No** |
| Add/Edit/Delete Lessons on Own Course | **No** | **No** | Own Courses Only | **No** |
| Create/Manage Quiz & Questions | **No** | **No** | Own Courses Only | **No** |
| View Enrolled Students & Progress | **No** | **No** | Own Courses Only | **No** |
| Approve / Reject Any Course | **No** | **No** | **No** | Yes |
| List All Users & Toggle `is_active` | **No** | **No** | **No** | Yes |

\* Public verification via `GET /api/certificates/:certificateId` exposes only certificate metadata (`certificate_id`, `student_name`, `course_title`, `final_score`, `issued_at`) without private user details like email.

---

## 4. API Conventions & Response Contract

### Base URL & Versioning
- Local development: `http://localhost:5000/api`
- Production (Render): `https://<your-render-service>.onrender.com/api`

### Standard JSON Envelope
All API endpoints return predictable JSON payloads:

**Success:**
```json
{
  "success": true,
  "message": "Optional human-readable status",
  "data": { }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Clear validation or authorization error message"
}
```

### Standard HTTP Status Codes
| Status Code | Meaning in CourseHub |
| :--- | :--- |
| `200 OK` | Successful read, update, login, or idempotent action |
| `201 Created` | Resource created (user, course, lesson, enrollment, quiz, certificate) |
| `400 Bad Request` | Missing required fields, invalid URL format, invalid enum/option, duplicate enrollment |
| `401 Unauthorized` | Missing, expired, or invalid JWT token; invalid login credentials |
| `403 Forbidden` | Insufficient role, deactivated user (`is_active = false`), non-owner edit, or quiz attempted below 100% progress |
| `404 Not Found` | Course, lesson, enrollment, quiz, or certificate not found |
| `409 Conflict` | Duplicate email, duplicate lesson order within a course, or quiz already exists for course |
| `500 Internal Server Error` | Unhandled server or database failure (details logged server-side, never leaked to client) |

---

## 5. Strict Scope, Data Integrity & Security Rules

1. **No Server File Uploads ($0 Budget Constraint):**
   - `multer` or binary storage is strictly excluded.
   - `video_url` accepts only `youtube.com`, `www.youtube.com`, `youtu.be`, or `youtube-nocookie.com` HTTPS URLs and normalizes them to `https://www.youtube.com/embed/<VIDEO_ID>`.
   - `pdf_url` normalizes `drive.google.com/file/d/<ID>/view` links into `https://drive.google.com/file/d/<ID>/preview`, explicitly blocks unsafe protocols (`javascript:`, `data:`, `vbscript:`, `file:`), and allows **any valid `https://` document URL** so external educational PDFs work reliably during demos.
   - At least one of `video_url` or `pdf_url` must be provided per lesson.

2. **No Client-Side Trust for Business Rules:**
   - **Registration role check:** Backend explicitly rejects `role === 'ADMIN'` during `/api/auth/register`.
   - **Enrollment check:** Backend validates the target course exists AND `status === 'APPROVED'` before inserting into `enrollments`.
   - **Progress computation:** Backend computes `Math.round((completed_lessons / total_lessons) * 100)` inside a transaction; client never sends `progress_percent`.
   - **Quiz gating & grading:** Backend verifies `progress_percent >= 100` before returning quiz questions or accepting submissions. `correct_option` is stripped from all student queries and evaluated strictly on the server.
   - **XSS Prevention:** All dynamic DOM rendering in `/frontend/js/*.js` uses `textContent` or `escapeHtml()` before inserting database strings into markup.

3. **SQL Injection & Database Hygiene:**
   - 100% parameterized queries (`$1, $2, ...`) via `pg.Pool`. No string concatenation for user inputs in SQL.
   - Foreign keys enforce `ON DELETE CASCADE` cleanly across the hierarchy (`users -> courses -> lessons/quizzes/questions`, `enrollments -> lesson_progress/certificates`).

4. **CORS & Environment Secrets:**
   - Secrets (`DATABASE_URL`, `JWT_SECRET`) live strictly in `.env` (local) and Render Environment Variables (production) and are never committed to Git.
   - When `NODE_ENV !== 'production'`, CORS dynamically permits any `http://localhost:<port>` or `http://127.0.0.1:<port>` origin for frictionless local testing across VS Code Live Server, `npx serve`, or custom ports. In `production`, `CORS_ORIGIN` strictly enforces the configured Vercel domain(s).
