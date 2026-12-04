const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveId } = require('../utils/validators');

const getMyCertificates = asyncHandler(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT
       cert.certificate_id,
       cert.enrollment_id,
       cert.final_score,
       cert.issued_at,
       c.course_id,
       c.title AS course_title,
       c.category,
       inst.full_name AS instructor_name
     FROM certificates cert
     JOIN enrollments e ON e.enrollment_id = cert.enrollment_id
     JOIN courses c ON c.course_id = e.course_id
     JOIN users inst ON inst.user_id = c.instructor_id
     WHERE e.student_id = $1
     ORDER BY cert.issued_at DESC`,
    [req.user.user_id]
  );

  res.status(200).json({
    success: true,
    data: { certificates: rows },
  });
});

const getCertificateByEnrollment = asyncHandler(async (req, res) => {
  const enrollmentId = parsePositiveId(req.params.enrollmentId, 'enrollment ID');

  const { rows } = await pool.query(
    `SELECT
       cert.certificate_id,
       cert.enrollment_id,
       cert.final_score,
       cert.issued_at,
       e.student_id,
       stu.full_name AS student_name,
       c.course_id,
       c.title AS course_title,
       c.category,
       inst.full_name AS instructor_name
     FROM certificates cert
     JOIN enrollments e ON e.enrollment_id = cert.enrollment_id
     JOIN users stu ON stu.user_id = e.student_id
     JOIN courses c ON c.course_id = e.course_id
     JOIN users inst ON inst.user_id = c.instructor_id
     WHERE cert.enrollment_id = $1`,
    [enrollmentId]
  );

  if (rows.length === 0) {
    throw new AppError('Certificate not found for this enrollment.', 404);
  }

  const record = rows[0];
  if (req.user.role === 'STUDENT' && record.student_id !== req.user.user_id) {
    throw new AppError('Access denied. You do not own this certificate.', 403);
  }

  res.status(200).json({
    success: true,
    data: { certificate: record },
  });
});

const getCertificateById = asyncHandler(async (req, res) => {
  const certificateId =
    typeof req.params.certificateId === 'string'
      ? req.params.certificateId.trim().toUpperCase()
      : '';

  if (!certificateId) {
    throw new AppError('Invalid certificate ID.', 400);
  }

  const { rows } = await pool.query(
    `SELECT
       cert.certificate_id,
       cert.final_score,
       cert.issued_at,
       stu.full_name AS student_name,
       c.title AS course_title,
       c.category,
       inst.full_name AS instructor_name
     FROM certificates cert
     JOIN enrollments e ON e.enrollment_id = cert.enrollment_id
     JOIN users stu ON stu.user_id = e.student_id
     JOIN courses c ON c.course_id = e.course_id
     JOIN users inst ON inst.user_id = c.instructor_id
     WHERE cert.certificate_id = $1`,
    [certificateId]
  );

  if (rows.length === 0) {
    throw new AppError('Certificate not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: { certificate: rows[0] },
  });
});

module.exports = {
  getMyCertificates,
  getCertificateByEnrollment,
  getCertificateById,
};
