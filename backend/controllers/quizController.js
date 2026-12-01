const Quiz = require('../models/Quiz');
const QuizScore = require('../models/QuizScore');
const Note = require('../models/Note');

// @desc    Log a completed quiz score
// @route   POST /api/quizzes/score
// @access  Private
exports.logQuizScore = async (req, res, next) => {
  try {
    req.body.user = req.user.id;
    const scoreLog = await QuizScore.create(req.body);
    res.status(201).json({
      success: true,
      data: scoreLog,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Get user's past quiz scores
// @route   GET /api/quizzes/scores
// @access  Private
exports.getQuizScores = async (req, res, next) => {
  try {
    const scores = await QuizScore.find({ user: req.user.id }).sort({ completedAt: -1 });
    res.status(200).json({
      success: true,
      count: scores.length,
      data: scores,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Generate quiz from note context using Claude API (with mock fallback)
// @route   POST /api/quizzes/generate
// @access  Private
exports.generateQuiz = async (req, res, next) => {
  try {
    const { noteId } = req.body;

    if (!noteId) {
      return res.status(400).json({ success: false, error: 'Note context ID is required' });
    }

    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ success: false, error: 'Note context not found' });
    }

    // Verify ownership
    if (note.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    const cleanContent = note.content.replace(/<[^>]*>/g, '');

    const systemPrompt = `You are an educational quiz writer. Read the text provided and generate a multiple-choice quiz containing exactly 3 questions.
For each question, provide 4 options and the 0-indexed correct option.
You MUST output ONLY a valid JSON array matching this schema:
[
  {
    "questionText": "Question description",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0
  }
]
Do NOT write introductory conversational text, do NOT wrap the output in markdown block indicators. Output only the JSON.`;

    let parsedQuestions = [];

    // Check if Claude API key is set
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 1500,
            system: systemPrompt,
            messages: [{ role: 'user', content: cleanContent }],
          }),
        });

        if (response.ok) {
          const json = await response.json();
          let rawText = json.content[0].text.trim();
          
          // Fallback stripping of markdown block quotes if present
          if (rawText.startsWith('```json')) {
            rawText = rawText.substring(7);
          }
          if (rawText.endsWith('```')) {
            rawText = rawText.substring(0, rawText.length - 3);
          }

          parsedQuestions = JSON.parse(rawText.trim());
        } else {
          console.warn('Anthropic API responded with error status:', response.status);
          parsedQuestions = generateMockQuiz(note.title);
        }
      } catch (err) {
        console.warn('Failed to query Anthropic API, falling back to mock.', err);
        parsedQuestions = generateMockQuiz(note.title);
      }
    } else {
      parsedQuestions = generateMockQuiz(note.title);
    }

    // Save generated quiz to Mongoose Quiz model
    const quiz = await Quiz.create({
      user: req.user.id,
      title: `${note.title} Quiz`,
      subject: note.subject,
      questions: parsedQuestions,
    });

    res.status(201).json({
      success: true,
      data: quiz,
    });
  } catch (error) {
    console.error('Quiz generation error:', error);
    res.status(500).json({ success: false, error: 'Server Error during quiz generation' });
  }
};

// Heuristic mock quiz generator
function generateMockQuiz(noteTitle) {
  const titleLower = noteTitle.toLowerCase();

  if (titleLower.includes('react') || titleLower.includes('hook')) {
    return [
      {
        questionText: 'Which React hook is used to declare state variables in functional components?',
        options: ['useEffect', 'useRef', 'useState', 'useContext'],
        correctAnswer: 2,
      },
      {
        questionText: 'What is the correct way to trigger a side effect on component mount only inside useEffect?',
        options: [
          'Pass no dependencies array',
          'Pass an empty dependencies array []',
          'Pass a variable in dependencies array',
          'Return a cleanup function',
        ],
        correctAnswer: 1,
      },
      {
        questionText: 'Does updating a useRef value trigger a component re-render?',
        options: [
          'Yes, always',
          'No, never',
          'Only if the value is printed',
          'Yes, if used inside layouts',
        ],
        correctAnswer: 1,
      },
    ];
  }

  if (titleLower.includes('mongoose') || titleLower.includes('database') || titleLower.includes('mongo')) {
    return [
      {
        questionText: 'Which Mongoose Schema option prevents duplicate document keys inside MongoDB?',
        options: ['required', 'unique', 'trim', 'lowercase'],
        correctAnswer: 1,
      },
      {
        questionText: 'In Mongoose schemas, which data type is used to reference another collection ID?',
        options: ['String', 'Number', 'mongoose.Schema.Types.ObjectId', 'Array'],
        correctAnswer: 2,
      },
      {
        questionText: 'What is the purpose of Mongoose middleware "pre-save" hooks?',
        options: [
          'Modify credentials before writing to DB (e.g. hash password)',
          'Compress document files',
          'Query other databases',
          'Log connection details',
        ],
        correctAnswer: 0,
      },
    ];
  }

  // Default quiz
  return [
    {
      questionText: `Which active recall study method is most effective for reviewing the topic "${noteTitle}"?`,
      options: [
        'Re-reading the note text multiple times',
        'Highlighting keywords with colored markers',
        'Testing yourself using multiple-choice questions without referencing notes',
        'Sleeping immediately after reading',
      ],
      correctAnswer: 2,
    },
    {
      questionText: 'What does the Feynman Technique recommend when trying to master a complex study topic?',
      options: [
        'Try explaining the concept simply as if teaching a child',
        'Memorizing paragraphs word for word',
        'Doing 4-hour study blocks without taking breaks',
        'Copying formulas repeatedly on scrap paper',
      ],
      correctAnswer: 0,
    },
    {
      questionText: 'Under the Pomodoro Technique, what is the default work-to-break ratio in minutes?',
      options: ['10 mins work, 2 mins break', '25 mins work, 5 mins break', '50 mins work, 10 mins break', '90 mins work, 15 mins break'],
      correctAnswer: 1,
    },
  ];
}
