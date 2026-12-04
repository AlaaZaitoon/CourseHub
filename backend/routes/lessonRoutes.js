const express = require('express');
const lessonController = require('../controllers/lessonController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(verifyToken, requireRole('INSTRUCTOR'));

router.put('/:lessonId', lessonController.updateLesson);
router.delete('/:lessonId', lessonController.deleteLesson);

module.exports = router;
