<p align="center">
  <img src="../frontend/assets/CourseHub.png" alt="CourseHub Logo" width="88" />
</p>

<h1 align="center">CourseHub — Digital Transformation E-Learning Platform</h1>
<p align="center"><strong>Complete Software Engineering Documentation</strong></p>

| Academic Metadata | Details |
| :--- | :--- |
| **Institution** | Faculty of Artificial Intelligence, Horus University (HUE) |
| **Project Title** | CourseHub — Digital Transformation E-Learning Platform |
| **Course Lecturer** | Dr. Warda Mohammed |
| **Teaching Assistant** | Eng. Aml Sabry |
| **Team Members** | Abduallah Elbadry, Khaled Mostafa, Alaa Abdelmagid, Omar Farg, Abdulsalam |
| **GitHub Repository** | https://github.com/AlaaZaitoon/CourseHub |

---

## 1. PROJECT PLANNING AND MANAGEMENT

### 1.1 Project Proposal

#### The Problem
Traditional academic training and departmental workshops often rely on fragmented communication channels such as ad-hoc messaging groups, scattered video links, unindexed slide decks, and manual attendance sheets. This fragmentation creates four systemic issues:
1. Learners struggle to discover vetted, up-to-date learning tracks in one centralized portal.
2. Content quality varies widely when courses bypass editorial or administrative review.
3. Students lack structured milestone enforcement, allowing assessment attempts without completing prerequisite lessons.
4. Issuing and authenticating completion certificates manually is slow, error-prone, and impossible for external reviewers to verify instantly.

#### Goals
**CourseHub** solves these challenges by providing a unified, zero-cost, role-based e-learning web platform with four measurable goals:
1. Centralize **Admin-approved** courses in a clean, searchable, category-filterable public catalog.
2. Deliver structured curriculum playback combining external YouTube video lectures and HTTPS/Google Drive PDF notes inside a single workspace.
3. Enforce a **100% lesson completion gate** calculated server-side in PostgreSQL before unlocking auto-graded Multiple-Choice Question (MCQ) quizzes.
4. Generate unique, tamper-resistant, publicly verifiable certificates (`CERT-XXXXXXXX`) with fixed-dimension A4 landscape print formatting (`1000px × 707px`).

#### Scope
CourseHub delivers a responsive web platform partitioned across four user actors (**Visitor**, **Student**, **Instructor**, and **Admin**) using a 3-tier REST architecture (`/frontend`, `/backend`, PostgreSQL). To respect a strict zero-infrastructure-cost budget, binary video and PDF file hosting is explicitly excluded in favor of validated external embeds.

**PROJECT SCOPE**

| Category | Definition |
| :--- | :--- |
| **In Scope** | • Public searchable/filterable catalog for `APPROVED` courses (`index.html`) and syllabus preview (`course.html`).<br>• JWT authentication & RBAC registration/login for `STUDENT` and `INSTRUCTOR` plus seeded `ADMIN`.<br>• Instructor workspace: Course CRUD, ordered Lesson management (YouTube + PDF URLs), MCQ Quiz Builder (create quiz, add/edit/delete questions & `correct_option`), and student progress roster.<br>• Admin console: Course moderation (`APPROVED` / `REJECTED`) and user account activation toggling (`is_active`).<br>• Student workspace: Free enrollment, multi-view lesson player (Video / PDF / Both), transactional progress `%` tracking, strict `100%` quiz gate, server-side auto-grading, retake support, and printable `CERT-XXXXXXXX` verification certificates. |
| **Out of Scope** | • Server-side binary file uploads (`multer` / cloud media transcoding buckets).<br>• Online payment gateways, subscriptions, or paid course checkout.<br>• Real-time video conferencing, live chat, or peer discussion forums.<br>• Self-service public registration for `ADMIN` accounts. |
| **Constraints** | • **Budget Constraint:** `0 EGP` cloud hosting cost (free tiers on Supabase, Render, and Vercel) and external educational media links only.<br>• **Print Geometry Constraint:** Completion certificate sheet (`#certificate-sheet`) locked to fixed `1000px × 707px` A4 landscape geometry across preview and `@media print`.<br>• **Security Constraint:** `correct_option` must never be exposed in student quiz queries; all 8 database tables must enforce Row Level Security (RLS) with zero direct PostgREST access for `anon` or `authenticated` roles. |

#### Stakeholders
- **Visitor (Guest):** Discovers approved courses, inspects syllabi, and verifies public certificates by verification ID.
- **Student:** Enrolls in approved courses, completes ordered video/PDF lessons, tracks progress (`0%–100%`), takes final MCQ assessments, and downloads/prints earned certificates.
- **Instructor:** Authors new courses (entering `PENDING` moderation), curates video/PDF lessons, builds and updates quiz questions, and monitors enrolled student completion rates.
- **Admin:** Governs platform quality by approving or rejecting submitted courses and activating or deactivating user accounts.
- **HUE Academic Supervisors:** **Dr. Warda Mohammed** (Course Lecturer) and **Eng. Aml Sabry** (Teaching Assistant), overseeing academic compliance, methodology rigor, and deliverables.

---

### 1.2 Feasibility Study

