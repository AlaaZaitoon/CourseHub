# 05 — Increment 3: Quizzes, Auto-Grading & Printable Certificates

## 1. Increment Goal & Exit Criteria

By the end of **Increment 3**, the platform delivers the complete assessment and certification pipeline:
1. **Instructors** can create and edit an MCQ quiz (`title`, `passing_score`, and multiple 4-option `A/B/C/D` questions) for each of their courses (`1:1` per course).
2. **Students** are strictly gated by the backend from fetching or submitting a quiz until `enrollments.progress_percent >= 100`.
3. Quiz questions returned to students **never expose `correct_option`**; grading happens strictly on the server inside `POST /api/quizzes/:quizId/submit`.
4. Students who pass (`score >= passing_score`) automatically receive a persistent, uniquely identified certificate (`CERT-XXXXXXXX`) stored in `certificates`.
5. Students (and verification viewers) can render and print a clean, professional **Certificate of Completion** via `certificate.html` using CSS `@media print`.

---

## 2. Backend Implementation Checklist

### Step 3.1 — Certificate ID Utility (`backend/utils/certGenerator.js`)
- [ ] Use Node's built-in `crypto` module (`const crypto = require('crypto')`):
  ```js
  function generateCertificateId() {
    return `CERT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }
  ```
- [ ] Format example: `CERT-9A4E21B8`.

### Step 3.2 — Quiz Endpoints (`/api/quizzes`)

| Method | Endpoint | Access | Request / Params | Business Rules & Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/quizzes` | `INSTRUCTOR` (Owner) | `{ course_id, title, passing_score, questions: [{ question_text, option_a, option_b, option_c, option_d, correct_option }] }` | Verifies instructor owns `course_id`. Validates `passing_score` (`1`–`100`), at least `1` question, all 4 options non-empty, and `correct_option` in `['A','B','C','D']`. Uses a transaction to insert the quiz (`409` if course already has a quiz, or supports updating via `PUT /api/quizzes/:quizId`) and inserts all questions. |
| `GET` | `/api/quizzes/course/:courseId/manage` | `INSTRUCTOR` (Owner) | `:courseId` | Verifies ownership; returns quiz metadata + full questions **including `correct_option`** so the instructor can review/manage them. |
| `POST` | `/api/quizzes/:quizId/questions` | `INSTRUCTOR` (Owner) | `{ question_text, option_a, option_b, option_c, option_d, correct_option }` | Verifies quiz belongs to instructor's course; adds a new MCQ question (`201`). |
| `PUT` | `/api/quizzes/questions/:questionId` | `INSTRUCTOR` (Owner) | `{ question_text, option_a, option_b, option_c, option_d, correct_option }` | Verifies ownership through `questions -> quizzes -> courses`; updates question text, options, and `correct_option` (`200`). |
| `PUT` | `/api/quizzes/:quizId` | `INSTRUCTOR` (Owner) | `{ title, passing_score }` | Updates quiz title and/or passing threshold. |
| `DELETE` | `/api/quizzes/questions/:questionId` | `INSTRUCTOR` (Owner) | `:questionId` | Verifies ownership through `questions -> quizzes -> courses`; deletes the question. |
| `GET` | `/api/quizzes/course/:courseId` | `STUDENT` (Enrolled + 100%) | `:courseId` | 1. Checks `enrollments` for `(req.user.user_id, courseId)`. If not enrolled -> `403`.<br>2. Checks `Number(enrollment.progress_percent) >= 100`. If `< 100` -> `403` (`"Complete 100% of course lessons before attempting the quiz."`).<br>3. Queries quiz and questions selecting **ONLY** `question_id, question_text, option_a, option_b, option_c, option_d` (**excludes `correct_option`**).<br>4. Also includes `existing_certificate` (if already passed) so UI can show earned certificate status. |
| `POST` | `/api/quizzes/:quizId/submit` | `STUDENT` (Enrolled + 100%) | `{ answers: [{ question_id, selected_option }] }` | Runs inside transaction:<br>1. Looks up quiz -> `course_id`, then looks up student's `enrollment` for `(req.user.user_id, course_id)`.<br>2. Enforces `Number(enrollment.progress_percent) >= 100` (`403` otherwise).<br>3. Fetches all `questions` (`question_id, correct_option`) for `:quizId` (`400` if quiz has 0 questions).<br>4. Computes `correctCount` on server by matching student's `selected_option` (normalized uppercase `'A'|'B'|'C'|'D'`) per `question_id` (prevents duplicate `question_id` payload exploits using a `Map`).<br>5. Computes `score = Math.round((correctCount / totalQuestions) * 100)` and `passed = score >= Number(quiz.passing_score)`.<br>6. If `passed`: checks if a certificate already exists for `enrollment_id`; if none, inserts `(generateCertificateId(), enrollment_id, score)` into `certificates` (retrying on rare PK collision); if one already exists, keeps the existing certificate (or updates `final_score` only if higher without regenerating `certificate_id`).<br>7. Returns `{ score, correct_count, total_questions, passing_score, passed, certificate }`. (Students who fail can review their score and retake the quiz.) |

