const Resume = require('../models/Resume');
const JobListing = require('../models/JobListing');

// @desc    Get user's resume
// @route   GET /api/careers/resume
// @access  Private
exports.getResume = async (req, res, next) => {
  try {
    let resume = await Resume.findOne({ user: req.user.id });

    if (!resume) {
      resume = await Resume.create({
        user: req.user.id,
        name: req.user.name || '',
        email: req.user.email || '',
        skills: [],
        experience: [],
        education: [],
      });
    }

    res.status(200).json({
      success: true,
      data: resume,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Save or Update user's resume
// @route   POST /api/careers/resume
// @access  Private
exports.saveResume = async (req, res, next) => {
  try {
    req.body.user = req.user.id;

    let resume = await Resume.findOne({ user: req.user.id });

    if (resume) {
      resume = await Resume.findOneAndUpdate({ user: req.user.id }, req.body, {
        new: true,
        runValidators: true,
      });
    } else {
      resume = await Resume.create(req.body);
    }

    res.status(200).json({
      success: true,
      data: resume,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Get all job listings (creates mocks if list is empty)
// @route   GET /api/careers/jobs
// @access  Private
exports.getJobListings = async (req, res, next) => {
  try {
    let list = await JobListing.find({}).sort({ deadline: 1 });

    if (list.length === 0) {
      const mockJobs = [
        {
          title: 'Frontend Developer Intern',
          company: 'Google',
          link: 'https://careers.google.com',
          deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days out
        },
        {
          title: 'Data Science Intern',
          company: 'Meta',
          link: 'https://metacareers.com',
          deadline: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000), // 8 days out
        },
        {
          title: 'Full Stack Engineer Intern',
          company: 'Stripe',
          link: 'https://stripe.com/jobs',
          deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days out
        },
      ];
      list = await JobListing.insertMany(mockJobs);
    }

    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};
