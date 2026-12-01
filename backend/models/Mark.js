const mongoose = require('mongoose');

const MarkSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: [true, 'Please add a subject name'],
    trim: true,
  },
  semester: {
    type: Number,
    required: [true, 'Please specify the semester'],
    min: [1, 'Semester must be at least 1'],
  },
  marks: {
    type: Number,
    required: [true, 'Please add numerical marks (0-100)'],
    min: [0, 'Marks cannot be below 0'],
    max: [100, 'Marks cannot exceed 100'],
  },
  credits: {
    type: Number,
    required: [true, 'Please specify course credit hours'],
    min: [1, 'Credits must be at least 1'],
  },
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

module.exports = mongoose.model('Mark', MarkSchema);
