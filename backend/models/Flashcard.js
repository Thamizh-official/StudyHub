const mongoose = require('mongoose');

const FlashcardSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true,
  },
  note: {
    type: mongoose.Schema.ObjectId,
    ref: 'Note',
  },
  front: {
    type: String,
    required: [true, 'Please add a question or front content'],
    trim: true,
  },
  back: {
    type: String,
    required: [true, 'Please add an answer or back content'],
    trim: true,
  },
  // Spaced-repetition (SuperMemo SM-2) parameters
  easeFactor: {
    type: Number,
    default: 2.5,
  },
  interval: {
    type: Number,
    default: 0, // Interval in days
  },
  repetitions: {
    type: Number,
    default: 0, // Consecutive successful reviews
  },
  nextReviewDate: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Flashcard', FlashcardSchema);
