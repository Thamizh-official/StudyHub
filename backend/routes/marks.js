const express = require('express');
const router = express.Router();
const {
  getMarks,
  createMark,
  updateMark,
  deleteMark,
} = require('../controllers/markController');

router.route('/')
  .get(getMarks)
  .post(createMark);

router.route('/:id')
  .put(updateMark)
  .delete(deleteMark);

module.exports = router;
