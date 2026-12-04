const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveId } = require('../utils/validators');
const { recalculateEnrollmentProgress } = require('../utils/progressHelper');

const enrollInCourse = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.body.course_id, 'course_id');

  const { rows: courseRows } = await pool.query(
    `SELECT course_id, title, status
     FROM courses
     WHERE course_id = $1`,
    [courseId]
  );

  if (courseRows.length === 0) {
    throw new AppError('Course not found.', 404);
  }

  if (courseRows[0].status !== 'APPROVED') {
    throw new AppError('Only approved courses are open for enrollment.', 403);
  }

  const { rows: existing } = await pool.query(
    `SELECT enrollment_id
     FROM enrollments
     WHERE student_id = $1 AND course_id = $2`,
    [req.user.user_id, courseId]
  );

  if (existing.length > 0) {
    throw new AppError('You are already enrolled in this course.', 409);
  }

  const { rows } = await pool.query(
    `INSERT INTO enrollments (student_id, course_id, progress_percent)
     VALUES ($1, $2, 0)
     RETURNING enrollment_id, student_id, course_id, progress_percent, enrolled_at`,
    [req.user.user_id, courseId]
  );

  res.status(201).json({
    success: true,
    message: 'Enrolled successfully.',
    data: { enrollment: rows[0] },
  });
});

const getMyEnrollments = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT
       e.enrollment_id,
       e.course_id,
       e.progress_percent,
       e.enrolled_at,
       c.title,
       c.description,
       c.category,
       c.status,
       u.full_name AS instructor_name,
       (SELECT COUNT(*)::int FROM lessons l WHERE l.course_id = c.course_id) AS total_lessons,
       (SELECT COUNT(*)::int
        FROM lesson_progress lp
        JOIN lessons l ON l.lesson_id = lp.lesson_id
        WHERE lp.enrollment_id = e.enrollment_id
          AND lp.is_completed = TRUE
          AND l.course_id = c.course_id) AS completed_lessons,
       EXISTS (SELECT 1 FROM quizzes q WHERE q.course_id = c.course_id) AS has_quiz,
       cert.certificate_id,
       cert.final_score,
       cert.issued_at
     FROM enrollments e
     JOIN courses c ON c.course_id = e.course_id
     JOIN users u ON u.user_id = c.instructor_id
     LEFT JOIN certificates cert ON cert.enrollment_id = e.enrollment_id
     WHERE e.student_id = $1
     ORDER BY e.enrolled_at DESC`,
    [req.user.user_id]
  );

  res.status(200).json({
    success: true,
    data: { enrollments: rows },
  });
});

const getEnrolledCoursePlayer = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');

  const { rows: enrollmentRows } = await pool.query(
    `SELECT
       e.enrollment_id,
       e.student_id,
       e.course_id,
       e.progress_percent,
       e.enrolled_at,
       c.title,
       c.description,
       c.category,
       c.status,
       u.full_name AS instructor_name
     FROM enrollments e
     JOIN courses c ON c.course_id = e.course_id
     JOIN users u ON u.user_id = c.instructor_id
     WHERE e.student_id = $1 AND e.course_id = $2`,
    [req.user.user_id, courseId]
  );

  if (enrollmentRows.length === 0) {
    throw new AppError('You are not enrolled in this course.', 404);
  }

  const enrollment = enrollmentRows[0];

  const { rows: lessons } = await pool.query(
    `SELECT
       l.lesson_id,
       l.title,
       l.video_url,
       l.pdf_url,
       l.lesson_order,
       COALESCE(lp.is_completed, FALSE) AS is_completed,
       lp.completed_at
     FROM lessons l
     LEFT JOIN lesson_progress lp
       ON lp.lesson_id = l.lesson_id AND lp.enrollment_id = $1
     WHERE l.course_id = $2
     ORDER BY l.lesson_order ASC`,
    [enrollment.enrollment_id, courseId]
  );

  const { rows: quizRows } = await pool.query(
    `SELECT
       q.quiz_id,
       q.title,
       q.passing_score,
       COUNT(qs.question_id)::int AS question_count
     FROM quizzes q
     LEFT JOIN questions qs ON qs.quiz_id = q.quiz_id
     WHERE q.course_id = $1
     GROUP BY q.quiz_id`,
    [courseId]
  );

  const { rows: certRows } = await pool.query(
    `SELECT certificate_id, final_score, issued_at
     FROM certificates
     WHERE enrollment_id = $1`,
    [enrollment.enrollment_id]
  );

  const completedLessons = lessons.filter((l) => l.is_completed).length;

  res.status(200).json({
    success: true,
    data: {
      enrollment: {
        enrollment_id: enrollment.enrollment_id,
        course_id: enrollment.course_id,
        progress_percent: Number(enrollment.progress_percent),
        enrolled_at: enrollment.enrolled_at,
        completed_lessons: completedLessons,
        total_lessons: lessons.length,
      },
      course: {
        course_id: enrollment.course_id,
        title: enrollment.title,
        description: enrollment.description,
        category: enrollment.category,
        status: enrollment.status,
        instructor_name: enrollment.instructor_name,
      },
      lessons,
      quiz: quizRows[0] || null,
      certificate: certRows[0] || null,
    },
  });
});

const markLessonCompleted = asyncHandler(async (req, res) => {
  const enrollmentId = parsePositiveId(req.params.enrollmentId, 'enrollment ID');
  const lessonId = parsePositiveId(req.params.lessonId, 'lesson ID');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: enrollmentRows } = await client.query(
      `SELECT enrollment_id, student_id, course_id
       FROM enrollments
       WHERE enrollment_id = $1`,
      [enrollmentId]
    );

    if (enrollmentRows.length === 0) {
      throw new AppError('Enrollment not found.', 404);
    }

    const enrollment = enrollmentRows[0];
    if (enrollment.student_id !== req.user.user_id) {
      throw new AppError('Access denied. You do not own this enrollment.', 403);
    }

    const { rows: lessonRows } = await client.query(
      `SELECT lesson_id, course_id
       FROM lessons
       WHERE lesson_id = $1`,
      [lessonId]
    );

    if (lessonRows.length === 0) {
      throw new AppError('Lesson not found.', 404);
    }

    if (lessonRows[0].course_id !== enrollment.course_id) {
      throw new AppError('Lesson does not belong to the enrolled course.', 400);
    }

    await client.query(
      `INSERT INTO lesson_progress (enrollment_id, lesson_id, is_completed)
       VALUES ($1, $2, TRUE)
       ON CONFLICT (enrollment_id, lesson_id) DO NOTHING`,
      [enrollmentId, lessonId]
    );

    const progressSummary = await recalculateEnrollmentProgress(client, enrollmentId);

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Lesson marked as completed.',
      data: {
        ...progressSummary,
        lesson_id: lessonId,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

module.exports = {
  enrollInCourse,
  getMyEnrollments,
  getEnrolledCoursePlayer,
  markLessonCompleted,
};
