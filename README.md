<div align="center">
  <img src="./frontend/assets/CourseHub.png" alt="CourseHub Logo" width="88" />
  <h1>CourseHub</h1>
  <p><strong>Digital Transformation E-Learning Platform</strong></p>
  <p>
    <strong>Faculty of Artificial Intelligence — Horus University (HUE)</strong><br />
    <strong>Course Lecturer:</strong> Dr. Warda Mohammed &nbsp;•&nbsp;
    <strong>Teaching Assistant:</strong> Eng. Aml Sabry
  </p>
  <p>
    <a href="https://coursehub-hue.vercel.app"><strong>🌐 Live Platform (Vercel)</strong></a>
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://coursehub-api-pa23.onrender.com/api/health"><strong>⚙️ API Health (Render)</strong></a>
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="./docs/FINAL-PROJECT-DOCUMENTATION.md"><strong>📘 Master Documentation</strong></a>
  </p>
</div>

---

**CourseHub** is a modular 3-tier e-learning web platform connecting **Students**, **Instructors**, and **Administrators** with strict Role-Based Access Control (RBAC), curated YouTube & HTTPS/Google Drive PDF lessons, server-side transactional progress tracking (`0%–100%`), a strict `100%` quiz unlock gate, server-auto-graded MCQ assessments, and printable `CERT-XXXXXXXX` completion certificates.

## Live Cloud Deployment

