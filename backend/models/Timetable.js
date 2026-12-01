const mongoose = require('mongoose');

const TimetableSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true,
    unique: true, // Only one timetable per user
  },
  subjects: [
    {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true,
      },
      hoursNeeded: {
        type: Number,
        required: true,
        min: 1,
      },
    },
  ],
  freeHoursPerWeek: {
    type: Number,
    required: true,
    min: 1,
  },
  schedule: {
    type: mongoose.Schema.Types.Mixed,
    default: {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: [],
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Timetable', TimetableSchema);
