const express = require('express');
const router = express.Router();
const { syncStreak, getLeaderboard } = require('../controllers/streakController');

router.get('/', syncStreak);
router.get('/leaderboard', getLeaderboard);

module.exports = router;
