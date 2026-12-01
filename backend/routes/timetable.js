const express = require('express');
const router = express.Router();
const {
  getTimetable,
  saveTimetable,
  generateTimetable,
} = require('../controllers/timetableController');

router.route('/')
  .get(getTimetable)
  .post(saveTimetable);

router.post('/generate', generateTimetable);

module.exports = router;
