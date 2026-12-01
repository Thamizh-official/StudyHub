const mongoose = require('mongoose');

const ExamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add an exam name'],
    trim: true,
  },
  subject: {
    type: String,
    required: [true, 'Please add a subject'],
    trim: true,
  },
  examDate: {
    type: Date,
    required: [true, 'Please add the exam date'],
  },
  syllabusTopics: {
    type: [String],
    required: [true, 'Please add at least one syllabus topic'],
    validate: {
      validator: function (val) {
        return val && val.length > 0;
      },
      message: 'Syllabus must have at least one topic',
    },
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

module.exports = mongoose.model('Exam', ExamSchema);
