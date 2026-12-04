const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveId } = require('../utils/validators');
const { normalizeYouTubeUrl, normalizePdfUrl } = require('../utils/urlValidator');
const { recalculateCourseEnrollments } = require('../utils/progressHelper');
const { assertCourseOwner } = require('./courseController');

function validateLessonPayload(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const lessonOrder = Number(body.lesson_order);

  if (title.length < 2) {
    throw new AppError('Lesson title must be at least 2 characters.', 400);
  }
  if (!Number.isInteger(lessonOrder) || lessonOrder <= 0) {
    throw new AppError('Lesson order must be a positive integer.', 400);
  }

  const videoUrl = normalizeYouTubeUrl(body.video_url);
  const pdfUrl = normalizePdfUrl(body.pdf_url);

  if (!videoUrl && !pdfUrl) {
    throw new AppError(
      'Each lesson must include at least a YouTube video URL or an HTTPS PDF/document URL.',
      400
    );
  }

  return {
    title,
    video_url: videoUrl,
    pdf_url: pdfUrl,
    lesson_order: lessonOrder,
  };
}

const getInstructorCourseLessons = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');
  await assertCourseOwner(courseId, req.user.user_id);

  const { rows } = await pool.query(
    `SELECT lesson_id, course_id, title, video_url, pdf_url, lesson_order
     FROM lessons
     WHERE course_id = $1
     ORDER BY lesson_order ASC`,
    [courseId]
  );

  res.status(200).json({
    success: true,
    data: { lessons: rows },
  });
});

const addLesson = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');
  await assertCourseOwner(courseId, req.user.user_id);

  const payload = validateLessonPayload(req.body);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO lessons (course_id, title, video_url, pdf_url, lesson_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING lesson_id, course_id, title, video_url, pdf_url, lesson_order`,
      [courseId, payload.title, payload.video_url, payload.pdf_url, payload.lesson_order]
    );

    await recalculateCourseEnrollments(client, courseId);
    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Lesson added successfully.',
      data: { lesson: rows[0] },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw new AppError(
        `Lesson order ${payload.lesson_order} already exists in this course.`,
        409
      );
    }
    throw err;
  } finally {
    client.release();
  }
});

const updateLesson = asyncHandler(async (req, res) => {
  const lessonId = parsePositiveId(req.params.lessonId, 'lesson ID');

  const { rows: existingRows } = await pool.query(
    `SELECT l.lesson_id, l.course_id, c.instructor_id
     FROM lessons l
     JOIN courses c ON c.course_id = l.course_id
     WHERE l.lesson_id = $1`,
    [lessonId]
  );

  if (existingRows.length === 0) {
    throw new AppError('Lesson not found.', 404);
  }
  if (existingRows[0].instructor_id !== req.user.user_id) {
    throw new AppError('Access denied. You do not own this lesson.', 403);
  }

  const payload = validateLessonPayload(req.body);

  try {
    const { rows } = await pool.query(
      `UPDATE lessons
       SET title = $1, video_url = $2, pdf_url = $3, lesson_order = $4
       WHERE lesson_id = $5
       RETURNING lesson_id, course_id, title, video_url, pdf_url, lesson_order`,
      [payload.title, payload.video_url, payload.pdf_url, payload.lesson_order, lessonId]
    );

    res.status(200).json({
      success: true,
      message: 'Lesson updated successfully.',
      data: { lesson: rows[0] },
    });
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(
        `Lesson order ${payload.lesson_order} already exists in this course.`,
        409
      );
    }
    throw err;
  }
});

const deleteLesson = asyncHandler(async (req, res) => {
  const lessonId = parsePositiveId(req.params.lessonId, 'lesson ID');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: existingRows } = await client.query(
      `SELECT l.lesson_id, l.course_id, c.instructor_id
       FROM lessons l
       JOIN courses c ON c.course_id = l.course_id
       WHERE l.lesson_id = $1`,
      [lessonId]
    );

    if (existingRows.length === 0) {
      throw new AppError('Lesson not found.', 404);
    }
    if (existingRows[0].instructor_id !== req.user.user_id) {
      throw new AppError('Access denied. You do not own this lesson.', 403);
    }

    const courseId = existingRows[0].course_id;
    await client.query('DELETE FROM lessons WHERE lesson_id = $1', [lessonId]);
    await recalculateCourseEnrollments(client, courseId);

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Lesson deleted and enrollment progress recalculated.',
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

module.exports = {
  getInstructorCourseLessons,
  addLesson,
  updateLesson,
  deleteLesson,
};
