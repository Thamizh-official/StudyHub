const SubjectProgress = require('../models/SubjectProgress');

// @desc    Get all subjects syllabus progress logs for user
// @route   GET /api/subject-progress
// @access  Private
exports.getProgress = async (req, res, next) => {
  try {
    const list = await SubjectProgress.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Create a new syllabus subject tracker
// @route   POST /api/subject-progress
// @access  Private
exports.createSubjectProgress = async (req, res, next) => {
  try {
    req.body.user = req.user.id;

    // Check if tracker already exists for the subject
    let exists = await SubjectProgress.findOne({ user: req.user.id, subject: req.body.subject.trim() });
    if (exists) {
      return res.status(400).json({
        success: false,
        error: 'Syllabus tracker for this subject already exists',
      });
    }

    const progress = await SubjectProgress.create(req.body);
    res.status(201).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, error: messages });
    }
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Update subject name or check off topics list
// @route   PUT /api/subject-progress/:id
// @access  Private
exports.updateSubjectProgress = async (req, res, next) => {
  try {
    let progress = await SubjectProgress.findById(req.params.id);

    if (!progress) {
      return res.status(404).json({ success: false, error: 'Syllabus tracker not found' });
    }

    // Verify ownership
    if (progress.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    progress = await SubjectProgress.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: progress,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Delete subject tracker
// @route   DELETE /api/subject-progress/:id
// @access  Private
exports.deleteSubjectProgress = async (req, res, next) => {
  try {
    const progress = await SubjectProgress.findById(req.params.id);

    if (!progress) {
      return res.status(404).json({ success: false, error: 'Syllabus tracker not found' });
    }

    // Verify ownership
    if (progress.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await progress.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
