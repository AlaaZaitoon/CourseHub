# 02 — Database Design (PostgreSQL 3NF Schema)

## 1. Entity-Relationship Overview

CourseHub uses **8 normalized tables (Third Normal Form — 3NF)** hosted on **Supabase (PostgreSQL)**. Every entity has an explicit primary key, referential integrity via `ON DELETE CASCADE`, uniqueness guarantees on natural keys, and database-level `CHECK` constraints for valid domain states.

```text
users (user_id)
  ├──< courses (instructor_id -> user_id)
  │      ├──< lessons (course_id -> course_id)
  │      ├──  quizzes (course_id -> course_id, UNIQUE 1:1)
  │      │      └──< questions (quiz_id -> quiz_id)
  │      └──< enrollments (course_id -> course_id)
  └──< enrollments (student_id -> user_id, UNIQUE(student_id, course_id))
         ├──< lesson_progress (enrollment_id -> enrollment_id, lesson_id -> lesson_id)
         └──  certificates (enrollment_id -> enrollment_id, UNIQUE 1:1)
```

### Cardinality Summary
- **User (`INSTRUCTOR`) → Courses:** `1 : N`
- **User (`STUDENT`) ↔ Courses (via `enrollments`):** `M : N` with `UNIQUE(student_id, course_id)`
- **Course → Lessons:** `1 : N` ordered by `lesson_order` (`UNIQUE(course_id, lesson_order)`)
- **Enrollment ↔ Lesson (via `lesson_progress`):** `M : N` with `UNIQUE(enrollment_id, lesson_id)`
- **Course → Quiz:** `1 : 0..1` (`course_id` is `UNIQUE` in `quizzes`)
- **Quiz → Questions:** `1 : N`
- **Enrollment → Certificate:** `1 : 0..1` (`enrollment_id` is `UNIQUE` in `certificates`)

---

## 2. Full PostgreSQL DDL (`backend/db/schema.sql`)

The schema script is idempotent (`CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`) so it runs safely on every backend boot.

```sql
-- ============================================================================
-- CourseHub PostgreSQL Schema (3NF)
-- ============================================================================

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
    user_id       SERIAL PRIMARY KEY,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL CHECK (role IN ('STUDENT', 'INSTRUCTOR', 'ADMIN')),
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. COURSES
CREATE TABLE IF NOT EXISTS courses (
    course_id     SERIAL PRIMARY KEY,
    instructor_id INTEGER      NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title         VARCHAR(200) NOT NULL,
    description   TEXT         NOT NULL,
    category      VARCHAR(80)  NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                  CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 3. LESSONS
CREATE TABLE IF NOT EXISTS lessons (
    lesson_id     SERIAL PRIMARY KEY,
    course_id     INTEGER      NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    title         VARCHAR(200) NOT NULL,
    video_url     TEXT,
    pdf_url       TEXT,
    lesson_order  INTEGER      NOT NULL CHECK (lesson_order > 0),
    UNIQUE (course_id, lesson_order),
    CHECK (
        COALESCE(NULLIF(TRIM(video_url), ''), NULLIF(TRIM(pdf_url), '')) IS NOT NULL
    )
);

-- 4. ENROLLMENTS
CREATE TABLE IF NOT EXISTS enrollments (
    enrollment_id    SERIAL PRIMARY KEY,
    student_id       INTEGER      NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    course_id        INTEGER      NOT NULL REFERENCES courses(course_id) ON DELETE CASCADE,
    progress_percent NUMERIC(5,2) NOT NULL DEFAULT 0
                     CHECK (progress_percent >= 0 AND progress_percent <= 100),
    enrolled_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, course_id)
);

-- 5. LESSON PROGRESS
CREATE TABLE IF NOT EXISTS lesson_progress (
    progress_id   SERIAL PRIMARY KEY,
    enrollment_id INTEGER     NOT NULL REFERENCES enrollments(enrollment_id) ON DELETE CASCADE,
    lesson_id     INTEGER     NOT NULL REFERENCES lessons(lesson_id) ON DELETE CASCADE,
    is_completed  BOOLEAN     NOT NULL DEFAULT TRUE,
    completed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (enrollment_id, lesson_id)
);

-- 6. QUIZZES (One quiz per course)
CREATE TABLE IF NOT EXISTS quizzes (
    quiz_id       SERIAL PRIMARY KEY,
    course_id     INTEGER      NOT NULL UNIQUE REFERENCES courses(course_id) ON DELETE CASCADE,
    title         VARCHAR(200) NOT NULL,
    passing_score NUMERIC(5,2) NOT NULL DEFAULT 60
                  CHECK (passing_score > 0 AND passing_score <= 100)
);

-- 7. QUESTIONS (4-option MCQ)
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

-- 8. CERTIFICATES
CREATE TABLE IF NOT EXISTS certificates (
    certificate_id VARCHAR(32)  PRIMARY KEY,
    enrollment_id  INTEGER      NOT NULL UNIQUE REFERENCES enrollments(enrollment_id) ON DELETE CASCADE,
    final_score    NUMERIC(5,2) NOT NULL CHECK (final_score >= 0 AND final_score <= 100),
    issued_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Performance Indexes for Frequent Query Paths
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_courses_status_category ON courses (status, category);
CREATE INDEX IF NOT EXISTS idx_courses_instructor_id   ON courses (instructor_id);
CREATE INDEX IF NOT EXISTS idx_lessons_course_order    ON lessons (course_id, lesson_order);
CREATE INDEX IF NOT EXISTS idx_enrollments_student     ON enrollments (student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course      ON enrollments (course_id);
CREATE INDEX IF NOT EXISTS idx_questions_quiz          ON questions (quiz_id);
```

