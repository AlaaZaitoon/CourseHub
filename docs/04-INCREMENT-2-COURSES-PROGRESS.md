# 04 — Increment 2: Course Management, Moderation & Progress Engine

## 1. Increment Goal & Exit Criteria

By the end of **Increment 2**, the platform must support the full end-to-end learning & moderation loop:
1. **Instructors** can create courses (defaulting to `PENDING`), edit their own courses, add/edit/delete ordered lessons (YouTube Embed URLs + Google Drive PDF URLs), and monitor enrolled students' progress.
2. **Admins** can view all courses across statuses, approve or reject courses (`APPROVED` / `REJECTED`), list all registered users, and toggle `is_active` (immediately blocking deactivated users from logging in or using existing JWTs).
3. **Students** can enroll in `APPROVED` courses, watch embedded YouTube videos and Google Drive PDFs inside a dedicated lesson player, mark lessons as completed, and see `progress_percent` automatically recalculated on the backend (`Math.round((completed_lessons / total_lessons) * 100)`).

---

## 2. Backend Implementation Checklist

### Step 2.1 — URL Normalization & Validation Utility
- [ ] Create `backend/utils/urlValidator.js`:
  - `normalizeYouTubeUrl(url)`:
    - Accepts `youtube.com/watch?v=<id>`, `youtu.be/<id>`, `youtube.com/embed/<id>`, or `youtube-nocookie.com/embed/<id>`.
    - Extracts the 11-char video ID cleanly and returns `https://www.youtube.com/embed/<id>`.
    - Rejects non-YouTube domains or non-HTTPS/HTTP protocols (blocks `javascript:` XSS).
  - `normalizePdfUrl(url)`:
    - Explicitly blocks unsafe protocols (`javascript:`, `data:`, `vbscript:`, `file:`) and rejects non-HTTPS URLs.
    - If the URL is a Google Drive file link (`drive.google.com/file/d/<id>/view...` or `/edit...`), normalizes it to `https://drive.google.com/file/d/<id>/preview` for seamless iframe embedding.
    - Allows **any other valid `https://` document URL** unchanged so external PDF links work smoothly during live demos.

### Step 2.2 — Instructor Course & Lesson Endpoints
Mounted under `/api/courses` and `/api/lessons` (all require `verifyToken` + `requireRole('INSTRUCTOR')` unless noted):

| Method | Endpoint | Access | Body / Params | Behavior & Validation |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/courses` | `INSTRUCTOR` | `{ title, description, category }` | Inserts course with `instructor_id = req.user.user_id` and forced `status = 'PENDING'`. Returns `201`. |
| `GET` | `/api/courses/instructor/my-courses` | `INSTRUCTOR` | — | Lists all courses owned by `req.user.user_id` (`PENDING`, `APPROVED`, `REJECTED`) with `lesson_count`, `enrolled_count`, and `has_quiz`. |
| `PUT` | `/api/courses/:courseId` | `INSTRUCTOR` (Owner) | `{ title, description, category }` | Verifies `course.instructor_id === req.user.user_id` (`403` if not owner). Updates metadata. |
| `DELETE` | `/api/courses/:courseId` | `INSTRUCTOR` (Owner) | `:courseId` | Verifies ownership, deletes course (`CASCADE` removes lessons, enrollments, quizzes). |
| `GET` | `/api/courses/:courseId/students` | `INSTRUCTOR` (Owner) | `:courseId` | Verifies ownership; returns list of enrolled students (`user_id`, `full_name`, `email`, `progress_percent`, `enrolled_at`, `certificate_id`, `final_score`). |
| `POST` | `/api/courses/:courseId/lessons` | `INSTRUCTOR` (Owner) | `{ title, video_url, pdf_url, lesson_order }` | Verifies ownership; validates & normalizes `video_url` and `pdf_url` (at least one required); enforces positive integer `lesson_order` (handles `23505` duplicate order cleanly with `409`). Recalculates `progress_percent` for any existing enrollments on that course. |
| `PUT` | `/api/lessons/:lessonId` | `INSTRUCTOR` (Owner) | `{ title, video_url, pdf_url, lesson_order }` | Joins `lessons -> courses` to confirm `instructor_id === req.user.user_id`; validates URLs and updates lesson. |
| `DELETE` | `/api/lessons/:lessonId` | `INSTRUCTOR` (Owner) | `:lessonId` | Joins `lessons -> courses` to verify ownership; deletes lesson inside a transaction and recalculates `progress_percent` for remaining lessons across all enrollments of that course. |

### Step 2.3 — Admin Moderation & User Endpoints (`/api/admin`)
All endpoints require `verifyToken` + `requireRole('ADMIN')`:

| Method | Endpoint | Body / Query | Behavior & Validation |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/courses` | `?status=PENDING\|APPROVED\|REJECTED` | Returns all courses with instructor `full_name`, `email`, `lesson_count`, and `enrolled_count`, ordered by `created_at DESC`. |
| `PATCH` | `/api/admin/courses/:courseId/status` | `{ status: 'APPROVED' \| 'REJECTED' }` | Validates status is strictly `'APPROVED'` or `'REJECTED'` (`400` otherwise). Updates course and returns updated record. |
| `GET` | `/api/admin/users` | `?role=STUDENT\|INSTRUCTOR\|ADMIN` | Returns all users (`user_id`, `full_name`, `email`, `role`, `is_active`, `created_at` — **never `password_hash`**). |
| `PATCH` | `/api/admin/users/:userId/toggle-status` | — | Prevents admin from deactivating their own account (`req.user.user_id === Number(userId)` -> `400`). Flips `is_active = NOT is_active` and returns updated user. |

