const express = require('express');
const enrollmentController = require('../controllers/enrollmentController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(verifyToken, requireRole('STUDENT'));

router.post('/', enrollmentController.enrollInCourse);
router.get('/my-courses', enrollmentController.getMyEnrollments);
router.get('/course/:courseId', enrollmentController.getEnrolledCoursePlayer);
router.post(
  '/:enrollmentId/lessons/:lessonId/complete',
  enrollmentController.markLessonCompleted
);

module.exports = router;