#### Technical Feasibility
CourseHub uses mature, lightweight web standards with zero build-step friction:
- **Frontend:** Modular HTML5, Tailwind CSS (CDN with `tailwind-theme.js` Electric Azure `#1A88F8` & Midnight Navy `#09152B` tokens), Vanilla JavaScript (`fetch` API), Lucide Icons (`lucide@latest`), Canvas Confetti (`1.9.3`), and custom `ui-motion.js` components.
- **Backend:** Node.js + Express REST API (`express`, `pg`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`, built-in `crypto`).
- **Database:** Managed PostgreSQL 17 on Supabase featuring 8 normalized 3NF tables, transactional SQL mutations, strict `CHECK`/`UNIQUE`/`FK` constraints, and Row Level Security.

#### Economic Feasibility
The architecture eliminates recurring infrastructure bills by combining open-source tooling with free cloud plans and external educational media links:
- **Hosting & Storage Cost:** `0 EGP` using Vercel Hobby (Frontend), Render Free Web Service (Backend), Supabase Free Plan (PostgreSQL), and YouTube/HTTPS PDF embeds.
- **Tooling Cost:** `180 EGP` one-time AI-assisted development subscription, utilizing existing personal student laptops for all development and testing activities.

#### Operational Feasibility
Role-specific workspaces (*My Learning*, *Instructor Studio*, *Admin Console*) minimize cognitive load with clear navigation, instant toast notifications, responsive mobile cards/desktop tables, demo quick-fill buttons on `login.html`, and a one-click Windows local runner (`start-local.bat`).

---

### 1.3 Project Plan

CourseHub followed an Incremental Process Model integrated with Reuse-Oriented Software Engineering across six structured phases.

**TIMELINE**

| Phase | Duration | Activities | Deliverable |
| :--- | :--- | :--- | :--- |
| **1. Planning & Proposal** | Week 1 | Define scope, stakeholders, feasibility, budget, risks, and team responsibilities | Project proposal |
| **2. Requirements Analysis** | Week 2 | Elicit functional (`FR-01`–`FR-14`), non-functional, and actor use case requirements | SRS |
| **3. System Design** | Week 3 | Model classes, interactions, workflows, state transitions, and normalized schema | UML, ERD |
| **4. Implementation** | Weeks 4–7 | Deliver Increment 1 (Auth/Catalog), Increment 2 (Courses/Player/Moderation), and Increment 3 (Quiz/Edit Question/Certificates) + UI polish | Working system |
| **5. Testing** | Weeks 8–9 | Execute PGlite API integration tests, static DOM/syntax checks, and cross-role E2E QA | Test report |
| **6. Deployment & Documentation** | Week 10 | Provision Supabase + Render + Vercel, verify production endpoints, compile final documentation | Final release |

**RESOURCES**

| Resource Category | Specification & Allocation |
| :--- | :--- |
| **Human** | 5 Software Engineering Team Members (**Abduallah Elbadry**, **Khaled Mostafa**, **Alaa Abdelmagid**, **Omar Farg**, **Abdulsalam**) under HUE academic supervision (**Dr. Warda Mohammed**, **Eng. Aml Sabry**). |
| **Hardware** | 5 personal development laptops (8–16 GB RAM, Windows/Linux) for coding, local API/DB testing, headless Chrome snapshot verification, and deployment. |
| **Software / Tools** | VS Code, Node.js (`v18+` / verified on `v24.15.0`), PostgreSQL / Supabase, Git & GitHub, Render, Vercel, Canva, Draw.io, Chrome DevTools / PGlite. |

**BUDGET**

| Expense Item | Justification | Cost |
| :--- | :--- | :---: |
| **Cloud Infrastructure & Hosting (Supabase, Render, Vercel)** | Managed PostgreSQL Free Tier, Node Web Service Free Tier, Static Frontend Hobby Tier | `0 EGP` |
| **Development & Design Tools (VS Code, GitHub, Canva)** | Open-source IDE, public Git hosting, and free academic design/diagramming suite | `0 EGP` |
| **AI-Assisted Development Subscription** | One-time productivity subscription supporting architecture refinement & QA automation | `180 EGP` |
| **Total** | **Direct Monetary Cost Across All Phases** | **`180 EGP`** |

---

### 1.4 Risk Management Plan

**RISK MANAGEMENT PLAN**

| Risk | Risk Description | Probability | Impact | Strategy |
| :--- | :--- | :---: | :---: | :--- |
| **R1: Tight Academic Schedule** | Balancing three incremental delivery milestones alongside coursework and exam deadlines could delay final integration. | Medium | High | Deliver strict vertical slices (`Increment 1 -> 2 -> 3`), use Git feature commits, and automate API verification early with PGlite. |
| **R2: Database / API Integration & CORS Bugs** | Cross-origin requests between Vercel/localhost and Render/Supabase SSL poolers could fail in staging or production. | Medium | High | Dynamically allow `localhost` / `127.0.0.1` ports in dev, enforce explicit `CORS_ORIGIN` in production, sanitize `sslmode` in `pool.js`, and centralize API base URL in `config.js`. |
| **R3: Unauthorized Access to Quiz Answers or Unapproved Courses** | Students inspecting network responses for `correct_option` or self-registering as `ADMIN` could compromise grading integrity. | Low | High | Enforce `requireRole(...)` middleware, block self-registration of `ADMIN`, omit `correct_option` in student SQL projections, grade strictly on the server, and lock PostgREST roles via Supabase RLS. |
| **R4: Cross-Device Responsive & Certificate Print Inconsistency** | Mobile viewports or different paper/screen widths could distort dashboard tables or crop printed completion certificates. | Medium | Medium | Provide mobile card layouts alongside desktop tables, dynamically scale `#certificate-viewport`, and lock `#certificate-sheet` to `1000px × 707px` under `@media print` (`A4 landscape`, single page). |

---

### 1.5 Team Roles and Responsibilities

**TEAM ROLES AND RESPONSIBILITIES**

| Team Member | Role | Responsibilities |
| :--- | :--- | :--- |
| **Abduallah Elbadry** | Project Manager | Project Proposal, Project Scope, Timeline, Resources, Budget, Risk Management Plan, Team Roles & Responsibilities, Use Case Diagram, Sequence Diagram |
| **Khaled Mostafa** | System & Requirements Analyst | Feasibility Study, SRS Functional & Non-Functional Requirements, Use Case Descriptions |
| **Alaa Abdelmagid** | Backend Developer | ER Diagram, Class Diagram, Database Schema Mapping, Backend Source Code, Installation & Deployment Guide, System Requirements |
| **Omar Farg** | Frontend Developer | Frontend Source Code, Implementation Snapshots, README (Overview / Setup / How to Run It), Tools & Technologies Used |
| **Abdulsalam** | Software Tester (QA) | Activity Diagram, State Diagram, Test Plan, Test Cases |

---

## 2. REQUIREMENTS

### 2.1 Software Requirements Specification (SRS)

#### Functional Requirements (`FR-01` to `FR-14`)

| ID | Requirement Title | Specification |
| :--- | :--- | :--- |
| **FR-01** | Role-Based User Registration | Visitors shall register via `POST /api/auth/register` as `STUDENT` or `INSTRUCTOR`; attempts to register as `ADMIN` shall be rejected (`403`). |
| **FR-02** | Secure Login & Session Sync | Users shall authenticate via `POST /api/auth/login` using `bcryptjs` password comparison and receive a signed JWT (`7d`); `/api/auth/me` shall reject deactivated users (`is_active = FALSE`). |
| **FR-03** | Public Catalog Discovery | Visitors and logged-in users shall browse `APPROVED` courses only (`GET /api/courses`) with real-time keyword search (`search`) and dynamic category filtering (`category` + interactive pills). |
| **FR-04** | Course Syllabus Preview | Users shall inspect an approved course's description, instructor name, ordered lesson titles, and quiz summary via `GET /api/courses/:courseId` before enrolling. |
| **FR-05** | Instructor Course Creation & Editing | Instructors shall create courses (default `status = 'PENDING'`), edit metadata, or delete owned courses (`POST/PUT/DELETE /api/courses`). |
| **FR-06** | Ordered Lesson & Media URL Management | Instructors shall add, edit, and delete ordered lessons (`lesson_order > 0`) requiring at least one normalized YouTube embed URL or valid `https://` / Google Drive preview PDF URL; unsafe schemes (`javascript:`, `data:`) shall be rejected (`400`). |
| **FR-07** | Admin Course Moderation | Admins shall inspect all courses (`ALL`, `PENDING`, `APPROVED`, `REJECTED`) and approve or reject submissions via `PATCH /api/admin/courses/:courseId/status`. |
| **FR-08** | Admin User Account Governance | Admins shall list all accounts filtered by role and toggle `is_active` (`PATCH /api/admin/users/:userId/toggle-status`), while preventing self-deactivation (`400`). |
| **FR-09** | Student Course Enrollment | Authenticated students shall enroll in `APPROVED` courses once (`UNIQUE(student_id, course_id)`), receiving `403` for `PENDING`/`REJECTED` courses and `409` for duplicates. |
| **FR-10** | Lesson Completion & Progress Recalculation | Inside `learn.html`, students shall view Video, Reading PDF, or Both side-by-side and mark lessons complete idempotently; the backend shall recalculate `progress_percent = Math.round((completed / total) * 100)` inside an SQL transaction (also updating when lessons are added/deleted). |
| **FR-11** | Strict 100% Quiz Gate | Students shall be blocked (`403 Forbidden`) from fetching or submitting a course quiz while `progress_percent < 100`; once `100%`, `GET /api/quizzes/course/:courseId` shall return questions excluding `correct_option`. |
| **FR-12** | Instructor Quiz Builder & Question Editing | Instructors shall create one quiz per course (`POST /api/quizzes`), update title/passing score (`PUT /api/quizzes/:quizId`), and add, edit (text, 4 options, and `correct_option` via `PUT /api/quizzes/questions/:questionId`), or delete individual MCQ questions. |
| **FR-13** | Server-Side Auto-Grading & Retakes | `POST /api/quizzes/:quizId/submit` shall grade student answers strictly on the server using a duplicate-safe `Map`, compare against `passing_score`, return feedback, and permit unlimited retakes upon failure. |
| **FR-14** | Verifiable Certificate Generation & Printing | Passing students shall receive a persistent `CERT-XXXXXXXX` certificate record (`enrollment_id UNIQUE`), verifiable publicly via `GET /api/certificates/:certificateId` and printable on a single `1000px × 707px` A4 landscape page. |

#### Non-Functional Requirements
- **Performance:** Lightweight static assets with zero frontend bundler overhead; parameterized PostgreSQL queries supported by 6 composite/foreign-key indexes (`idx_courses_status_category`, `idx_courses_instructor_id`, `idx_lessons_course_order`, `idx_enrollments_student`, `idx_enrollments_course`, `idx_questions_quiz`), targeting `< 500ms` local and `< 2s` cloud API latency.
- **Security:**
  - Salted `bcryptjs` password hashing (10 rounds) and stateless HMAC-SHA JWT tokens.
  - Strict role enforcement (`roleMiddleware.js`), ownership verification helpers (`assertCourseOwner`, `assertQuizOwner`, `assertQuestionOwner`), and protection against self-admin lockouts.
  - Supabase PostgreSQL **Row Level Security (RLS)** enabled on all 8 tables (`relrowsecurity = true`) with `REVOKE ALL PRIVILEGES` executed for `anon` and `authenticated` roles.
  - XSS defense via `escapeHtml()` and `textContent` across all client rendering; strict exclusion of `correct_option` from student quiz responses.
- **Usability:** Cohesive Electric Azure (`#1A88F8`) and Midnight Navy (`#09152B`) palette synchronized with `CourseHub.png`; accessible custom select dropdowns, Lucide vector icons, live count-up KPIs, slide-in toast notifications, celebratory confetti on pass, keyboard Escape modal handling, and responsive mobile-to-desktop layouts.
- **Reliability:** Multi-statement mutations (`seedDatabase`, `addLesson`, `deleteLesson`, `markLessonCompleted`, `createQuiz`, `submitQuiz`) run inside PostgreSQL `BEGIN / COMMIT / ROLLBACK` transactions with `ON DELETE CASCADE` referential integrity and `CHECK` constraints.
- **Scalability:** Stateless REST API and externalized media links enable horizontal scaling across Vercel CDN, Render containers, and managed Supabase PostgreSQL without local disk state.

---

### 2.2 Use Case Diagram and Use Case Descriptions

![CourseHub Use Case Diagram](./diagrams/use-case-diagram.png)

#### Structured Use Case Descriptions

**UC-01: Browse, Search, Preview Courses & Verify Certificate**
- **Actor:** Visitor (Guest)
- **Preconditions:** Public web application (`index.html`, `course.html`, `certificate.html`) is reachable; at least one course holds `APPROVED` status.
- **Main Flow:**
  1. Visitor opens `index.html`; frontend requests `GET /api/courses` and `GET /api/courses/categories`.
  2. Visitor filters courses by typing keywords in `#catalog-search` or clicking category pills / `#catalog-category`.
  3. Visitor selects **Explore Course** to open `course.html?id=<courseId>`, reviewing curriculum lessons and quiz summary (`GET /api/courses/:courseId`).
  4. Optionally, Visitor opens `certificate.html?id=CERT-XXXXXXXX` to validate an issued credential publicly.
- **Postconditions:** Only `APPROVED` courses and safe public certificate metadata (excluding user email) are displayed.

**UC-02: Enroll, Complete Lessons, Pass Quiz & Earn Certificate**
- **Actor:** Student
- **Preconditions:** Student possesses an active account (`is_active = TRUE`, `role = 'STUDENT'`) and valid JWT token.
- **Main Flow:**
  1. Student clicks **Enroll for Free** on `course.html` (`POST /api/enrollments`), creating an enrollment with `progress_percent = 0`.
  2. Student launches `learn.html?courseId=<id>`, switching across Video, Reading PDF, or Both tabs.
  3. After completing each lesson, Student clicks **Mark Lesson Completed** (`POST /api/enrollments/:eid/lessons/:lid/complete`); backend updates `lesson_progress` and recalculates `progress_percent`.
  4. Once `progress_percent == 100`, the UI unlocks **Take Final Quiz** (`quiz.html`).
  5. Student answers all MCQ questions and submits (`POST /api/quizzes/:quizId/submit`); backend grades answers server-side and, when `score >= passing_score`, issues a unique `CERT-XXXXXXXX` certificate.
  6. Student opens `certificate.html?id=CERT-XXXXXXXX` and clicks **Print / Save as PDF**.
- **Postconditions:** Completion percentage, certificate record, and highest passing score persist in PostgreSQL; failed attempts permit retakes without issuing a certificate.

**UC-03: Author Courses, Curate Lessons & Manage Quizzes (Add / Edit / Delete Questions)**
- **Actor:** Instructor
- **Preconditions:** Instructor possesses an active `INSTRUCTOR` JWT session.
- **Main Flow:**
  1. Instructor submits **New Course** on `instructor-dashboard.html` (`POST /api/courses`), initializing `status = 'PENDING'`.
  2. Instructor opens **Lessons**, adding ordered lessons (`lesson_order`, normalized YouTube URL, and/or HTTPS/Drive PDF URL) or editing/deleting existing lessons.
  3. Instructor opens **Quiz** to create a course quiz (`POST /api/quizzes`), tune `title` / `passing_score` (`PUT /api/quizzes/:quizId`), add MCQ questions (`POST /api/quizzes/:quizId/questions`), click **Edit** on any existing question to revise its wording, options `A–D`, or `correct_option` (`PUT /api/quizzes/questions/:questionId`), or delete obsolete questions.
  4. Instructor inspects **Students** modal to view enrolled student progress and issued certificate IDs.
- **Postconditions:** Ownership checks restrict every modification to the course owner; adding/deleting lessons automatically recalculates all enrolled students' progress percentages.

**UC-04: Moderate Courses & Manage User Accounts**
- **Actor:** Admin
- **Preconditions:** Admin signs in with seeded `ADMIN` credentials and valid JWT.
- **Main Flow:**
  1. Admin opens `admin-dashboard.html`, viewing platform KPIs (*Pending*, *Approved*, *Users*, *Active*).
  2. In **Course Moderation**, Admin filters the queue (`ALL`, `PENDING`, `APPROVED`, `REJECTED`) and clicks **Approve** or **Reject** (`PATCH /api/admin/courses/:courseId/status`).
  3. In **User Management**, Admin filters accounts by role and clicks **Activate** or **Deactivate** (`PATCH /api/admin/users/:userId/toggle-status`).
- **Postconditions:** Approved courses appear immediately in the public catalog; deactivated users are blocked on login and on every subsequent JWT verification check (`403`).

---

## 3. SYSTEM ANALYSIS AND DESIGN

### 3.1 UML Diagrams

#### 1. Class Diagram
Models the 8 core persistent domain entities alongside platform security and URL normalization services (`verifyToken`, `requireRole`, `normalizeYouTubeUrl`, `normalizePdfUrl`, `escapeHtml`), showing visibility (`-`/`+`), types, controller operations, compositions, and multiplicities.

![CourseHub Class Diagram](./diagrams/class-diagram.png)

#### 2. Sequence Diagram
Details runtime collaboration across `Student`, `Frontend UI`, `Backend API`, and `PostgreSQL DB` from final lesson completion (`100%`), secure quiz retrieval without leaking `correct_option`, to server-side auto-grading and the `alt [score >= passing_score]` / `[else]` certification decision.

![CourseHub Sequence Diagram](./diagrams/sequence-diagram.png)

#### 3. Activity Diagram
Illustrates cross-role workflow across four horizontal swimlanes (`Instructor`, `Admin`, `CourseHub System`, `Student`), incorporating decision nodes (`Approved?`, `Progress == 100%?`, `Score >= Pass?`) and `fork`/`join` parallelism during dual video and PDF lesson study.

![CourseHub Activity Diagram](./diagrams/activity-diagram.png)

#### 4. State Diagram
Captures both stateful lifecycles enforced by PostgreSQL constraints and controller guards: (A) course moderation transitions (`Created -> PENDING -> APPROVED / REJECTED`), and (B) student enrollment progression (`Enrolled -> In Progress -> Quiz Unlocked -> Quiz Failed / Certified`).

![CourseHub State Diagram](./diagrams/state-diagram.png)

---

### 3.2 Data Design

#### ER Diagram (ERD)
CourseHub persists data across **8 Third Normal Form (3NF) tables** hosted on **Supabase PostgreSQL**, enforcing cascading cleanup (`ON DELETE CASCADE`), unique business keys, domain `CHECK` constraints, and database-level RLS isolation.

![CourseHub ER Diagram](./diagrams/er-diagram.png)

#### Database Schema (Relational Mapping)

Verified directly against `backend/db/schema.sql` and live Supabase `information_schema` / `pg_class` metadata:

**1. `users`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `user_id` | `SERIAL (integer)` | PK | `NOT NULL`, `nextval('users_user_id_seq')` |
| `full_name` | `VARCHAR(120)` | — | `NOT NULL` |
| `email` | `VARCHAR(255)` | UQ | `NOT NULL`, `UNIQUE` (`users_email_key`) |
| `password_hash` | `VARCHAR(255)` | — | `NOT NULL` |
| `role` | `VARCHAR(20)` | — | `NOT NULL`, `CHECK (role IN ('STUDENT','INSTRUCTOR','ADMIN'))` |
| `is_active` | `BOOLEAN` | — | `NOT NULL`, `DEFAULT TRUE` |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL`, `DEFAULT NOW()` |

**2. `courses`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `course_id` | `SERIAL (integer)` | PK | `NOT NULL`, `nextval('courses_course_id_seq')` |
| `instructor_id` | `INTEGER` | FK | `NOT NULL`, `REFERENCES users(user_id) ON DELETE CASCADE` |
| `title` | `VARCHAR(200)` | — | `NOT NULL` |
| `description` | `TEXT` | — | `NOT NULL` |
| `category` | `VARCHAR(80)` | — | `NOT NULL` |
| `status` | `VARCHAR(20)` | — | `NOT NULL`, `DEFAULT 'PENDING'`, `CHECK (status IN ('PENDING','APPROVED','REJECTED'))` |
| `created_at` | `TIMESTAMPTZ` | — | `NOT NULL`, `DEFAULT NOW()` |

**3. `lessons`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `lesson_id` | `SERIAL (integer)` | PK | `NOT NULL`, `nextval('lessons_lesson_id_seq')` |
| `course_id` | `INTEGER` | FK, UQ | `NOT NULL`, `REFERENCES courses(course_id) ON DELETE CASCADE` |
| `title` | `VARCHAR(200)` | — | `NOT NULL` |
| `video_url` | `TEXT` | — | Nullable (`CHECK` requires `video_url` or `pdf_url` non-empty) |
| `pdf_url` | `TEXT` | — | Nullable (`CHECK` ensures at least one media resource) |
| `lesson_order` | `INTEGER` | UQ | `NOT NULL`, `CHECK (lesson_order > 0)`, `UNIQUE(course_id, lesson_order)` |

**4. `enrollments`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `enrollment_id` | `SERIAL (integer)` | PK | `NOT NULL`, `nextval('enrollments_enrollment_id_seq')` |
| `student_id` | `INTEGER` | FK, UQ | `NOT NULL`, `REFERENCES users(user_id) ON DELETE CASCADE`, `UNIQUE(student_id, course_id)` |
| `course_id` | `INTEGER` | FK, UQ | `NOT NULL`, `REFERENCES courses(course_id) ON DELETE CASCADE` |
| `progress_percent` | `NUMERIC(5,2)` | — | `NOT NULL`, `DEFAULT 0`, `CHECK (progress_percent >= 0 AND progress_percent <= 100)` |
| `enrolled_at` | `TIMESTAMPTZ` | — | `NOT NULL`, `DEFAULT NOW()` |

**5. `lesson_progress`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `progress_id` | `SERIAL (integer)` | PK | `NOT NULL`, `nextval('lesson_progress_progress_id_seq')` |
| `enrollment_id` | `INTEGER` | FK, UQ | `NOT NULL`, `REFERENCES enrollments(enrollment_id) ON DELETE CASCADE`, `UNIQUE(enrollment_id, lesson_id)` |
| `lesson_id` | `INTEGER` | FK, UQ | `NOT NULL`, `REFERENCES lessons(lesson_id) ON DELETE CASCADE` |
| `is_completed` | `BOOLEAN` | — | `NOT NULL`, `DEFAULT TRUE` |
| `completed_at` | `TIMESTAMPTZ` | — | `NOT NULL`, `DEFAULT NOW()` |

**6. `quizzes`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `quiz_id` | `SERIAL (integer)` | PK | `NOT NULL`, `nextval('quizzes_quiz_id_seq')` |
| `course_id` | `INTEGER` | FK, UQ | `NOT NULL`, `UNIQUE`, `REFERENCES courses(course_id) ON DELETE CASCADE` |
| `title` | `VARCHAR(200)` | — | `NOT NULL` |
| `passing_score` | `NUMERIC(5,2)` | — | `NOT NULL`, `DEFAULT 60`, `CHECK (passing_score > 0 AND passing_score <= 100)` |

**7. `questions`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `question_id` | `SERIAL (integer)` | PK | `NOT NULL`, `nextval('questions_question_id_seq')` |
| `quiz_id` | `INTEGER` | FK | `NOT NULL`, `REFERENCES quizzes(quiz_id) ON DELETE CASCADE` |
| `question_text` | `TEXT` | — | `NOT NULL` |
| `option_a` | `TEXT` | — | `NOT NULL` |
| `option_b` | `TEXT` | — | `NOT NULL` |
| `option_c` | `TEXT` | — | `NOT NULL` |
| `option_d` | `TEXT` | — | `NOT NULL` |
| `correct_option` | `CHAR(1)` | — | `NOT NULL`, `CHECK (correct_option IN ('A','B','C','D'))` |

**8. `certificates`**
| Column | Type | Key | Constraints / Default |
| :--- | :--- | :---: | :--- |
| `certificate_id` | `VARCHAR(32)` | PK | `NOT NULL` (`CERT-XXXXXXXX`) |
| `enrollment_id` | `INTEGER` | FK, UQ | `NOT NULL`, `UNIQUE`, `REFERENCES enrollments(enrollment_id) ON DELETE CASCADE` |
| `final_score` | `NUMERIC(5,2)` | — | `NOT NULL`, `CHECK (final_score >= 0 AND final_score <= 100)` |
| `issued_at` | `TIMESTAMPTZ` | — | `NOT NULL`, `DEFAULT NOW()` |

**Performance Indexes & RLS Verification (Live Supabase State):**
- **Explicit Secondary Indexes:** `idx_courses_status_category`, `idx_courses_instructor_id`, `idx_lessons_course_order`, `idx_enrollments_student`, `idx_enrollments_course`, `idx_questions_quiz` (plus 14 system PK/UNIQUE indexes = 20 total indexes).
- **Row Level Security:** `ENABLE ROW LEVEL SECURITY` verified active (`relrowsecurity = TRUE`) on all 8 tables; `REVOKE ALL PRIVILEGES` confirmed (`0` PostgREST table privileges on `anon` and `authenticated`).
- **Live Seeded & Verified Sample Data:** 3 active users (`Admin`, `Dr. Sarah Mitchell`, `Alex Johnson`), 4 courses (3 `APPROVED`, 1 `PENDING`), 11 ordered lessons, 4 quizzes (18 total MCQ questions), 2 student enrollments, and live certificate `CERT-81B0A3EE` (`100.00%` on *Full-Stack Web Engineering Fundamentals*).

---

## 4. IMPLEMENTATION (SNAPSHOTS)

### 4.1 System Snapshots

#### 1. Home Page & Approved Course Catalog (`index.html`)
![Home Page and Approved Course Catalog](./snapshots/01-home-catalog.png)

#### 2. Login & Registration Pages (`login.html` & `register.html`)
![Login and Registration Pages](./snapshots/02-auth-login-register.png)

#### 3. Course Details & Syllabus Page (`course.html`)
![Course Details and Syllabus Page](./snapshots/03-course-details.png)

#### 4. Student Dashboard & Progress Tracking (`student-dashboard.html`)
![Student Dashboard and Progress Tracking](./snapshots/04-student-dashboard.png)

#### 5. Lesson Player — Video + PDF Viewer & Quiz Gate (`learn.html`)
![Lesson Player Video and PDF Dual View](./snapshots/05-lesson-player.png)

#### 6. Quiz Assessment & Pass Result Screen (`quiz.html`)
![Quiz Assessment and Pass Result Screen](./snapshots/06-quiz-assessment.png)

#### 7. Verified Printable Certificate (`certificate.html?id=CERT-81B0A3EE`)
![Verified Printable Certificate](./snapshots/07-certificate.png)

#### 8. Instructor Studio & Quiz Builder with Edit Question (`instructor-dashboard.html`)
![Instructor Studio Dashboard](./snapshots/08a-instructor-studio.png)
![Instructor Quiz Builder Edit Question Modal](./snapshots/08-instructor-quiz-builder.png)

#### 9. Admin Console — Course Moderation & User Management (`admin-dashboard.html`)
![Admin Course Moderation Queue](./snapshots/09-admin-dashboard.png)
![Admin User Management Table](./snapshots/09b-admin-users.png)

---

### 4.2 Source Code Highlights

GitHub Repository: https://github.com/AlaaZaitoon/CourseHub

#### Backend — Schema Constraints & RLS Hardening (`backend/db/schema.sql`)
```sql
CREATE TABLE IF NOT EXISTS questions (
    question_id    SERIAL PRIMARY KEY,
    quiz_id        INTEGER NOT NULL REFERENCES quizzes(quiz_id) ON DELETE CASCADE,
    question_text  TEXT    NOT NULL,
    option_a       TEXT    NOT NULL,
    option_b       TEXT    NOT NULL,
    option_c       TEXT    NOT NULL,
    option_d       TEXT    NOT NULL,
    correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D'))
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
-- (Enabled across all 8 tables with REVOKE ALL PRIVILEGES FROM anon, authenticated)
```

#### Backend — Transactional Progress Recalculation (`backend/utils/progressHelper.js`)
```javascript
async function recalculateEnrollmentProgress(client, enrollmentId) {
  const { rows: enrollmentRows } = await client.query(
    `SELECT enrollment_id, course_id FROM enrollments WHERE enrollment_id = $1`,
    [enrollmentId]
  );
  if (enrollmentRows.length === 0) return null;

  const { course_id: courseId } = enrollmentRows[0];
  const { rows: totalsRows } = await client.query(
    `SELECT
       (SELECT COUNT(*)::int FROM lessons WHERE course_id = $1) AS total_lessons,
       (SELECT COUNT(*)::int FROM lesson_progress lp
        JOIN lessons l ON l.lesson_id = lp.lesson_id
        WHERE lp.enrollment_id = $2 AND lp.is_completed = TRUE AND l.course_id = $1) AS completed_lessons`,
    [courseId, enrollmentId]
  );

  const totalLessons = totalsRows[0].total_lessons;
  const completedLessons = totalsRows[0].completed_lessons;
  const progressPercent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

  await client.query(
    `UPDATE enrollments SET progress_percent = $1 WHERE enrollment_id = $2`,
    [progressPercent, enrollmentId]
  );
  return { enrollment_id: enrollmentId, completed_lessons: completedLessons, total_lessons: totalLessons, progress_percent: progressPercent };
}
```

#### Backend — Ownership-Verified Question Editing & Server Grading (`backend/controllers/quizController.js`)
```javascript
const updateQuestion = asyncHandler(async (req, res) => {
  const questionId = parsePositiveId(req.params.questionId, 'question ID');
  await assertQuestionOwner(questionId, req.user.user_id);

  const q = validateQuestionPayload(req.body);
  const { rows } = await pool.query(
    `UPDATE questions
     SET question_text = $1, option_a = $2, option_b = $3,
         option_c = $4, option_d = $5, correct_option = $6
     WHERE question_id = $7
     RETURNING question_id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option`,
    [q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option, questionId]
  );

  res.status(200).json({
    success: true,
    message: 'Question updated successfully.',
    data: { question: rows[0] },
  });
});
```

#### Backend — Cryptographic Certificate ID Generator (`backend/utils/certGenerator.js`)
```javascript
const crypto = require('crypto');

function generateCertificateId() {
  return `CERT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

module.exports = { generateCertificateId };
```

#### Frontend — Shared API Wrapper & XSS Escaping (`frontend/js/api.js`)
```javascript
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
```

#### Frontend — Synchronous Auth Binding & Role Routing (`frontend/js/auth.js`)
```javascript
const ROLE_DASHBOARDS = {
  STUDENT: 'student-dashboard.html',
  INSTRUCTOR: 'instructor-dashboard.html',
  ADMIN: 'admin-dashboard.html',
};

function redirectByRole(role) {
  window.location.href = ROLE_DASHBOARDS[role] || 'index.html';
}

// CRITICAL: Bind login/register handlers synchronously before background session sync
document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  initLoginPage();
  initRegisterPage();
  if (getToken()) syncCurrentUser().then(() => renderNavbar());
});
```

#### Frontend — Gated MCQ Quiz Submission (`frontend/js/quiz.js`)
```javascript
const res = await apiRequest(`/quizzes/${encodeURIComponent(quizState.quiz.quiz_id)}/submit`, {
  method: 'POST',
  body: { answers },
});
renderResultCard(res.data, courseId);
```

#### Frontend — Fixed-Geometry A4 Certificate Scaling (`frontend/js/certificate.js`)
```javascript
const CERT_WIDTH = 1000;
const CERT_HEIGHT = 707;

function fitCertificateToViewport() {
  const mainEl = document.getElementById('certificate-main');
  const viewportEl = document.getElementById('certificate-viewport');
  const sheetEl = document.getElementById('certificate-sheet');
  if (!mainEl || !viewportEl || !sheetEl || viewportEl.classList.contains('hidden')) return;

  const styles = window.getComputedStyle(mainEl);
  const padX = (parseFloat(styles.paddingLeft) || 0) + (parseFloat(styles.paddingRight) || 0);
  const availableWidth = Math.max(260, mainEl.clientWidth - padX);
  const scale = Math.min(1, availableWidth / CERT_WIDTH);

  viewportEl.style.width = `${Math.round(CERT_WIDTH * scale)}px`;
  viewportEl.style.height = `${Math.round(CERT_HEIGHT * scale)}px`;
  sheetEl.style.transform = `scale(${scale})`;
}
```

---

### 4.3 README (Overview, Setup, How to Run It)

#### Project Overview
CourseHub is a modular 3-tier e-learning application built for Horus University (HUE) uniting **Students**, **Instructors**, and **Admins** around verified course authoring, embedded video/PDF delivery, real-time progress gating, MCQ auto-grading, and printable certificates.

#### Environment Setup
1. Ensure **Node.js `v18+`**, **npm `v9+`**, and a PostgreSQL or Supabase connection string are available.
2. Configure backend environment variables:
   ```bash
   cd CourseHub/backend
   npm install
   cp .env.example .env
   # Edit .env: PORT=5000, DATABASE_URL=<PostgreSQL URI>, JWT_SECRET=<64-char secret>, CORS_ORIGIN=http://localhost:5500
   ```
3. Verify `frontend/js/config.js` points to `http://localhost:5000/api` for `localhost` / `127.0.0.1` and your Render URL in production.

#### How to Run It
- **Option A — One-Click Windows Launcher:** Double-click `start-local.bat` from the repository root to start the Express API (`http://localhost:5000`), serve the static frontend (`http://localhost:5500`), and open `index.html`.
- **Option B — Manual Dual Terminal Startup:**
  - Terminal 1 (Backend): `cd CourseHub/backend && npm start` (runs `initDb()` automatically to verify `schema.sql` and seed empty databases).
  - Terminal 2 (Frontend): `npx serve CourseHub/frontend -l 5500`
- **Health Check:** `GET http://localhost:5000/api/health` returns `{ "success": true, "status": "ok", "database": "connected" }`.

#### Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@coursehub.com` | `Admin@123` |
| **Instructor** | `instructor@coursehub.com` | `Instructor@123` |
| **Student** | `student@coursehub.com` | `Student@123` |

---

### 4.4 Tools and Technologies Used

| Category | Technologies & Libraries |
| :--- | :--- |
| **Frontend Layer** | HTML5, CSS3 (`styles.css` custom scrollbars & `@media print`), Tailwind CSS (CDN + `tailwind-theme.js`), Vanilla JavaScript (`ES6+`), Lucide Icons (`lucide@latest`), Canvas Confetti (`1.9.3`), Inter / Plus Jakarta Sans / Playfair Display Google Fonts |
| **Backend Layer** | Node.js (`v24.15.0` verified), Express.js (`4.21.2`), `pg` (`8.13.3`), `jsonwebtoken` (`9.0.2`), `bcryptjs` (`2.4.3`), `cors` (`2.8.5`), `dotenv` (`16.4.7`), Node built-in `crypto`, `nodemon` (`3.1.9`) |
| **Database Layer** | Managed PostgreSQL (Supabase), 3NF schema (`schema.sql`), Row Level Security (RLS), `BEGIN/COMMIT/ROLLBACK` ACID transactions |
| **Cloud Hosting** | Vercel (Static Frontend), Render (Node.js Web Service), Supabase (Managed PostgreSQL) |
| **Testing & QA** | `@electric-sql/pglite` in-memory PostgreSQL integration suite, Node CLI syntax checks (`node --check`), DOM ID audit script, headless Google Chrome CDP E2E inspection |
| **Design & Documentation** | Canva, Draw.io, VS Code, Git / GitHub (`AlaaZaitoon/CourseHub`) |

---

## 5. TESTING

### 5.1 Test Plan
- **Scope:** End-to-end validation of authentication & JWT session checks, RBAC isolation, public catalog filtering, course/lesson CRUD, Admin moderation & user activation toggling, student progress calculation (`0%–100%`), strict `100%` quiz gating, server-side auto-grading, Instructor question editing (`PUT /api/quizzes/questions/:questionId`), certificate verification/printing, and Supabase RLS lockdown.
- **Approach:** Automated API/DB integration testing using `@electric-sql/pglite` (isolated full Express + SQL suite), static syntax (`node --check`) & HTML-to-JS DOM ID consistency checks (`DOM_IDS_CHECKED=126 MISSING=0`), live Supabase schema/RLS inspection, and headless Chrome DevTools browser walkthroughs across all 4 actors.
- **Environment:** Windows 11, Node.js `v24.15.0`, Express `4.21.2`, Supabase PostgreSQL & PGlite, Google Chrome (headless CDP), `http://localhost:5000` & `http://localhost:5500`.
- **Schedule:** Incremental verification after Increments 1, 2, and 3, plus regression verification following UI theme upgrades and the Edit Question feature release.

---

### 5.2 Test Cases

| Test ID | Test Scenario & Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-01** | **Health Endpoint:** Send `GET /api/health` against live backend. | HTTP `200`, `{ status: "ok", database: "connected" }`. | Returned HTTP `200` with `database: "connected"`. | **PASS** |
| **TC-02** | **Admin Self-Registration Guard:** Send `POST /api/auth/register` with `role: "ADMIN"`. | Request rejected with `403 Forbidden`. | API rejected self-registration with `403`. | **PASS** |
| **TC-03** | **Public Catalog Privacy:** Query `GET /api/courses` when `PENDING` course (`course_id = 3`) exists. | Only `APPROVED` courses returned (`3` approved; pending course hidden). | Catalog displayed exact `3` approved courses; course 3 remained hidden. | **PASS** |
| **TC-04** | **Instructor Course Creation (`PENDING`):** Log in as Instructor and create course via `POST /api/courses`. | Course saved with `status: "PENDING"` (`201 Created`). | Course created with `PENDING` status and pending Admin review badge. | **PASS** |
| **TC-05** | **Unsafe Lesson URL Rejection:** Submit `javascript:alert(1)` or non-YouTube URL to `POST /api/courses/:id/lessons`. | Rejected with `400 Bad Request` validation error. | Rejected cleanly with `400` without storing record. | **PASS** |
| **TC-06** | **Lesson Order Conflict Handling:** Insert duplicate `lesson_order` inside same course. | Rejected via `UNIQUE(course_id, lesson_order)` as `409 Conflict`. | Returned `409 Conflict` duplicate lesson order message. | **PASS** |
| **TC-07** | **Admin Course Moderation:** Log in as Admin (`admin-dashboard.html`) and approve/reject a course (`PATCH /api/admin/courses/:id/status`). | Course status updates (`200 OK`); `APPROVED` courses appear in public catalog. | Moderation queue updated and `3 Approved` / `1 Pending` stats reflected live. | **PASS** |
| **TC-08** | **Student Progress Gating (`0%` & `50%`):** Student enrolls and completes 1 of 2 lessons, then requests `GET /api/quizzes/course/:id` or `POST /submit`. | Progress equals `50%`; quiz endpoint blocks with `403 Forbidden`. | Verified in PGlite (`verify-increment3.js`): `gate0 = 403`, `gate50 = 403`, `submit50 = 403`. | **PASS** |
| **TC-09** | **Quiz Answer Confidentiality (`100%`):** Student reaches `100%` progress and fetches `GET /api/quizzes/course/:id`. | HTTP `200`, questions listed without `correct_option` field. | Asserted `studentQuestions.every(q => q.correct_option === undefined)`. | **PASS** |
| **TC-10** | **Edit Question — Owner Success (`PUT`):** Course owner Instructor updates `question_text`, options `A–D`, and `correct_option` (`A -> C`) via Quiz Builder modal or `PUT /api/quizzes/questions/:questionId`. | HTTP `200`, updated fields returned and displayed immediately in Quiz Builder & student grading. | PGlite verified `200` + `manageRes` returned `'C'`; Instructor UI displayed `Save Question` & prefilled Question #1. | **PASS** |
| **TC-11** | **Edit Question — Ownership & Validation Guards:** Non-owner Instructor calls `PUT /api/quizzes/questions/:id`, missing ID `999999`, or invalid `correct_option: 'Z'`. | Non-owner `403 Forbidden`, missing ID `404 Not Found`, invalid option `400 Bad Request`. | All three boundary status codes (`403`, `404`, `400`) asserted in `verify-increment3.js`. | **PASS** |
| **TC-12** | **Server-Side Grading Uses Updated Answer & Retake Flow:** Student submits old answer (`'A'`, `50%` fail), then fails (`0%`), then submits new answer (`'C'`, `100%` pass). | Failed attempts return `passed: false, certificate: null`; passing attempt returns `passed: true` + `CERT-XXXXXXXX` with idempotency on resubmit. | PGlite passed all 3 submission states (`50%`, `0%`, `100%`); live browser quiz submission rendered `Score: 100%`, confetti, and `CERT-81B0A3EE`. | **PASS** |
| **TC-13** | **Public Certificate Verification & Print Geometry:** Open `certificate.html?id=CERT-81B0A3EE` and inspect verification API + DOM geometry. | API hides private email (`undefined`), shows `Alex Johnson`, `100%`; `#certificate-sheet` maintains `1000px × 707px` fixed print canvas. | `publicVerify` passed privacy checks; live `certificate.html` rendered `CERT-81B0A3EE` cleanly. | **PASS** |
| **TC-14** | **Admin Account Deactivation & Self-Lock Guard:** Admin toggles user `is_active` off or attempts self-deactivation. | Target user blocked (`403`) on login & `/me`; self-deactivation rejected (`400`). | Verified in `authMiddleware.js`, `adminController.js`, and live Admin User Management console. | **PASS** |
| **TC-15** | **Supabase RLS & Frontend Hygiene Checks:** Inspect live Supabase RLS policies/grants and run `node --check` + static DOM ID audit. | All 8 tables have `rls_enabled = true`, `0` privileges on `anon`/`authenticated`, `0` syntax errors, `MISSING=0` DOM IDs. | Verified live on Supabase (`0` anon/auth grants) and static checks (`DOM_IDS_CHECKED=126 MISSING=0`, `SYNTAX_OK`). | **PASS** |

---

## 6. DEPLOYMENT AND OPERATIONS

### 6.1 Installation and Deployment Guide

CourseHub separates deployment across three free-tier managed platforms (`Supabase -> Render -> Vercel`).

#### A. Local Development & One-Click Launch
1. Install dependencies in `/backend` (`npm install`) and copy `.env.example` to `.env` with valid `DATABASE_URL`, `JWT_SECRET`, `PORT=5000`, and `CORS_ORIGIN=http://localhost:5500`.
2. Double-click `start-local.bat` (or manually start `npm start` in `/backend` and `npx serve frontend -p 5500`).
3. On startup, `initDb()` applies `schema.sql` and seeds demo users/courses if `users` is empty.

#### B. Step 1 — Provision PostgreSQL on Supabase
1. Create a free Supabase project (`coursehub-db`) and select the **Session Pooler URI** (IPv4-compatible, port `5432`) appending `?sslmode=require`.
2. Let `backend/db/initDb.js` initialize all 8 tables, performance indexes, and RLS lockdown automatically on first backend startup (verified zero privileges on `anon` and `authenticated` PostgREST roles).

#### C. Step 2 — Deploy `/backend` on Render
1. Connect `https://github.com/AlaaZaitoon/CourseHub` in Render -> **New Web Service**.
2. Set **Root Directory:** `backend`, **Build Command:** `npm install`, **Start Command:** `npm start`, **Health Check Path:** `/api/health`.
3. Configure Environment Variables: `NODE_ENV=production`, `DATABASE_URL=<Supabase Session Pooler URI>`, `JWT_SECRET=<64-char secret>`, `JWT_EXPIRES_IN=7d`, and `CORS_ORIGIN=<Vercel URL>`.

#### D. Step 3 — Deploy `/frontend` on Vercel & Lock CORS
1. Update the production branch of `frontend/js/config.js` to point to your live Render URL (`https://<service>.onrender.com/api`).
2. Import the repository into Vercel with **Framework Preset:** `Other` and **Root Directory:** `frontend` (no build command needed).
3. Copy the resulting `https://<app>.vercel.app` domain back into Render's `CORS_ORIGIN` variable so production cross-origin API calls are strictly restricted.

---

### 6.2 System Requirements

#### Hardware Requirements
- **Development / CI Machine:** Dual-core x64/ARM64 CPU (1.8 GHz+), 4 GB RAM minimum (8 GB recommended), 1 GB free disk space, stable broadband internet for Supabase & external media testing.
- **Cloud Hosting Footprint:** Shared vCPU / 512 MB RAM container tier (Render Free Web Service) and 500 MB managed PostgreSQL storage (Supabase Free Plan).
- **Client End-User Devices:** Any modern desktop, laptop, tablet, or smartphone (`>= 320px` viewport width; `A4 Landscape` printer or OS PDF print driver for physical/PDF certificate export).

#### Software Requirements
- **Server Runtime & Dependencies:** Windows 10/11 or Linux, **Node.js `v18+`** (`v24.15.0` verified), **npm `v9+`**, PostgreSQL `v15+`, Express `4.21.2`, `pg` `8.13.3`, `jsonwebtoken` `9.0.2`, `bcryptjs` `2.4.3`, `cors` `2.8.5`, `dotenv` `16.4.7`.
- **Client Browser:** Modern evergreen browser with ES6, Fetch API, LocalStorage, and CSS Print support (Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari).
