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

-- ============================================================================
-- Security Hardening (Supabase RLS & PostgREST Lockdown)
-- Backend connects via privileged PostgreSQL role; public anon/authenticated
-- PostgREST roles have zero direct access to application tables.
-- ============================================================================
ALTER TABLE users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses         ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons         ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments     ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates    ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL PRIVILEGES ON TABLE
            users, courses, lessons, enrollments, lesson_progress, quizzes, questions, certificates
            FROM anon;
        REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
    END IF;

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL PRIVILEGES ON TABLE
            users, courses, lessons, enrollments, lesson_progress, quizzes, questions, certificates
            FROM authenticated;
        REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM authenticated;
    END IF;
END $$;
