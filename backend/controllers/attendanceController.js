const Attendance = require('../models/Attendance');

// @desc    Get all attendance logs for logged in user
// @route   GET /api/attendance
// @access  Private
exports.getAttendance = async (req, res, next) => {
  try {
    const list = await Attendance.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Create a new subject attendance tracker
// @route   POST /api/attendance
// @access  Private
exports.createAttendanceSubject = async (req, res, next) => {
  try {
    req.body.user = req.user.id;

    // Check if tracker already exists for the subject
    let exists = await Attendance.findOne({ user: req.user.id, subject: req.body.subject.trim() });
    if (exists) {
      return res.status(400).json({
        success: false,
        error: 'Attendance tracker for this subject already exists',
      });
    }

    const attendance = await Attendance.create(req.body);
    res.status(201).json({
      success: true,
      data: attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Mark present or absent (increments counters)
// @route   PUT /api/attendance/:id/mark
// @access  Private
exports.markAttendance = async (req, res, next) => {
  try {
    let attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({ success: false, error: 'Tracker not found' });
    }

    // Verify ownership
    if (attendance.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    const { status } = req.body; // 'present' or 'absent'
    if (status === 'present') {
      attendance.attendedClasses += 1;
      attendance.totalClasses += 1;
    } else if (status === 'absent') {
      attendance.totalClasses += 1;
    } else if (status === 'reset') {
      // Revert/reset counters
      attendance.attendedClasses = 0;
      attendance.totalClasses = 0;
    } else {
      return res.status(400).json({ success: false, error: 'Invalid attendance status' });
    }

    await attendance.save();

    res.status(200).json({
      success: true,
      data: attendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Delete subject tracker
// @route   DELETE /api/attendance/:id
// @access  Private
exports.deleteAttendanceSubject = async (req, res, next) => {
  try {
    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({ success: false, error: 'Tracker not found' });
    }

    // Verify ownership
    if (attendance.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await attendance.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
