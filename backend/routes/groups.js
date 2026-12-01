const express = require('express');
const router = express.Router();
const {
  getGroups,
  createGroup,
  joinGroup,
  getGroupDetails,
  getGroupMessages,
  postGroupMessage,
  shareNote,
} = require('../controllers/groupController');

router.route('/')
  .get(getGroups)
  .post(createGroup);

router.post('/join', joinGroup);

router.route('/:id')
  .get(getGroupDetails);

router.route('/:id/messages')
  .get(getGroupMessages)
  .post(postGroupMessage);

router.post('/:id/share-note', shareNote);

module.exports = router;