### Step 2.4 — Student Enrollment & Progress Endpoints (`/api/enrollments`)
All endpoints require `verifyToken` + `requireRole('STUDENT')`:

| Method | Endpoint | Body / Params | Behavior & Validation |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/enrollments` | `{ course_id }` | Checks course exists and `status === 'APPROVED'` (`403`/`400` if `PENDING`/`REJECTED`). Inserts into `enrollments` (`409` if already enrolled). Returns `201`. |
| `GET` | `/api/enrollments/my-courses` | — | Lists all enrollments for `req.user.user_id` with course title, category, instructor name, `progress_percent`, `total_lessons`, `completed_lessons`, `has_quiz`, and `certificate_id`. |
| `GET` | `/api/enrollments/course/:courseId` | `:courseId` | Fetches the student's enrollment for `:courseId` (`404` if not enrolled). Returns enrollment details, ordered lessons (including `video_url`, `pdf_url`, and `is_completed` boolean per lesson), `quiz` metadata (without questions), and `certificate` if earned. |
| `POST` | `/api/enrollments/:enrollmentId/lessons/:lessonId/complete` | `:enrollmentId`, `:lessonId` | Runs inside SQL transaction (`BEGIN ... COMMIT`):<br>1. Verifies `enrollment.student_id === req.user.user_id`.<br>2. Verifies `lesson.course_id === enrollment.course_id`.<br>3. `INSERT INTO lesson_progress (enrollment_id, lesson_id, is_completed) VALUES ($1, $2, TRUE) ON CONFLICT (enrollment_id, lesson_id) DO NOTHING`.<br>4. Queries `completed_lessons` (count of `lesson_progress` joined with `lessons` for that course) and `total_lessons` (count of `lessons` for that course).<br>5. Calculates `progress = total_lessons === 0 ? 0 : Math.round((completed_lessons / total_lessons) * 100)`.<br>6. Updates `enrollments.progress_percent = progress` and returns `{ enrollment_id, lesson_id, completed_lessons, total_lessons, progress_percent }`. |

---

## 3. Frontend Implementation Checklist

### Step 2.5 — Course Detail Enroll Button (`frontend/js/course-detail.js`)
- [ ] Update `course.html` CTA state dynamically:
  - Guest user: `"Login as Student to Enroll"` -> `login.html`.
  - Logged-in `STUDENT` not yet enrolled: `"Enroll in Course (Free)"` -> calls `POST /api/enrollments`, redirects to `learn.html?courseId=<id>`.
  - Logged-in `STUDENT` already enrolled: `"Continue Learning"` -> `learn.html?courseId=<id>`.
  - Logged-in `INSTRUCTOR` / `ADMIN`: displays informational badge (cannot enroll as student).

### Step 2.6 — Student Dashboard & Lesson Player
- [ ] Create `frontend/student-dashboard.html` + `frontend/js/student.js`:
  - Protected with `requireAuth(['STUDENT'])`.
  - Displays enrolled courses with animated Tailwind progress bars (`0%`–`100%`), `"Continue Learning"` button, `"Take Quiz"` button (unlocked at `100%`), and `"View Certificate"` link when earned.
- [ ] Create `frontend/learn.html` (wired via `frontend/js/student.js`):
  - Two-column layout:
    - **Left/Main Panel:** Active lesson title, responsive 16:9 YouTube `<iframe>` (when `video_url` exists), embedded Google Drive PDF `<iframe>` + `"Open PDF in New Tab"` fallback link (when `pdf_url` exists), and **"Mark Lesson Completed"** button (changes to green `"Completed ✓"` state once done).
    - **Right Sidebar:** Overall course progress bar (`progress_percent%`), ordered lesson checklist showing completion icons, and **"Proceed to Final Quiz"** CTA (disabled with lock tooltip `"Complete 100% of lessons to unlock the quiz"` when `< 100%`, enabled when `progress_percent === 100`).

### Step 2.7 — Instructor Dashboard (`frontend/instructor-dashboard.html` + `frontend/js/instructor.js`)
- [ ] Protected with `requireAuth(['INSTRUCTOR'])`.
- [ ] **"Create New Course" Form:** Title, Category (select/custom), Description -> submits to `POST /api/courses` (shows `PENDING` status badge immediately).
- [ ] **My Courses List:** Displays status badge (`PENDING` yellow, `APPROVED` green, `REJECTED` red), lesson count, enrolled count, and action buttons:
  - **Manage Lessons Drawer/Modal:** List ordered lessons, add new lesson (`title`, `video_url`, `pdf_url`, `lesson_order`), edit or delete lesson.
  - **Enrolled Students Drawer/Modal:** Table of students enrolled in the selected course with their `progress_percent` progress bar and certificate status.
  - **Manage Quiz Button:** Placeholder/link ready for Increment 3.

### Step 2.8 — Admin Dashboard (`frontend/admin-dashboard.html` + `frontend/js/admin.js`)
- [ ] Protected with `requireAuth(['ADMIN'])`.
- [ ] **Tab 1 — Course Moderation Queue:** Filter by status (`All`, `PENDING`, `APPROVED`, `REJECTED`). Displays course title, category, instructor, lesson count, status badge, and **Approve** / **Reject** buttons calling `PATCH /api/admin/courses/:courseId/status`.
- [ ] **Tab 2 — User Management:** Table of all users (Name, Email, Role badge, Status badge `Active` / `Deactivated`), with **Activate / Deactivate** toggle button calling `PATCH /api/admin/users/:userId/toggle-status` (disabled on the admin's own row).

---

## 4. Increment 2 Verification Gate

Before proceeding to Increment 3, verify:
1. Instructor creates a new course -> status is `PENDING` and does **not** appear in `GET /api/courses`.
2. Admin approves the course -> course immediately appears in the public catalog (`index.html`).
3. Instructor adds 2 lessons (valid YouTube + Google Drive PDF URLs); invalid non-YouTube/non-Drive URLs are rejected (`400`).
4. Student enrolls, opens `learn.html`, marks Lesson 1 completed -> backend returns `progress_percent: 50`; marks Lesson 2 completed -> backend returns `progress_percent: 100`.
5. Admin deactivates `student@coursehub.com` -> student's existing token receives `403`, and new login attempts return `403`. Admin re-activates the account -> access is restored.
6. Instructor adds a lesson with a general `https://` PDF link -> accepted; adding `javascript:alert(1)` or `data:text/html,...` -> rejected (`400`).
