const mongoose = require('mongoose');

const SubjectProgressSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: [true, 'Please add a subject name'],
    trim: true,
  },
  topics: [
    {
      name: {
        type: String,
        required: [true, 'Topic name is required'],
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

module.exports = mongoose.model('SubjectProgress', SubjectProgressSchema);
