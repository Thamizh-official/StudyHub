const express = require('express');
const router = express.Router();
const {
  getAttendance,
  createAttendanceSubject,
  markAttendance,
  deleteAttendanceSubject,
} = require('../controllers/attendanceController');

router.route('/')
  .get(getAttendance)
  .post(createAttendanceSubject);

router.put('/:id/mark', markAttendance);
router.delete('/:id', deleteAttendanceSubject);

module.exports = router;
