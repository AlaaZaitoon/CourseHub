const express = require('express');
const quizController = require('../controllers/quizController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

// Instructor quiz management
router.post('/', verifyToken, requireRole('INSTRUCTOR'), quizController.createQuiz);
router.get(
  '/course/:courseId/manage',
  verifyToken,
  requireRole('INSTRUCTOR'),
  quizController.getQuizForInstructor
);
router.put('/:quizId', verifyToken, requireRole('INSTRUCTOR'), quizController.updateQuiz);
router.post(
  '/:quizId/questions',
  verifyToken,
  requireRole('INSTRUCTOR'),
  quizController.addQuestion
);
router.put(
  '/questions/:questionId',
  verifyToken,
  requireRole('INSTRUCTOR'),
  quizController.updateQuestion
);
router.delete(
  '/questions/:questionId',
  verifyToken,
  requireRole('INSTRUCTOR'),
  quizController.deleteQuestion
);

// Student gated quiz fetch & auto-graded submission
router.get('/course/:courseId', verifyToken, requireRole('STUDENT'), quizController.getQuizForStudent);
router.post('/:quizId/submit', verifyToken, requireRole('STUDENT'), quizController.submitQuiz);

module.exports = router;
