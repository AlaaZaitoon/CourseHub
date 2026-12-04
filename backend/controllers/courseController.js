const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveId } = require('../utils/validators');

async function assertCourseOwner(courseId, instructorId) {
  const { rows } = await pool.query(
    `SELECT course_id, instructor_id, title, description, category, status, created_at
     FROM courses
     WHERE course_id = $1`,
    [courseId]
  );

  if (rows.length === 0) {
    throw new AppError('Course not found.', 404);
  }

  const course = rows[0];
  if (course.instructor_id !== instructorId) {
    throw new AppError('Access denied. You do not own this course.', 403);
  }

  return course;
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

const createCourse = asyncHandler(async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';

  if (title.length < 3) {
    throw new AppError('Course title must be at least 3 characters.', 400);
  }
  if (description.length < 10) {
    throw new AppError('Course description must be at least 10 characters.', 400);
  }
  if (category.length < 2) {
    throw new AppError('Course category must be at least 2 characters.', 400);
  }

  // Courses always start as PENDING until an Admin approves them
  const { rows } = await pool.query(
    `INSERT INTO courses (instructor_id, title, description, category, status)
     VALUES ($1, $2, $3, $4, 'PENDING')
     RETURNING course_id, instructor_id, title, description, category, status, created_at`,
    [req.user.user_id, title, description, category]
  );

  res.status(201).json({
    success: true,
    message: 'Course created with PENDING status awaiting Admin approval.',
    data: { course: rows[0] },
  });
});

const getInstructorCourses = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT
       c.course_id,
       c.instructor_id,
       c.title,
       c.description,
       c.category,
       c.status,
       c.created_at,
       COUNT(DISTINCT l.lesson_id)::int AS lesson_count,
       COUNT(DISTINCT e.enrollment_id)::int AS enrolled_count,
       EXISTS (
         SELECT 1 FROM quizzes q WHERE q.course_id = c.course_id
       ) AS has_quiz
     FROM courses c
     LEFT JOIN lessons l ON l.course_id = c.course_id
     LEFT JOIN enrollments e ON e.course_id = c.course_id
     WHERE c.instructor_id = $1
     GROUP BY c.course_id
     ORDER BY c.created_at DESC, c.course_id DESC`,
    [req.user.user_id]
  );

  res.status(200).json({
    success: true,
    data: { courses: rows },
  });
});

const updateCourse = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');
  await assertCourseOwner(courseId, req.user.user_id);

  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';

  if (title.length < 3) {
    throw new AppError('Course title must be at least 3 characters.', 400);
  }
  if (description.length < 10) {
    throw new AppError('Course description must be at least 10 characters.', 400);
  }
  if (category.length < 2) {
    throw new AppError('Course category must be at least 2 characters.', 400);
  }

  const { rows } = await pool.query(
    `UPDATE courses
     SET title = $1, description = $2, category = $3
     WHERE course_id = $4
     RETURNING course_id, instructor_id, title, description, category, status, created_at`,
    [title, description, category, courseId]
  );

  res.status(200).json({
    success: true,
    message: 'Course updated successfully.',
    data: { course: rows[0] },
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');
  await assertCourseOwner(courseId, req.user.user_id);

  await pool.query('DELETE FROM courses WHERE course_id = $1', [courseId]);

  res.status(200).json({
    success: true,
    message: 'Course deleted successfully.',
  });
});

const getCourseStudents = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');
  const course = await assertCourseOwner(courseId, req.user.user_id);

  const { rows } = await pool.query(
    `SELECT
       e.enrollment_id,
       u.user_id,
       u.full_name,
       u.email,
       e.progress_percent,
       e.enrolled_at,
       cert.certificate_id,
       cert.final_score,
       cert.issued_at
     FROM enrollments e
     JOIN users u ON u.user_id = e.student_id
     LEFT JOIN certificates cert ON cert.enrollment_id = e.enrollment_id
     WHERE e.course_id = $1
     ORDER BY e.enrolled_at DESC`,
    [courseId]
  );

  res.status(200).json({
    success: true,
    data: {
      course: {
        course_id: course.course_id,
        title: course.title,
      },
      students: rows,
    },
  });
});

module.exports = {
  assertCourseOwner,
  getApprovedCourses,
  getCategories,
  getCourseById,
  createCourse,
  getInstructorCourses,
  updateCourse,
  deleteCourse,
  getCourseStudents,
};
