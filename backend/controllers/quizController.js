const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveId } = require('../utils/validators');
const { generateCertificateId } = require('../utils/certGenerator');
const { assertCourseOwner } = require('./courseController');

const VALID_OPTIONS = new Set(['A', 'B', 'C', 'D']);

function validateQuestionPayload(raw) {
  const questionText = typeof raw.question_text === 'string' ? raw.question_text.trim() : '';
  const optionA = typeof raw.option_a === 'string' ? raw.option_a.trim() : '';
  const optionB = typeof raw.option_b === 'string' ? raw.option_b.trim() : '';
  const optionC = typeof raw.option_c === 'string' ? raw.option_c.trim() : '';
  const optionD = typeof raw.option_d === 'string' ? raw.option_d.trim() : '';
  const correctOption =
    typeof raw.correct_option === 'string' ? raw.correct_option.trim().toUpperCase() : '';

  if (questionText.length < 3) {
    throw new AppError('Question text must be at least 3 characters.', 400);
  }
  if (!optionA || !optionB || !optionC || !optionD) {
    throw new AppError('All four options (A, B, C, D) are required.', 400);
  }
  if (!VALID_OPTIONS.has(correctOption)) {
    throw new AppError('Correct option must be A, B, C, or D.', 400);
  }

  return {
    question_text: questionText,
    option_a: optionA,
    option_b: optionB,
    option_c: optionC,
    option_d: optionD,
    correct_option: correctOption,
  };
}

async function assertQuizOwner(quizId, instructorId) {
  const { rows } = await pool.query(
    `SELECT q.quiz_id, q.course_id, q.title, q.passing_score, c.instructor_id
     FROM quizzes q
     JOIN courses c ON c.course_id = q.course_id
     WHERE q.quiz_id = $1`,
    [quizId]
  );

  if (rows.length === 0) {
    throw new AppError('Quiz not found.', 404);
  }
  if (rows[0].instructor_id !== instructorId) {
    throw new AppError('Access denied. You do not own this quiz.', 403);
  }

  return rows[0];
}

const createQuiz = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.body.course_id, 'course_id');
  await assertCourseOwner(courseId, req.user.user_id);

  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const passingScore =
    req.body.passing_score !== undefined ? Number(req.body.passing_score) : 60;
  const rawQuestions = Array.isArray(req.body.questions) ? req.body.questions : [];

  if (title.length < 3) {
    throw new AppError('Quiz title must be at least 3 characters.', 400);
  }
  if (Number.isNaN(passingScore) || passingScore <= 0 || passingScore > 100) {
    throw new AppError('Passing score must be between 1 and 100.', 400);
  }
  if (rawQuestions.length === 0) {
    throw new AppError('Quiz must include at least one MCQ question.', 400);
  }

  const validatedQuestions = rawQuestions.map(validateQuestionPayload);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: existingQuiz } = await client.query(
      'SELECT quiz_id FROM quizzes WHERE course_id = $1',
      [courseId]
    );
    if (existingQuiz.length > 0) {
      throw new AppError('This course already has a quiz.', 409);
    }

    const { rows: quizRows } = await client.query(
      `INSERT INTO quizzes (course_id, title, passing_score)
       VALUES ($1, $2, $3)
       RETURNING quiz_id, course_id, title, passing_score`,
      [courseId, title, passingScore]
    );
    const quiz = quizRows[0];

    const insertedQuestions = [];
    for (const q of validatedQuestions) {
      const { rows: qRows } = await client.query(
        `INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING question_id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option`,
        [quiz.quiz_id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option]
      );
      insertedQuestions.push(qRows[0]);
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully.',
      data: { quiz, questions: insertedQuestions },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

const getQuizForInstructor = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');
  await assertCourseOwner(courseId, req.user.user_id);

  const { rows: quizRows } = await pool.query(
    `SELECT quiz_id, course_id, title, passing_score
     FROM quizzes
     WHERE course_id = $1`,
    [courseId]
  );

  if (quizRows.length === 0) {
    return res.status(200).json({
      success: true,
      data: { quiz: null, questions: [] },
    });
  }

  const quiz = quizRows[0];
  const { rows: questions } = await pool.query(
    `SELECT question_id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option
     FROM questions
     WHERE quiz_id = $1
     ORDER BY question_id ASC`,
    [quiz.quiz_id]
  );

  return res.status(200).json({
    success: true,
    data: { quiz, questions },
  });
});

