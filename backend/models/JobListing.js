const mongoose = require('mongoose');

const JobListingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Job title is required'],
    trim: true,
  },
  company: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
  },
  link: {
    type: String,
    required: [true, 'Application link is required'],
    trim: true,
  },
  deadline: {
    type: Date,
    required: [true, 'Application deadline is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('JobListing', JobListingSchema);