---

## 3. Data Integrity & Normalization Notes

1. **1NF / 2NF / 3NF Compliance:**
   - Every column is atomic (no comma-separated lesson lists or JSON blobs for quiz options).
   - Non-key attributes depend exclusively on each table's full primary key.
   - `progress_percent` in `enrollments` is a controlled derived cache updated exclusively by the backend within the same SQL transaction as `lesson_progress` mutations (`Math.round((completed_lessons / total_lessons) * 100)`), ensuring fast dashboard reads without losing source-of-truth consistency.
2. **Lesson-Course Alignment Guard:**
   - Before inserting into `lesson_progress`, the backend controller verifies that `lessons.course_id === enrollments.course_id` so a student cannot mark lessons from another course complete under a valid `enrollment_id`.
3. **Certificate ID Generation:**
   - `certificate_id` uses format `CERT-` followed by 8 uppercase hexadecimal characters generated via Node's `crypto.randomBytes(4).toString('hex').toUpperCase()` (e.g., `CERT-7F3A91C2`), guaranteeing high entropy and collision resistance.

---

## 4. Automatic DB Initializer & Seed Data Specification

On backend startup (`server.js` -> `initDb()`):
1. Connect to PostgreSQL via `DATABASE_URL`.
2. Execute `schema.sql` inside a safe startup routine.
3. Check whether `users` table is empty (`SELECT COUNT(*) FROM users`).
4. If empty (`count === 0`), run `seed.js` inside a single transaction (`BEGIN ... COMMIT`, with `ROLLBACK` on error) to insert:

### A. Demo Accounts (Hashed via `bcryptjs` with 10 salt rounds)
| Full Name | Email | Plaintext Demo Password | Role | `is_active` |
| :--- | :--- | :--- | :--- | :---: |
| `CourseHub Administrator` | `admin@coursehub.com` | `Admin@123` | `ADMIN` | `TRUE` |
| `Dr. Sarah Mitchell` | `instructor@coursehub.com` | `Instructor@123` | `INSTRUCTOR` | `TRUE` |
| `Alex Johnson` | `student@coursehub.com` | `Student@123` | `STUDENT` | `TRUE` |

### B. Sample Courses (2 Complete `APPROVED` Courses + 1 `PENDING` Course Owned by `instructor@coursehub.com`)
All seeded video URLs use real, publicly embeddable educational YouTube videos, and all seeded document URLs use valid public `https://` PDF links so the embedded player works immediately without "Video unavailable" errors.

1. **Course 1 (`APPROVED`) — `"Full-Stack Web Engineering Fundamentals"`**
   - **Category:** `Web Development`
   - **Status:** `APPROVED`
   - **Lessons (3 ordered lessons):**
     1. `Introduction to Programming & Web Architecture` — Video: `https://www.youtube.com/embed/zOjov-2OZ0E` | PDF: `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`
     2. `Relational Databases & SQL Fundamentals` — Video: `https://www.youtube.com/embed/HXV3zeQKqGY` | PDF: `https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf`
     3. `APIs, Python & Backend Problem Solving` — Video: `https://www.youtube.com/embed/rfscVS0vtbw` | PDF: `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`
   - **Quiz:** `"Web Engineering Final Assessment"` (`passing_score = 60`)
   - **Questions (5 MCQ questions with options A/B/C/D and `correct_option`)**

2. **Course 2 (`APPROVED`) — `"Digital Transformation & Cloud Strategy"`**
   - **Category:** `Digital Transformation`
   - **Status:** `APPROVED`
   - **Lessons (3 ordered lessons):**
     1. `Cloud Computing & Modern Infrastructure` — Video: `https://www.youtube.com/embed/M988_fsOSWo` | PDF: `https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf`
     2. `APIs & Microservices in Enterprise Systems` — Video: `https://www.youtube.com/embed/GZvSYJDk-us` | PDF: `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`
     3. `Cybersecurity & Data Governance Basics` — Video: `https://www.youtube.com/embed/inWWhr5tnEA` | PDF: `https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf`
   - **Quiz:** `"Digital Transformation Mastery Quiz"` (`passing_score = 70`)
   - **Questions (5 MCQ questions with options A/B/C/D and `correct_option`)**

3. **Course 3 (`PENDING`) — `"AI & Data Analytics for Business Leaders"`**
   - **Category:** `Data Science`
   - **Status:** `PENDING` *(excluded from public catalog; immediately available in Admin approval queue for moderation testing)*
   - **Lessons (2 ordered lessons):**
     1. `Data Analytics Pipeline Overview` — Video: `https://www.youtube.com/embed/ua-CiDNNj30` | PDF: `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`
     2. `Applied Machine Learning Concepts` — Video: `https://www.youtube.com/embed/i_LwzRVP7bg` | PDF: `https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf`
   - **Quiz:** `"Data Analytics Readiness Check"` (`passing_score = 60`, 3 MCQ questions)