const updateQuiz = asyncHandler(async (req, res) => {
  const quizId = parsePositiveId(req.params.quizId, 'quiz ID');
  await assertQuizOwner(quizId, req.user.user_id);

  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const passingScore = Number(req.body.passing_score);

  if (title.length < 3) {
    throw new AppError('Quiz title must be at least 3 characters.', 400);
  }
  if (Number.isNaN(passingScore) || passingScore <= 0 || passingScore > 100) {
    throw new AppError('Passing score must be between 1 and 100.', 400);
  }

  const { rows } = await pool.query(
    `UPDATE quizzes
     SET title = $1, passing_score = $2
     WHERE quiz_id = $3
     RETURNING quiz_id, course_id, title, passing_score`,
    [title, passingScore, quizId]
  );

  res.status(200).json({
    success: true,
    message: 'Quiz updated successfully.',
    data: { quiz: rows[0] },
  });
});

const addQuestion = asyncHandler(async (req, res) => {
  const quizId = parsePositiveId(req.params.quizId, 'quiz ID');
  await assertQuizOwner(quizId, req.user.user_id);

  const q = validateQuestionPayload(req.body);
  const { rows } = await pool.query(
    `INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING question_id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option`,
    [quizId, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option]
  );

  res.status(201).json({
    success: true,
    message: 'Question added successfully.',
    data: { question: rows[0] },
  });
});

async function assertQuestionOwner(questionId, instructorId) {
  const { rows } = await pool.query(
    `SELECT qs.question_id, qs.quiz_id, c.instructor_id
     FROM questions qs
     JOIN quizzes q ON q.quiz_id = qs.quiz_id
     JOIN courses c ON c.course_id = q.course_id
     WHERE qs.question_id = $1`,
    [questionId]
  );

  if (rows.length === 0) {
    throw new AppError('Question not found.', 404);
  }
  if (rows[0].instructor_id !== instructorId) {
    throw new AppError('Access denied. You do not own this question.', 403);
  }

  return rows[0];
}

const updateQuestion = asyncHandler(async (req, res) => {
  const questionId = parsePositiveId(req.params.questionId, 'question ID');
  await assertQuestionOwner(questionId, req.user.user_id);

  const q = validateQuestionPayload(req.body);
  const { rows } = await pool.query(
    `UPDATE questions
     SET question_text = $1,
         option_a = $2,
         option_b = $3,
         option_c = $4,
         option_d = $5,
         correct_option = $6
     WHERE question_id = $7
     RETURNING question_id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option`,
    [q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option, questionId]
  );

  res.status(200).json({
    success: true,
    message: 'Question updated successfully.',
    data: { question: rows[0] },
  });
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const questionId = parsePositiveId(req.params.questionId, 'question ID');
  await assertQuestionOwner(questionId, req.user.user_id);

  await pool.query('DELETE FROM questions WHERE question_id = $1', [questionId]);

  res.status(200).json({
    success: true,
    message: 'Question deleted successfully.',
  });
});

const getQuizForStudent = asyncHandler(async (req, res) => {
  const courseId = parsePositiveId(req.params.courseId, 'course ID');

  const { rows: enrollmentRows } = await pool.query(
    `SELECT e.enrollment_id, e.progress_percent, c.title AS course_title
     FROM enrollments e
     JOIN courses c ON c.course_id = e.course_id
     WHERE e.student_id = $1 AND e.course_id = $2`,
    [req.user.user_id, courseId]
  );

  if (enrollmentRows.length === 0) {
    throw new AppError('You must be enrolled in this course to access the quiz.', 403);
  }

  const enrollment = enrollmentRows[0];
  if (Number(enrollment.progress_percent) < 100) {
    throw new AppError(
      'Complete 100% of course lessons before attempting the quiz.',
      403
    );
  }

  const { rows: quizRows } = await pool.query(
    `SELECT quiz_id, course_id, title, passing_score
     FROM quizzes
     WHERE course_id = $1`,
    [courseId]
  );

  if (quizRows.length === 0) {
    throw new AppError('No quiz has been created for this course yet.', 404);
  }

  const quiz = quizRows[0];

  // Explicitly omit correct_option so answers are never leaked to the student client
  const { rows: questions } = await pool.query(
    `SELECT question_id, question_text, option_a, option_b, option_c, option_d
     FROM questions
     WHERE quiz_id = $1
     ORDER BY question_id ASC`,
    [quiz.quiz_id]
  );

  const { rows: certRows } = await pool.query(
    `SELECT certificate_id, final_score, issued_at
     FROM certificates
     WHERE enrollment_id = $1`,
    [enrollment.enrollment_id]
  );

  res.status(200).json({
    success: true,
    data: {
      course_title: enrollment.course_title,
      enrollment_id: enrollment.enrollment_id,
      quiz,
      questions,
      existing_certificate: certRows[0] || null,
    },
  });
});

