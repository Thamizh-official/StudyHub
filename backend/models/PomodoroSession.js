const mongoose = require('mongoose');

const PomodoroSessionSchema = new mongoose.Schema({
  duration: {
    type: Number,
    required: [true, 'Please add session duration in minutes'],
    min: [1, 'Duration must be at least 1 minute'],
  },
  subject: {
    type: String,
    required: [true, 'Please specify the subject studied'],
    trim: true,
  },
  completedAt: {
    type: Date,
    default: Date.now,
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true,
  },
});

module.exports = mongoose.model('PomodoroSession', PomodoroSessionSchema);
