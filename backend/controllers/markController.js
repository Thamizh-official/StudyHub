const Mark = require('../models/Mark');

// @desc    Get all marks entries for logged in user
// @route   GET /api/marks
// @access  Private
exports.getMarks = async (req, res, next) => {
  try {
    const list = await Mark.find({ user: req.user.id }).sort({ semester: 1, subject: 1 });
    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Create a new marks entry
// @route   POST /api/marks
// @access  Private
exports.createMark = async (req, res, next) => {
  try {
    req.body.user = req.user.id;

    const entry = await Mark.create(req.body);
    res.status(201).json({
      success: true,
      data: entry,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, error: messages });
    }
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Update marks entry details
// @route   PUT /api/marks/:id
// @access  Private
exports.updateMark = async (req, res, next) => {
  try {
    let entry = await Mark.findById(req.params.id);

    if (!entry) {
      return res.status(404).json({ success: false, error: 'Mark entry not found' });
    }

    // Verify ownership
    if (entry.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    entry = await Mark.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: entry,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Delete marks entry
// @route   DELETE /api/marks/:id
// @access  Private
exports.deleteMark = async (req, res, next) => {
  try {
    const entry = await Mark.findById(req.params.id);

    if (!entry) {
      return res.status(404).json({ success: false, error: 'Mark entry not found' });
    }

    // Verify ownership
    if (entry.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await entry.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