async function issueOrFetchCertificate(client, enrollmentId, score) {
  const { rows: existing } = await client.query(
    `SELECT certificate_id, enrollment_id, final_score, issued_at
     FROM certificates
     WHERE enrollment_id = $1`,
    [enrollmentId]
  );

  if (existing.length > 0) {
    const current = existing[0];
    if (score > Number(current.final_score)) {
      const { rows: updated } = await client.query(
        `UPDATE certificates
         SET final_score = $1
         WHERE enrollment_id = $2
         RETURNING certificate_id, enrollment_id, final_score, issued_at`,
        [score, enrollmentId]
      );
      return updated[0];
    }
    return current;
  }

  // Retry in the extremely rare case of a random hex collision
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const certificateId = generateCertificateId();
    try {
      const { rows: inserted } = await client.query(
        `INSERT INTO certificates (certificate_id, enrollment_id, final_score)
         VALUES ($1, $2, $3)
         RETURNING certificate_id, enrollment_id, final_score, issued_at`,
        [certificateId, enrollmentId, score]
      );
      return inserted[0];
    } catch (err) {
      if (err.code !== '23505' || attempt === 2) {
        throw err;
      }
    }
  }
  return null;
}

const submitQuiz = asyncHandler(async (req, res) => {
  const quizId = parsePositiveId(req.params.quizId, 'quiz ID');
  const rawAnswers = Array.isArray(req.body.answers) ? req.body.answers : null;

  if (!rawAnswers) {
    throw new AppError('Answers array is required.', 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: quizRows } = await client.query(
      `SELECT quiz_id, course_id, title, passing_score
       FROM quizzes
       WHERE quiz_id = $1`,
      [quizId]
    );

    if (quizRows.length === 0) {
      throw new AppError('Quiz not found.', 404);
    }
    const quiz = quizRows[0];

    const { rows: enrollmentRows } = await client.query(
      `SELECT enrollment_id, progress_percent
       FROM enrollments
       WHERE student_id = $1 AND course_id = $2`,
      [req.user.user_id, quiz.course_id]
    );

    if (enrollmentRows.length === 0) {
      throw new AppError('You are not enrolled in this course.', 403);
    }

    const enrollment = enrollmentRows[0];
    if (Number(enrollment.progress_percent) < 100) {
      throw new AppError(
        'Complete 100% of course lessons before submitting the quiz.',
        403
      );
    }

    const { rows: questions } = await client.query(
      `SELECT question_id, correct_option
       FROM questions
       WHERE quiz_id = $1`,
      [quizId]
    );

    if (questions.length === 0) {
      throw new AppError('This quiz currently has no questions.', 400);
    }

    const answerMap = new Map();
    for (const item of rawAnswers) {
      const qId = Number(item && item.question_id);
      const selected =
        typeof (item && item.selected_option) === 'string'
          ? item.selected_option.trim().toUpperCase()
          : '';
      if (Number.isInteger(qId) && VALID_OPTIONS.has(selected)) {
        answerMap.set(qId, selected);
      }
    }

    let correctCount = 0;
    for (const q of questions) {
      if (answerMap.get(q.question_id) === q.correct_option) {
        correctCount += 1;
      }
    }

    const totalQuestions = questions.length;
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passingScore = Number(quiz.passing_score);
    const passed = score >= passingScore;

    let certificate = null;
    if (passed) {
      certificate = await issueOrFetchCertificate(client, enrollment.enrollment_id, score);
    }

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: passed
        ? 'Congratulations! You passed the quiz and earned your certificate.'
        : 'Quiz graded. Review your score and try again.',
      data: {
        score,
        correct_count: correctCount,
        total_questions: totalQuestions,
        passing_score: passingScore,
        passed,
        certificate,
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
  createQuiz,
  getQuizForInstructor,
  updateQuiz,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  getQuizForStudent,
  submitQuiz,
};
