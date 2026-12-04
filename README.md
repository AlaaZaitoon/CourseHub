<p align="left">
  <img src="./CourseHub.png" alt="CourseHub Logo" width="72" />
</p>

# CourseHub — Digital Transformation E-Learning Platform

**Software Engineering Course — Horus University (HUE)**  
**Course Lecturer:** Dr. Warda Mohammed  
**Teaching Assistant (TA):** Eng. Aml Sabry

CourseHub is a modular 3-tier e-learning web application connecting **Students**, **Instructors**, and **Administrators** with role-based access control, curated external video/PDF lessons, automated backend progress tracking, auto-graded MCQ quizzes, and printable digital certificates of completion.

---

## Project Team

| Member | Role |
| :--- | :--- |
| **Abduallah Elbadry** | Project Manager |
| **Khaled Mostafa** | System & Requirements Analyst |
| **Alaa Abdelmagid** | Backend Developer |
| **Omar Farg** | Frontend Developer |
| **Abdulsalam** | Software Tester (QA) |

---

## Software Engineering Process Model

CourseHub follows a **Hybrid Process Model** combining:
1. **Incremental Development:** Delivering verified vertical slices across three structured increments:
   - **Increment 1:** Database bootstrap & seeding, JWT authentication, RBAC middleware, and searchable public `APPROVED` course catalog.
   - **Increment 2:** Instructor course/lesson management, Admin moderation & user activation toggles, Student enrollment, embedded lesson player, and backend progress `%` calculation.
   - **Increment 3:** Instructor MCQ quiz builder, 100% progress gate, server-side auto-grading, and printable `CERT-XXXXXXXX` completion certificates.
2. **Reuse-Oriented Software Engineering:** Leveraging trusted, industry-standard packages (`express`, `pg`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`, and Node.js built-in `crypto`), Tailwind CSS via CDN, and embedded external educational media (YouTube & HTTPS/Google Drive PDFs) rather than reinventing core infrastructure on a **$0 budget**.

---

## Architecture Overview

CourseHub is split into two independently deployable root applications backed by a managed PostgreSQL database on a **$0 budget**:

| Layer | Technology | Hosting Target | Directory |
| :--- | :--- | :--- | :--- |
| **Frontend (Presentation)** | Modular HTML5, Tailwind CSS (CDN), Vanilla JS (`fetch` API) | **Vercel** | [`/frontend`](./frontend) |
| **Backend (API & Logic)** | Node.js, Express, JWT (`jsonwebtoken`), `bcryptjs`, `pg` | **Render** | [`/backend`](./backend) |
| **Database (Persistence)** | PostgreSQL (8 normalized 3NF tables) | **Supabase** | Managed Cloud DB |

### Core Constraints
- **Zero-Cost Media Strategy ($0 Budget):** No binary video or PDF uploads are stored on the server. Instructors attach **YouTube Embed URLs** and **Google Drive / HTTPS PDF URLs**.
- **Free Open Access:** No payment gateways; all `APPROVED` courses are free for students to enroll in.
- **Automatic Bootstrap:** Backend startup automatically initializes the database schema (`CREATE TABLE IF NOT EXISTS`) and seeds realistic demo users, 2 `APPROVED` courses + 1 `PENDING` course, lessons, and quizzes on an empty database.

---

## Project Structure

```text
CourseHub/
├── docs/                                   # Architecture, DB, increment blueprints & QA guides
│   ├── 01-ARCHITECTURE-AND-SPECS.md
│   ├── 02-DATABASE-DESIGN.md
│   ├── 03-INCREMENT-1-AUTH-CATALOG.md
│   ├── 04-INCREMENT-2-COURSES-PROGRESS.md
│   ├── 05-INCREMENT-3-QUIZZES-CERTIFICATES.md
│   └── 06-DEPLOYMENT-AND-TESTING.md
├── backend/                                # Node.js + Express REST API (Render)
│   ├── config/
│   ├── controllers/
│   ├── db/
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/                               # Static Modular Web App (Vercel)
│   ├── css/
│   ├── js/
│   │   └── config.js                       # Single source of truth for API_BASE_URL
│   └── *.html
├── .gitignore
└── README.md
```

---

## Documentation Blueprint (Execution Phases)

1. [**01 — Architecture & Specifications**](./docs/01-ARCHITECTURE-AND-SPECS.md): 3-tier architecture, complete directory tree, RBAC permission matrix, API conventions, and security rules.
2. [**02 — Database Design**](./docs/02-DATABASE-DESIGN.md): Normalized 3NF PostgreSQL DDL scripts (`8` tables), entity relationships, constraints, and startup seed specification.
3. [**03 — Increment 1: Auth & Public Catalog**](./docs/03-INCREMENT-1-AUTH-CATALOG.md): DB initializer/seeder, JWT auth + RBAC middleware, dynamic local CORS, login/register pages, and searchable/filterable public catalog.
4. [**04 — Increment 2: Courses, Moderation & Progress**](./docs/04-INCREMENT-2-COURSES-PROGRESS.md): Instructor course/lesson management, Admin approval & user activation toggles, Student enrollment, embedded viewer, and automatic progress `%` calculation.
5. [**05 — Increment 3: Quizzes & Certificates**](./docs/05-INCREMENT-3-QUIZZES-CERTIFICATES.md): Instructor MCQ quiz builder, 100% progress quiz gate, server-side auto-grading, and printable `CERT-XXXX` certificates.
6. [**06 — Deployment & Testing**](./docs/06-DEPLOYMENT-AND-TESTING.md): Supabase + Render + Vercel deployment runbook and end-to-end Postman/browser QA test cases.

---

## Local Setup & Run Instructions

### 1. Prerequisites
- Node.js `v18+` (includes built-in `crypto`)
- npm `v9+`
- PostgreSQL database (local PostgreSQL or free **Supabase** connection string)

### 2. Backend Setup (`/backend`)
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, PORT, and CORS_ORIGIN
npm run dev
```
The server starts on `http://localhost:5000` (or your configured `PORT`), initializes all 8 PostgreSQL tables automatically, and seeds demo data when `users` is empty. Verify health at `GET http://localhost:5000/api/health`.

### 3. Frontend Setup (`/frontend`)
1. Open `frontend/js/config.js` — by default it automatically uses `http://localhost:5000/api` on `localhost` / `127.0.0.1`, and your Render URL in production.
2. Serve `/frontend` using any static server from the repository root or `/frontend` folder:
   ```bash
   npx serve frontend -l 5500
   ```
   *(Or open `frontend/index.html` with VS Code Live Server on any localhost port—local CORS automatically permits any `http://localhost:<port>` or `http://127.0.0.1:<port>` origin in development.)*

### 4. Seeded Demo Accounts (Created on First Startup)
| Role | Email | Password (Demo) |
| :--- | :--- | :--- |
| **Admin** | `admin@coursehub.com` | `Admin@123` |
| **Instructor** | `instructor@coursehub.com` | `Instructor@123` |
| **Student** | `student@coursehub.com` | `Student@123` |