### Step 3.3 — Certificate Endpoints (`/api/certificates`)

| Method | Endpoint | Access | Params | Behavior & Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/certificates/my` | `STUDENT` | — | Returns all certificates earned by `req.user.user_id` joined with course title, category, instructor name, and `issued_at`. |
| `GET` | `/api/certificates/enrollment/:enrollmentId` | `STUDENT` (Owner) or `ADMIN` | `:enrollmentId` | Verifies requester owns the enrollment (or is `ADMIN`); returns full certificate record (`404` if not yet issued). |
| `GET` | `/api/certificates/:certificateId` | Public | `:certificateId` | Public verification/view endpoint returning `{ certificate_id, student_name, course_title, category, instructor_name, final_score, issued_at }` (`404` if invalid ID). |

---

## 3. Frontend Implementation Checklist

### Step 3.4 — Instructor Quiz Builder (`frontend/instructor-dashboard.html` + `frontend/js/instructor.js`)
- [ ] Add **"Quiz Builder"** modal/section per course:
  - Form fields for `Quiz Title` and `Passing Score (%)` (default `60`).
  - Dynamic **Add Question** builder: `Question Text`, `Option A`, `Option B`, `Option C`, `Option D`, and `Correct Option` (`A | B | C | D` dropdown/radio).
  - Ability to add multiple questions before creating the quiz (`POST /api/quizzes`), OR append/remove individual questions on an existing quiz (`POST /api/quizzes/:quizId/questions`, `DELETE /api/quizzes/questions/:questionId`).
  - Displays current question list with correct answer highlighted for the instructor.

### Step 3.5 — Student Quiz Interface (`frontend/quiz.html` + `frontend/js/quiz.js`)
- [ ] Protected with `requireAuth(['STUDENT'])`.
- [ ] Reads `?courseId=<id>` from URL query parameters.
- [ ] Fetches `GET /api/quizzes/course/:courseId`:
  - If backend returns `403` (progress `< 100%`), shows clear locked state with `"Back to Lessons"` button linking to `learn.html?courseId=<id>`.
  - If unlocked, renders quiz title, passing score requirement, question count, and clean radio-button MCQ cards (`A`, `B`, `C`, `D`) for every question.
  - Requires all questions to be answered before enabling submission (or highlights unanswered questions).
- [ ] On submit (`POST /api/quizzes/:quizId/submit`):
  - **If Failed (`passed === false`):** Shows score percentage vs required passing score, encouragement banner, and `"Retake Quiz"` button + `"Review Lessons"` link.
  - **If Passed (`passed === true`):** Shows celebratory pass card with final score, issued `certificate_id`, and **"View & Print Certificate"** CTA linking to `certificate.html?id=<certificate_id>`.

### Step 3.6 — Printable Certificate Page (`frontend/certificate.html` + `frontend/js/certificate.js` + `frontend/css/styles.css`)
- [ ] Reads `?id=<certificate_id>` (or `?enrollmentId=<id>`) from URL.
- [ ] Fetches certificate data and populates:
  - CourseHub crest/branding & `"Certificate of Completion"` header
  - Recipient's full name (`student_name`)
  - Course title & category (`course_title`, `category`)
  - Final quiz score (`final_score%`)
  - Instructor signature block (`instructor_name`)
  - Issue date (`issued_at` formatted cleanly)
  - Unique verification ID (`certificate_id`, e.g., `CERT-7F3A91C2`)
- [ ] Action buttons (marked `.no-print` in CSS): **"Print / Save as PDF"** (`window.print()`) and **"Back to Dashboard"**.
- [ ] `styles.css` `@media print` rules:
  - Hide navigation bar, footer, and action buttons (`.no-print { display: none !important; }`).
  - Configure `@page { size: landscape; margin: 12mm; }` and preserve border/background colors (`print-color-adjust: exact; -webkit-print-color-adjust: exact;`) so the certificate prints cleanly on one page or saves directly as a crisp PDF.

---

## 4. Increment 3 Verification Gate

Before moving to Deployment & QA, verify:
1. Instructor builds a 5-question quiz (`passing_score: 60`) for a course.
2. Student at `50%` progress calls `GET /api/quizzes/course/:courseId` -> receives `403 Forbidden`.
3. Student reaches `100%` progress -> `GET /api/quizzes/course/:courseId` returns `200`, and Network DevTools confirms **`correct_option` is absent** from the JSON response.
4. Student submits failing answers (`40%`) -> `passed: false`, no row created in `certificates`.
5. Student retakes and submits passing answers (`80%`) -> `passed: true`, row created in `certificates` (`CERT-XXXXXXXX`), and `certificate.html` prints cleanly in Landscape PDF preview.
