const express = require('express');
const router = express.Router();
const {
  getFlashcards,
  generateFlashcards,
  reviewFlashcard,
  deleteFlashcard,
} = require('../controllers/flashcardController');

router.get('/', getFlashcards);
router.post('/generate', generateFlashcards);
router.put('/:id/review', reviewFlashcard);
router.delete('/:id', deleteFlashcard);

module.exports = router;
