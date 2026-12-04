const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

function parsePositiveId(rawId, label = 'ID') {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
  return parsed;
}

const getApprovedCourses = asyncHandler(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  const params = ['APPROVED'];
  const conditions = ['c.status = $1'];

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(`(c.title ILIKE $${idx} OR c.description ILIKE $${idx})`);
  }

  if (category && category.toLowerCase() !== 'all') {
    params.push(category);
    conditions.push(`LOWER(c.category) = LOWER($${params.length})`);
  }

  const { rows } = await pool.query(
    `SELECT
       c.course_id,
       c.title,
       c.description,
       c.category,
       c.status,
       c.created_at,
       u.user_id AS instructor_id,
       u.full_name AS instructor_name,
       COUNT(DISTINCT l.lesson_id)::int AS lesson_count,
       EXISTS (
         SELECT 1 FROM quizzes q WHERE q.course_id = c.course_id
       ) AS has_quiz
     FROM courses c
     JOIN users u ON u.user_id = c.instructor_id
     LEFT JOIN lessons l ON l.course_id = c.course_id
     WHERE ${conditions.join(' AND ')}
     GROUP BY c.course_id, u.user_id, u.full_name
     ORDER BY c.created_at DESC, c.course_id DESC`,
    params
  );

  res.status(200).json({
    success: true,
    data: { courses: rows },
  });
});

const getCategories = asyncHandler(async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT DISTINCT category
     FROM courses
     WHERE status = 'APPROVED'
     ORDER BY category ASC`
  );

  res.status(200).json({
    success: true,
    data: { categories: rows.map((r) => r.category) },
  });
});

const getCourseById = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');

  const { rows: courseRows } = await pool.query(
    `SELECT
       c.course_id,
       c.instructor_id,
       c.title,
       c.description,
       c.category,
       c.status,
       c.created_at,
       u.full_name AS instructor_name
     FROM courses c
     JOIN users u ON u.user_id = c.instructor_id
     WHERE c.course_id = $1`,
    [courseId]
  );

  if (courseRows.length === 0) {
    throw new AppError('Course not found.', 404);
  }

  const course = courseRows[0];
  const isAdmin = req.user && req.user.role === 'ADMIN';
  const isOwnerInstructor =
    req.user && req.user.role === 'INSTRUCTOR' && req.user.user_id === course.instructor_id;

  if (course.status !== 'APPROVED' && !isAdmin && !isOwnerInstructor) {
    throw new AppError('Course not found.', 404);
  }

  const { rows: lessons } = await pool.query(
    `SELECT lesson_id, title, lesson_order
     FROM lessons
     WHERE course_id = $1
     ORDER BY lesson_order ASC`,
    [courseId]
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

  let enrollment = null;
  if (req.user && req.user.role === 'STUDENT') {
    const { rows: enrollmentRows } = await pool.query(
      `SELECT enrollment_id, progress_percent, enrolled_at
       FROM enrollments
       WHERE student_id = $1 AND course_id = $2`,
      [req.user.user_id, courseId]
    );
    if (enrollmentRows.length > 0) {
      enrollment = enrollmentRows[0];
    }
  }

  res.status(200).json({
    success: true,
    data: {
      course: {
        ...course,
        lesson_count: lessons.length,
        lessons,
        quiz: quizRows[0] || null,
        enrollment,
      },
    },
  });
});

module.exports = {
  getApprovedCourses,
  getCategories,
  getCourseById,
};
