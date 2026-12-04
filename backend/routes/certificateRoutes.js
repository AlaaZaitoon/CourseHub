const express = require('express');
const certificateController = require('../controllers/certificateController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/my', verifyToken, requireRole('STUDENT'), certificateController.getMyCertificates);
router.get(
  '/enrollment/:enrollmentId',
  verifyToken,
  requireRole('STUDENT', 'ADMIN'),
  certificateController.getCertificateByEnrollment
);
router.get('/:certificateId', certificateController.getCertificateById);

module.exports = router;
