const express = require('express');
const router = express.Router();
const { getChatHistory, postChatMessage } = require('../controllers/aiController');

router.get('/history', getChatHistory);
router.post('/chat', postChatMessage);

module.exports = router;
