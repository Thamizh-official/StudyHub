const mongoose = require('mongoose');

const PdfSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
    trim: true,
  },
  subject: {
    type: String,
    required: [true, 'Please add a subject'],
    trim: true,
  },
  year: {
    type: Number,
    required: [true, 'Please add a year'],
  },
  fileUrl: {
    type: String,
    required: true,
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

module.exports = mongoose.model('Pdf', PdfSchema);
