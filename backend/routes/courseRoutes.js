const express = require('express');
const courseController = require('../controllers/courseController');
const lessonController = require('../controllers/lessonController');
const { verifyToken, optionalAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

// Public catalog endpoints
router.get('/', courseController.getApprovedCourses);
router.get('/categories', courseController.getCategories);

// Instructor course management endpoints (declared before /:courseId)
router.get(
  '/instructor/my-courses',
  verifyToken,
  requireRole('INSTRUCTOR'),
  courseController.getInstructorCourses
);
router.post('/', verifyToken, requireRole('INSTRUCTOR'), courseController.createCourse);

// Course detail & course-scoped resources
router.get('/:courseId', optionalAuth, courseController.getCourseById);
router.put('/:courseId', verifyToken, requireRole('INSTRUCTOR'), courseController.updateCourse);
router.delete('/:courseId', verifyToken, requireRole('INSTRUCTOR'), courseController.deleteCourse);
router.get(
  '/:courseId/students',
  verifyToken,
  requireRole('INSTRUCTOR'),
  courseController.getCourseStudents
);
router.get(
  '/:courseId/lessons',
  verifyToken,
  requireRole('INSTRUCTOR'),
  lessonController.getInstructorCourseLessons
);
router.post(
  '/:courseId/lessons',
  verifyToken,
  requireRole('INSTRUCTOR'),
  lessonController.addLesson
);

module.exports = router;
