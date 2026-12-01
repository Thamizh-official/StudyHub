const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: [true, 'Please add a subject name'],
    trim: true,
  },
  totalClasses: {
    type: Number,
    default: 0,
    min: 0,
  },
  attendedClasses: {
    type: Number,
    default: 0,
    min: 0,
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

module.exports = mongoose.model('Attendance', AttendanceSchema);
