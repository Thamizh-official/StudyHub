const express = require('express');
const router = express.Router();
const { getSessions, logSession } = require('../controllers/pomodoroController');

router.route('/')
  .get(getSessions)
  .post(logSession);

module.exports = router;
