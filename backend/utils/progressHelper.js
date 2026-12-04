async function recalculateEnrollmentProgress(client, enrollmentId) {
  const { rows: enrollmentRows } = await client.query(
    `SELECT enrollment_id, course_id
     FROM enrollments
     WHERE enrollment_id = $1`,
    [enrollmentId]
  );

  if (enrollmentRows.length === 0) {
    return null;
  }

  const { course_id: courseId } = enrollmentRows[0];

  const { rows: totalsRows } = await client.query(
    `SELECT
       (SELECT COUNT(*)::int FROM lessons WHERE course_id = $1) AS total_lessons,
       (SELECT COUNT(*)::int
        FROM lesson_progress lp
        JOIN lessons l ON l.lesson_id = lp.lesson_id
        WHERE lp.enrollment_id = $2
          AND lp.is_completed = TRUE
          AND l.course_id = $1) AS completed_lessons`,
    [courseId, enrollmentId]
  );

  const totalLessons = totalsRows[0].total_lessons;
  const completedLessons = totalsRows[0].completed_lessons;
  const progressPercent =
    totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

  await client.query(
    `UPDATE enrollments
     SET progress_percent = $1
     WHERE enrollment_id = $2`,
    [progressPercent, enrollmentId]
  );

  return {
    enrollment_id: enrollmentId,
    completed_lessons: completedLessons,
    total_lessons: totalLessons,
    progress_percent: progressPercent,
  };
}

async function recalculateCourseEnrollments(client, courseId) {
  const { rows } = await client.query(
    `SELECT enrollment_id
     FROM enrollments
     WHERE course_id = $1`,
    [courseId]
  );

  for (const row of rows) {
    await recalculateEnrollmentProgress(client, row.enrollment_id);
  }
}

module.exports = {
  recalculateEnrollmentProgress,
  recalculateCourseEnrollments,
};
