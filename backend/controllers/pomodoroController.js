const PomodoroSession = require('../models/PomodoroSession');

// @desc    Get all completed Pomodoro sessions for currently logged in user
// @route   GET /api/pomodoro
// @access  Private
exports.getSessions = async (req, res, next) => {
  try {
    const sessions = await PomodoroSession.find({ user: req.user.id }).sort({ completedAt: -1 });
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

// @desc    Log a completed Pomodoro session
// @route   POST /api/pomodoro
// @access  Private
exports.logSession = async (req, res, next) => {
  try {
    // Inject user ID
    req.body.user = req.user.id;

    const session = await PomodoroSession.create(req.body);
    res.status(201).json({
      success: true,
      data: session,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        error: messages,
      });
    }
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};
