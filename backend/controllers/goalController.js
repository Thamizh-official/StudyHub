const Goal = require('../models/Goal');

// Helper to calculate progress percentage based on milestones
const calculateProgress = (milestones) => {
  if (!milestones || milestones.length === 0) return 0;
  const completed = milestones.filter((m) => m.completed).length;
  return Math.round((completed / milestones.length) * 100);
};

// @desc    Get all goals for currently logged in user
// @route   GET /api/goals
// @access  Private
exports.getGoals = async (req, res, next) => {
  try {
    const goals = await Goal.find({ user: req.user.id }).sort({ targetDate: 1 });
    res.status(200).json({
      success: true,
      count: goals.length,
      data: goals,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Create a new study goal
// @route   POST /api/goals
// @access  Private
exports.createGoal = async (req, res, next) => {
  try {
    req.body.user = req.user.id;
    
    // Calculate initial progress
    if (req.body.milestones) {
      req.body.progress = calculateProgress(req.body.milestones);
    }

    const goal = await Goal.create(req.body);
    res.status(201).json({
      success: true,
      data: goal,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, error: messages });
    }
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Update goal details or check off milestones
// @route   PUT /api/goals/:id
// @access  Private
exports.updateGoal = async (req, res, next) => {
  try {
    let goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ success: false, error: 'Goal not found' });
    }

    // Verify ownership
    if (goal.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized to update this goal' });
    }

    // Recalculate progress if milestones are updated in the request body
    if (req.body.milestones) {
      req.body.progress = calculateProgress(req.body.milestones);
    }

    goal = await Goal.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: goal,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Delete a study goal
// @route   DELETE /api/goals/:id
// @access  Private
exports.deleteGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findById(req.params.id);

    if (!goal) {
      return res.status(404).json({ success: false, error: 'Goal not found' });
    }

    // Verify ownership
    if (goal.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized to delete this goal' });
    }

    await goal.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
