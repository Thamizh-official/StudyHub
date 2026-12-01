const Timetable = require('../models/Timetable');

// @desc    Get user's timetable
// @route   GET /api/timetable
// @access  Private
exports.getTimetable = async (req, res, next) => {
  try {
    const timetable = await Timetable.findOne({ user: req.user.id });
    
    if (!timetable) {
      return res.status(200).json({
        success: true,
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      data: timetable,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};

// @desc    Save/Update user's timetable
// @route   POST /api/timetable
// @access  Private
exports.saveTimetable = async (req, res, next) => {
  try {
    let timetable = await Timetable.findOne({ user: req.user.id });

    const timetableData = {
      user: req.user.id,
      subjects: req.body.subjects,
      freeHoursPerWeek: req.body.freeHoursPerWeek,
      schedule: req.body.schedule,
    };

    if (timetable) {
      timetable = await Timetable.findByIdAndUpdate(timetable._id, timetableData, {
        new: true,
        runValidators: true,
      });
    } else {
      timetable = await Timetable.create(timetableData);
    }

    res.status(200).json({
      success: true,
      data: timetable,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Server Error',
    });
  }
};

// @desc    Auto-generate a draft schedule based on subjects, priority, and free hours
// @route   POST /api/timetable/generate
// @access  Private
exports.generateTimetable = async (req, res, next) => {
  try {
    const { subjects, freeHoursPerWeek } = req.body;

    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a list of subjects',
      });
    }

    if (!freeHoursPerWeek || freeHoursPerWeek <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide valid free hours per week',
      });
    }

    // 1. Calculate subject weights based on priority
    // High = 3, Medium = 2, Low = 1
    const getWeight = (prio) => {
      if (prio === 'high') return 3;
      if (prio === 'medium') return 2;
      return 1;
    };

    const weightedSubjects = subjects.map((sub) => {
      const weight = getWeight(sub.priority);
      return {
        ...sub,
        weight,
        score: sub.hoursNeeded * weight,
      };
    });

    const totalScore = weightedSubjects.reduce((acc, curr) => acc + curr.score, 0);

    // 2. Proportional hour allocation
    let allocatedSlots = weightedSubjects.map((sub) => {
      const share = sub.score / totalScore;
      let hours = Math.round(share * freeHoursPerWeek);
      if (hours === 0) hours = 1; // Ensure every subject gets at least 1 hour
      return {
        name: sub.name,
        hours,
      };
    });

    // 3. Adjust total allocated hours to exactly match freeHoursPerWeek if there's mismatch
    let allocatedSum = allocatedSlots.reduce((acc, curr) => acc + curr.hours, 0);
    let diff = freeHoursPerWeek - allocatedSum;

    while (diff !== 0) {
      if (diff > 0) {
        // Add hours to the highest priority subject
        allocatedSlots[0].hours += 1;
        diff -= 1;
      } else {
        // Subtract hours from subjects with > 1 hour
        const reducible = allocatedSlots.find((s) => s.hours > 1);
        if (reducible) {
          reducible.hours -= 1;
          diff += 1;
        } else {
          // If all are 1 hour, break to prevent negative values
          break;
        }
      }
    }

    // 4. Distribute hours into standard slots across Monday-Sunday
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const generatedSchedule = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: [],
    };

    // Flatten hours into a list of 1-hour slots
    const slotList = [];
    allocatedSlots.forEach((sub) => {
      for (let i = 0; i < sub.hours; i++) {
        slotList.push(sub.name);
      }
    });

    // Shuffle slots slightly or arrange them sequentially so the user doesn't study the same subject back-to-back
    // For simplicity, we alternate them.
    const sortedSlots = [];
    let listCopy = [...slotList];
    while (listCopy.length > 0) {
      // Find unique subjects left
      const uniques = [...new Set(listCopy)];
      uniques.forEach((name) => {
        sortedSlots.push(name);
        const index = listCopy.indexOf(name);
        if (index > -1) {
          listCopy.splice(index, 1);
        }
      });
    }

    // Define standard study times throughout the day
    const timeBlocks = [
      '09:00 - 10:00',
      '11:00 - 12:00',
      '14:00 - 15:00',
      '16:00 - 17:00',
      '19:00 - 20:00',
    ];

    // Distribute slots across days
    let dayIndex = 0;
    sortedSlots.forEach((subjectName, idx) => {
      const day = days[dayIndex];
      const slotsScheduled = generatedSchedule[day].length;
      
      // Determine slot time block, wrap if too many slots in one day
      const timeBlock = timeBlocks[slotsScheduled % timeBlocks.length];

      generatedSchedule[day].push({
        _id: `slot-${Date.now()}-${idx}`,
        time: timeBlock,
        subject: subjectName,
        duration: 60, // 60 minutes
      });

      // Move to next day (Monday -> Tuesday -> ... -> Sunday -> Monday)
      dayIndex = (dayIndex + 1) % days.length;
    });

    res.status(200).json({
      success: true,
      data: {
        subjects,
        freeHoursPerWeek,
        schedule: generatedSchedule,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to generate timetable',
    });
  }
};
