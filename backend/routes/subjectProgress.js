const express = require('express');
const router = express.Router();
const {
  getProgress,
  createSubjectProgress,
  updateSubjectProgress,
  deleteSubjectProgress,
} = require('../controllers/subjectProgressController');

router.route('/')
  .get(getProgress)
  .post(createSubjectProgress);

router.route('/:id')
  .put(updateSubjectProgress)
  .delete(deleteSubjectProgress);

module.exports = router;
