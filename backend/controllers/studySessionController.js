const StudySession = require('../models/StudySession');

// @desc    Get all study sessions for current logged in user
// @route   GET /api/study-sessions
// @access  Private
exports.getStudySessions = async (req, res, next) => {
  try {
    const sessions = await StudySession.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};

// @desc    Create a study session
// @route   POST /api/study-sessions
// @access  Private
exports.createStudySession = async (req, res, next) => {
  try {
    // Add user to body
    req.body.user = req.user.id;

    const session = await StudySession.create(req.body);
    res.status(201).json({
      success: true,
      data: session,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        error: messages,
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Server Error',
      });
    }
  }
};

// @desc    Delete a study session
// @route   DELETE /api/study-sessions/:id
// @access  Private
exports.deleteStudySession = async (req, res, next) => {
  try {
    const session = await StudySession.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'No study session found',
      });
    }

    // Make sure user owns the study session
    if (session.user.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        error: 'User not authorized to delete this session',
      });
    }

    await session.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};
