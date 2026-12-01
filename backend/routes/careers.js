const express = require('express');
const router = express.Router();
const { getResume, saveResume, getJobListings } = require('../controllers/careerController');

router.route('/resume')
  .get(getResume)
  .post(saveResume);

router.get('/jobs', getJobListings);

module.exports = router;
