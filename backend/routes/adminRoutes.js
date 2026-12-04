const express = require('express');
const adminController = require('../controllers/adminController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(verifyToken, requireRole('ADMIN'));

router.get('/courses', adminController.getAllCoursesForAdmin);
router.patch('/courses/:courseId/status', adminController.updateCourseStatus);
router.get('/users', adminController.getAllUsers);
router.patch('/users/:userId/toggle-status', adminController.toggleUserActiveStatus);

module.exports = router;
