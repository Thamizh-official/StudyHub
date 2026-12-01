const Notification = require('../models/Notification');
const Assignment = require('../models/Assignment');
const Exam = require('../models/Exam');
const Attendance = require('../models/Attendance');

// @desc    Check alerts and generate notification documents for a specific user
const checkNotificationsForUser = async (userId) => {
  try {
    const now = new Date();

    // 1. Check Upcoming Assignments (due within next 2 days)
    const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const pendingAssignments = await Assignment.find({
      user: userId,
      status: 'pending',
      dueDate: { $gte: now, $lte: twoDaysFromNow },
    });

    for (const task of pendingAssignments) {
      const msg = `Reminder: Assignment "${task.title}" is due soon on ${new Date(task.dueDate).toLocaleDateString()}!`;
      const exists = await Notification.findOne({ user: userId, type: 'assignment', message: msg });
      if (!exists) {
        await Notification.create({ user: userId, type: 'assignment', message: msg });
      }
    }

    // 2. Check Upcoming Exams (scheduled within next 3 days)
    const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const upcomingExams = await Exam.find({
      user: userId,
      examDate: { $gte: now, $lte: threeDaysFromNow },
    });

    for (const exam of upcomingExams) {
      const msg = `Exam Alert: "${exam.name}" exam is coming up on ${new Date(exam.examDate).toLocaleDateString()}!`;
      const exists = await Notification.findOne({ user: userId, type: 'exam', message: msg });
      if (!exists) {
        await Notification.create({ user: userId, type: 'exam', message: msg });
      }
    }

    // 3. Check Low Attendance Warnings (below 75%)
    const attendanceLogs = await Attendance.find({ user: userId });
    for (const att of attendanceLogs) {
      if (att.totalClasses > 0) {
        const rate = (att.attendedClasses / att.totalClasses) * 100;
        if (rate < 75) {
          const msg = `Attendance Warning: Your attendance in ${att.subject} has fallen to ${rate.toFixed(1)}% (threshold 75%).`;
          const exists = await Notification.findOne({ user: userId, type: 'attendance', message: msg });
          if (!exists) {
            await Notification.create({ user: userId, type: 'attendance', message: msg });
          }
        }
      }
    }

    // 4. Check Streak congratulations (Milestone 8 days)
    const streakMsg = `Congratulations! You have reached an 8-day Study Streak! Keep it up! 🏆`;
    const exists = await Notification.findOne({ user: userId, type: 'streak', message: streakMsg });
    if (!exists) {
      await Notification.create({ user: userId, type: 'streak', message: streakMsg });
    }
  } catch (err) {
    console.error('Error during user notification check sync:', err);
  }
};

// Export checker helper to make it available for the background cron task
exports.checkNotificationsForUser = checkNotificationsForUser;

// @desc    Get all notifications for user (syncs alerts on demand)
// @route   GET /api/notifications
// @access  Private
exports.getNotifications = async (req, res, next) => {
  try {
    // Run alert sync before retrieving notifications list
    await checkNotificationsForUser(req.user.id);

    const list = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id
// @access  Private
exports.markAsRead = async (req, res, next) => {
  try {
    let notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }

    if (notification.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    notification.read = true;
    await notification.save();

    res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Mark all user notifications as read
// @route   PUT /api/notifications
// @access  Private
exports.markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user.id, read: false },
      { $set: { read: true } }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
exports.deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }

    if (notification.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await notification.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
