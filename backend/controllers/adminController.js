const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveId } = require('../utils/validators');

const VALID_MODERATION_STATUSES = ['APPROVED', 'REJECTED'];
const VALID_ROLES = ['STUDENT', 'INSTRUCTOR', 'ADMIN'];

const getAllCoursesForAdmin = asyncHandler(async (req, res) => {
  const statusFilter =
    typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';

  const params = [];
  let whereClause = '';

  if (statusFilter && statusFilter !== 'ALL') {
    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(statusFilter)) {
      throw new AppError('Invalid course status filter.', 400);
    }
    params.push(statusFilter);
    whereClause = 'WHERE c.status = $1';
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
       u.email AS instructor_email,
       COUNT(DISTINCT l.lesson_id)::int AS lesson_count,
       COUNT(DISTINCT e.enrollment_id)::int AS enrolled_count
     FROM courses c
     JOIN users u ON u.user_id = c.instructor_id
     LEFT JOIN lessons l ON l.course_id = c.course_id
     LEFT JOIN enrollments e ON e.course_id = c.course_id
     ${whereClause}
     GROUP BY c.course_id, u.user_id, u.full_name, u.email
     ORDER BY
       CASE WHEN c.status = 'PENDING' THEN 0 ELSE 1 END,
       c.created_at DESC,
       c.course_id DESC`,
    params
  );

  res.status(200).json({
    success: true,
    data: { courses: rows },
  });
});

const updateCourseStatus = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');
  const status = typeof req.body.status === 'string' ? req.body.status.trim().toUpperCase() : '';

  if (!VALID_MODERATION_STATUSES.includes(status)) {
    throw new AppError('Status must be APPROVED or REJECTED.', 400);
  }

  const { rows } = await pool.query(
    `UPDATE courses
     SET status = $1
     WHERE course_id = $2
     RETURNING course_id, instructor_id, title, category, status, created_at`,
    [status, courseId]
  );

  if (rows.length === 0) {
    throw new AppError('Course not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: `Course status updated to ${status}.`,
    data: { course: rows[0] },
  });
});

const getAllUsers = asyncHandler(async (req, res) => {
  const roleFilter =
    typeof req.query.role === 'string' ? req.query.role.trim().toUpperCase() : '';

  const params = [];
  let whereClause = '';

  if (roleFilter && roleFilter !== 'ALL') {
    if (!VALID_ROLES.includes(roleFilter)) {
      throw new AppError('Invalid role filter.', 400);
    }
    params.push(roleFilter);
    whereClause = 'WHERE role = $1';
  }

  const { rows } = await pool.query(
    `SELECT user_id, full_name, email, role, is_active, created_at
     FROM users
     ${whereClause}
     ORDER BY created_at DESC, user_id ASC`,
    params
  );

  res.status(200).json({
    success: true,
    data: { users: rows },
  });
});

const toggleUserActiveStatus = asyncHandler(async (req, res) => {
  const targetUserId = parsePositiveId(req.params.userId, 'user ID');

  if (targetUserId === req.user.user_id) {
    throw new AppError('You cannot deactivate your own admin account.', 400);
  }

  const { rows } = await pool.query(
    `UPDATE users
     SET is_active = NOT is_active
     WHERE user_id = $1
     RETURNING user_id, full_name, email, role, is_active, created_at`,
    [targetUserId]
  );

  if (rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const updated = rows[0];
  res.status(200).json({
    success: true,
    message: `User account ${updated.is_active ? 'activated' : 'deactivated'}.`,
    data: { user: updated },
  });
});

module.exports = {
  getAllCoursesForAdmin,
  updateCourseStatus,
  getAllUsers,
  toggleUserActiveStatus,
};
