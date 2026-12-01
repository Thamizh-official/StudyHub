const mongoose = require('mongoose');

const GoalSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a goal title'],
    trim: true,
  },
  type: {
    type: String,
    enum: ['short-term', 'long-term'],
    required: [true, 'Please specify if goal is short-term or long-term'],
  },
  targetDate: {
    type: Date,
    required: [true, 'Please add a target completion date'],
  },
  progress: {
    type: Number,
    default: 0,
    min: 0,
    max: 105,
  },
  milestones: [
    {
      text: {
        type: String,
        required: [true, 'Milestone description is required'],
        trim: true,
      },
      completed: {
        type: Boolean,
        default: false,
      },
    },
  ],
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Goal', GoalSchema);
