const express = require('express');
const courseController = require('../controllers/courseController');
const { optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', courseController.getApprovedCourses);
router.get('/categories', courseController.getCategories);
router.get('/:courseId', optionalAuth, courseController.getCourseById);

module.exports = router;
