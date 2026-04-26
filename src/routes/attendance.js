const router = require('express').Router();
const { markAttendance, myAttendance, byCourse } = require('../controllers/attendanceController');
const { authRequired, requireRole } = require('../middleware/auth');
router.post(
  '/mark',
  authRequired,
  requireRole('lecturer'),
  markAttendance,
);

router.get(
  '/me',
  authRequired,
  requireRole('student'),
  myAttendance,
);
router.get(
  '/course/:id',
  authRequired,
  requireRole('lecturer', 'prl', 'pl'),
  byCourse,
);

module.exports = router;