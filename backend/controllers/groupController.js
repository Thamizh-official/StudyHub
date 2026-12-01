const Group = require('../models/Group');
const GroupMessage = require('../models/GroupMessage');
const Note = require('../models/Note');

// @desc    Get all study groups user belongs to
// @route   GET /api/groups
// @access  Private
exports.getGroups = async (req, res, next) => {
  try {
    const list = await Group.find({ members: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Create a new study group
// @route   POST /api/groups
// @access  Private
exports.createGroup = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Group name is required' });
    }

    let exists = await Group.findOne({ name: name.trim() });
    if (exists) {
      return res.status(400).json({ success: false, error: 'Group name already taken' });
    }

    const group = await Group.create({
      name: name.trim(),
      members: [req.user.id],
      sharedNotes: [],
    });

    res.status(201).json({
      success: true,
      data: group,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Join an existing study group by name
// @route   POST /api/groups/join
// @access  Private
exports.joinGroup = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Group name is required to join' });
    }

    let group = await Group.findOne({ name: name.trim() });
    if (!group) {
      return res.status(404).json({ success: false, error: 'Study group not found' });
    }

    // Check if user is already a member
    if (group.members.includes(req.user.id)) {
      return res.status(400).json({ success: false, error: 'You are already a member of this group' });
    }

    group.members.push(req.user.id);
    await group.save();

    res.status(200).json({
      success: true,
      data: group,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Get group details (members & shared notes)
// @route   GET /api/groups/:id
// @access  Private
exports.getGroupDetails = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('members', 'name email avatar')
      .populate('sharedNotes', 'title subject content');

    if (!group) {
      return res.status(404).json({ success: false, error: 'Group not found' });
    }

    if (!group.members.some((m) => m._id.toString() === req.user.id)) {
      return res.status(401).json({ success: false, error: 'Not authorized: Not a member' });
    }

    res.status(200).json({
      success: true,
      data: group,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Get group chat messages
// @route   GET /api/groups/:id/messages
// @access  Private
exports.getGroupMessages = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ success: false, error: 'Group not found' });
    }

    if (!group.members.includes(req.user.id)) {
      return res.status(401).json({ success: false, error: 'Not authorized: Not a member' });
    }

    const messages = await GroupMessage.find({ group: req.params.id })
      .sort({ createdAt: 1 })
      .populate('sender', 'name avatar');

    res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Post a group chat message
// @route   POST /api/groups/:id/messages
// @access  Private
exports.postGroupMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, error: 'Group not found' });
    }

    if (!group.members.includes(req.user.id)) {
      return res.status(401).json({ success: false, error: 'Not authorized: Not a member' });
    }

    let chatMessage = await GroupMessage.create({
      group: req.params.id,
      sender: req.user.id,
      message,
    });

    chatMessage = await chatMessage.populate('sender', 'name avatar');

    res.status(201).json({
      success: true,
      data: chatMessage,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Share a notebook note inside group
// @route   POST /api/groups/:id/share-note
// @access  Private
exports.shareNote = async (req, res, next) => {
  try {
    const { noteId } = req.body;
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ success: false, error: 'Group not found' });
    }

    if (!group.members.includes(req.user.id)) {
      return res.status(401).json({ success: false, error: 'Not authorized: Not a member' });
    }

    // Verify note exists
    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Check if already shared
    if (group.sharedNotes.includes(noteId)) {
      return res.status(400).json({ success: false, error: 'Note is already shared in this group' });
    }

    group.sharedNotes.push(noteId);
    await group.save();

    res.status(200).json({
      success: true,
      data: group,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