| Service | Platform | Live Endpoint / Notes |
| :--- | :--- | :--- |
| **Frontend Web App** | **Vercel** | **[https://coursehub-hue.vercel.app](https://coursehub-hue.vercel.app)** *(Auto-deploys from `main`)* |
| **REST API Backend** | **Render** | **[https://coursehub-api-pa23.onrender.com/api/health](https://coursehub-api-pa23.onrender.com/api/health)** |
| **Database Layer** | **Supabase** | Managed PostgreSQL (`8` normalized 3NF tables + Row Level Security on all tables) |

---

## Core Features by Role

- **Visitor (Guest):** Search & filter `APPROVED` courses (`index.html`), inspect course syllabi and lesson counts (`course.html`), and verify public certificates without exposing student PII (`certificate.html?id=CERT-XXXXXXXX`).
- **Student:** Free enrollment in approved courses, multi-view lesson player (`learn.html`: Video / Reading PDF / Both), idempotent completion marking with atomic server recalculation (`0%–100%`), unlocked MCQ quiz at `100%`, instant server-side grading with unlimited retakes, and fixed `1000×707px` A4 Landscape certificate printing (`certificate.html`).
- **Instructor:** Dedicated Studio (`instructor-dashboard.html`) to create/edit/delete courses (`PENDING` admin queue), curate ordered Video & PDF lessons (validated YouTube/HTTPS links), manage course quizzes & questions (create quiz, tune `passing_score`, add/edit/delete questions and `correct_option`), and monitor student progress rosters.
- **Admin:** Console (`admin-dashboard.html`) featuring real-time platform KPIs, course moderation queue (`APPROVED` / `REJECTED`), and user account activation toggling (`is_active`) with self-lock protection.

---

## Platform Snapshots

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Home Hero &amp; Approved Catalog (<code>index.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/01-home-catalog.png" alt="Home Hero and Approved Catalog" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Course Details &amp; Syllabus (<code>course.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/03-course-details.png" alt="Course Details and Syllabus" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Sign In &amp; Registration (<code>login.html</code> &amp; <code>register.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/02-auth-login-register.png" alt="Login and Registration Screens" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Student Dashboard &amp; Progress (<code>student-dashboard.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/04-student-dashboard.png" alt="Student Learning Dashboard" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Dual Video &amp; PDF Lesson Player (<code>learn.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/05-lesson-player.png" alt="Dual Video and PDF Lesson Player" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Auto-Graded Final Quiz (<code>quiz.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/06-quiz-assessment.png" alt="Auto-Graded Quiz Assessment" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Printable A4 Verified Certificate (<code>CERT-81B0A3EE</code>)</strong><br /><br />
      <img src="./docs/snapshots/07-certificate.png" alt="Verified Printable A4 Certificate" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Instructor Quiz Builder &amp; Edit Question Modal</strong><br /><br />
      <img src="./docs/snapshots/08-instructor-quiz-builder.png" alt="Instructor Quiz Builder Modal" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Instructor Studio (<code>instructor-dashboard.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/08a-instructor-studio.png" alt="Instructor Studio Dashboard" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Admin Course Moderation (<code>admin-dashboard.html</code>)</strong><br /><br />
      <img src="./docs/snapshots/09-admin-dashboard.png" alt="Admin Course Moderation Queue" width="100%" />
    </td>
  </tr>
</table>

<details>
<summary><strong>View Admin User Management Screen</strong></summary>
<br />
<p align="center">
  <img src="./docs/snapshots/09b-admin-users.png" alt="Admin User Management Table" width="85%" />
</p>
</details>

---

## System Architecture & Engineering Diagrams

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Use Case Diagram (All 4 System Actors)</strong><br /><br />
      <img src="./docs/diagrams/use-case-diagram.png" alt="CourseHub Use Case Diagram" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Entity-Relationship Diagram (3NF PostgreSQL + RLS)</strong><br /><br />
      <img src="./docs/diagrams/er-diagram.png" alt="CourseHub Entity-Relationship Diagram" width="100%" />
    </td>
  </tr>
</table>

<details>
<summary><strong>View All UML Diagrams (Class, Sequence, Activity &amp; State)</strong></summary>
<br />
<table>
  <tr>
    <td width="50%" align="center">
      <strong>UML Class Diagram</strong><br /><br />
      <img src="./docs/diagrams/class-diagram.png" alt="CourseHub UML Class Diagram" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>UML Sequence Diagram (Quiz Gate &amp; Certificate)</strong><br /><br />
      <img src="./docs/diagrams/sequence-diagram.png" alt="CourseHub Sequence Diagram" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Swimlane Activity Diagram</strong><br /><br />
      <img src="./docs/diagrams/activity-diagram.png" alt="CourseHub Activity Diagram" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>State Diagrams (Moderation &amp; Certification)</strong><br /><br />
      <img src="./docs/diagrams/state-diagram.png" alt="CourseHub State Diagram" width="100%" />
    </td>
  </tr>
</table>
</details>

---

## Tech Stack & Architecture

| Layer | Technology | Hosting Target | Directory |
| :--- | :--- | :--- | :--- |
| **Frontend (Presentation)** | HTML5, CSS3, Tailwind CSS (CDN), Vanilla JS (`fetch`), Lucide Icons, Canvas Confetti | **Vercel** | [`/frontend`](./frontend) |
| **Backend (REST API)** | Node.js, Express `4.21`, JWT (`jsonwebtoken`), `bcryptjs`, `pg`, built-in `crypto` | **Render** | [`/backend`](./backend) |
| **Database (Persistence)** | PostgreSQL (`8` normalized 3NF tables, `6` secondary indexes, RLS enabled) | **Supabase** | [`schema.sql`](./backend/db/schema.sql) |

### Engineering Process & Cost Strategy
- **Incremental + Reuse-Oriented Process:** Delivered across Increments 1–3 (`Auth/Catalog -> Courses/Player/Moderation -> Quizzes/Edit Question/Certificates`) on a **$0 cloud infrastructure budget**.
- **Zero-Cost External Media:** Instructors attach YouTube embed links and Google Drive / HTTPS PDF links with strict server-side scheme validation (`javascript:` / `data:` blocked).
- **Security Hardening:** `bcryptjs` hashing, `JWT` auth + live `is_active` DB verification on protected routes, omitted `correct_option` on student quiz endpoints, `escapeHtml()` XSS sanitization, and Supabase RLS enabled on all 8 tables.

---

## Project Team

| Member | Role | Core Contributions |
| :--- | :--- | :--- |
| **Abduallah Elbadry** | Project Manager | Proposal, Scope, Timeline, Resources, Budget, Risk Plan, Team Roles, Use Case & Sequence Diagrams |
| **Khaled Mostafa** | System & Requirements Analyst | Feasibility Study, SRS Functional/Non-Functional Requirements, Use Case Descriptions |
| **Alaa Abdelmagid** | Backend Developer | ERD, Class Diagram, Schema Mapping, Backend API/Auth/RLS, Deployment & System Requirements |
| **Omar Farg** | Frontend Developer | Frontend Implementation, Snapshots Gallery, README Overview/Setup, Tools & UI Polish |
| **Abdulsalam** | Software Tester (QA) | Activity & State Diagrams, Test Plan, 15 Verified Integration & E2E System Test Cases |

---

## Project Structure

```text
CourseHub/
├── backend/                                # Node.js + Express REST API (Render)
│   ├── config/                             # Environment validation
│   ├── controllers/                        # Auth, course, lesson, enrollment, quiz, certificate, admin handlers
│   ├── db/                                 # Pool config, 3NF schema.sql (RLS), startup initDb & seed.js
│   ├── middleware/                         # JWT verifyToken, RBAC requireRole, central errorHandler
│   ├── routes/                             # Express route definitions
│   ├── utils/                              # URL normalizers, transactional progressHelper, CERT generator
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/                               # Zero-build static web app (Vercel)
│   ├── assets/
│   │   └── CourseHub.png                   # Transparent RGBA platform logo
│   ├── css/
│   │   └── styles.css                      # Custom theme, scrollbars, and A4 @media print sheet
│   ├── js/                                 # api, auth, catalog, course-detail, student, instructor, quiz, certificate, admin, config, tailwind-theme, ui-motion
│   └── *.html                              # 10 role & public HTML pages
├── docs/                                   # Engineering documentation, diagrams & snapshots
│   ├── FINAL-PROJECT-DOCUMENTATION.md      # Complete consolidated 6-section project report
│   ├── diagrams/                           # 6 high-resolution UML & ERD PNG diagrams
│   ├── snapshots/                          # Live browser implementation captures
│   └── 01..06-*.md                         # Architecture, DB, Increment 1-3, Deployment & QA blueprints
├── CourseHub.png                           # Root transparent RGBA logo badge
├── start-local.bat                         # Windows one-click dual backend + frontend launcher
└── README.md
```

---

## Local Setup & Quick Start

### 1. Prerequisites
- **Node.js** `v18+` & **npm** `v9+`
- **PostgreSQL** database (local PostgreSQL or free **Supabase** Session Pooler URI)

### 2. Backend Configuration (`/backend`)
```bash
cd backend
npm install
cp .env.example .env
# Set PORT=5000, NODE_ENV=development, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN=7d, CORS_ORIGIN=http://localhost:5500
npm run dev
```
On first run, `initDb.js` creates all 8 tables, indexes, and RLS lockdown automatically and seeds demo accounts when `users` is empty. Verify health at `GET http://localhost:5000/api/health`.

### 3. Frontend Launch (`/frontend`)
- [frontend/js/config.js](./frontend/js/config.js) automatically routes `localhost` / `127.0.0.1` to `http://localhost:5000/api` and production builds to `https://coursehub-api-pa23.onrender.com/api`.
- Start locally with one click on Windows via [`start-local.bat`](./start-local.bat), or run manually:
  ```bash
  npx serve frontend -l 5500
  ```

### 4. Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@coursehub.com` | `Admin@123` |
| **Instructor** | `instructor@coursehub.com` | `Instructor@123` |
| **Student** | `student@coursehub.com` | `Student@123` |

---

## Documentation Archive

- [**Complete Final Project Documentation**](./docs/FINAL-PROJECT-DOCUMENTATION.md) — Consolidated SRS, Planning, UML, ERD, Snapshots, Source Highlights, QA Test Cases & Operations Report
- [**01 — Architecture & Specifications**](./docs/01-ARCHITECTURE-AND-SPECS.md)
- [**02 — Database Design**](./docs/02-DATABASE-DESIGN.md)
- [**03 — Increment 1: Auth & Public Catalog**](./docs/03-INCREMENT-1-AUTH-CATALOG.md)
- [**04 — Increment 2: Courses, Moderation & Progress**](./docs/04-INCREMENT-2-COURSES-PROGRESS.md)
- [**05 — Increment 3: Quizzes & Certificates**](./docs/05-INCREMENT-3-QUIZZES-CERTIFICATES.md)
- [**06 — Deployment & Testing**](./docs/06-DEPLOYMENT-AND-TESTING.md)
