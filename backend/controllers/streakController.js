const Streak = require('../models/Streak');
const User = require('../models/User');

// Helper to calculate difference in calendar days between two dates
const getDayDifference = (d1, d2) => {
  const date1 = new Date(d1);
  const date2 = new Date(d2);
  
  // Set times to midnight to calculate calendar day diffs
  date1.setHours(0, 0, 0, 0);
  date2.setHours(0, 0, 0, 0);

  const diffTime = Math.abs(date2 - date1);
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
};

// @desc    Get user streak details (syncs daily check-in on-demand)
// @route   GET /api/streak
// @access  Private
exports.syncStreak = async (req, res, next) => {
  try {
    let streak = await Streak.findOne({ user: req.user.id });
    const now = new Date();

    if (!streak) {
      // First check-in
      streak = await Streak.create({
        user: req.user.id,
        currentStreak: 1,
        longestStreak: 1,
        lastActiveDate: now,
        points: 10,
        badges: ['welcome-badge'],
      });
      return res.status(200).json({ success: true, data: streak });
    }

    // Daily Check-in Differential Calculation
    const lastActive = streak.lastActiveDate;
    if (lastActive) {
      const diffDays = getDayDifference(lastActive, now);

      if (diffDays === 1) {
        // Consecutive check-in
        streak.currentStreak += 1;
        if (streak.currentStreak > streak.longestStreak) {
          streak.longestStreak = streak.currentStreak;
        }
        streak.points += 10;
        streak.lastActiveDate = now;
      } else if (diffDays > 1) {
        // Broken streak
        streak.currentStreak = 1;
        streak.points += 10;
        streak.lastActiveDate = now;
      }
      // If diffDays === 0, user already checked in today - do nothing
    } else {
      streak.currentStreak = 1;
      streak.longestStreak = 1;
      streak.lastActiveDate = now;
      streak.points += 10;
    }

    // Award milestones badges
    if (streak.currentStreak >= 7 && !streak.badges.includes('7-day-streak')) {
      streak.badges.push('7-day-streak');
    }
    if (streak.currentStreak >= 30 && !streak.badges.includes('30-day-streak')) {
      streak.badges.push('30-day-streak');
    }
    if (streak.points >= 100 && !streak.badges.includes('century-club')) {
      streak.badges.push('century-club');
    }

    await streak.save();

    res.status(200).json({
      success: true,
      data: streak,
    });
  } catch (error) {
    console.error('Streak sync error:', error);
    res.status(500).json({ success: false, error: 'Server Error during streak sync' });
  }
};

// @desc    Get top users leaderboard sorted by points
// @route   GET /api/streak/leaderboard
// @access  Private
exports.getLeaderboard = async (req, res, next) => {
  try {
    const list = await Streak.find({})
      .sort({ points: -1 })
      .limit(10)
      .populate('user', 'name avatar');

    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    res.status(500).json({ success: false, error: 'Server Error during leaderboard fetch' });
  }
};
