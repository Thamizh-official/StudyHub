const express = require('express');
const router = express.Router();
const { generateQuiz, logQuizScore, getQuizScores } = require('../controllers/quizController');

router.post('/generate', generateQuiz);
router.post('/score', logQuizScore);
router.get('/scores', getQuizScores);

module.exports = router;
