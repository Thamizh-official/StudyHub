const Flashcard = require('../models/Flashcard');
const Note = require('../models/Note');

// @desc    Get user's flashcards (with optional due query filter)
// @route   GET /api/flashcards
// @access  Private
exports.getFlashcards = async (req, res, next) => {
  try {
    const { due } = req.query;
    let query = { user: req.user.id };

    if (due === 'true') {
      query.nextReviewDate = { $lte: new Date() };
    }

    const cards = await Flashcard.find(query).sort({ nextReviewDate: 1 });
    res.status(200).json({
      success: true,
      count: cards.length,
      data: cards,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Generate flashcards from note context using Claude API (with mock fallback)
// @route   POST /api/flashcards/generate
// @access  Private
exports.generateFlashcards = async (req, res, next) => {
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

    const systemPrompt = `You are a study card developer. Read the text provided and generate a list of exactly 4 flashcard QA items.
For each flashcard, define a short front question, and a short back answer.
You MUST output ONLY a valid JSON array matching this format:
[
  {
    "front": "Question or term details",
    "back": "Answer or concept definitions"
  }
]
Do NOT write introductory conversational text, do NOT wrap the output in markdown block indicators. Output only the JSON.`;

    let parsedCards = [];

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
          
          if (rawText.startsWith('```json')) {
            rawText = rawText.substring(7);
          }
          if (rawText.endsWith('```')) {
            rawText = rawText.substring(0, rawText.length - 3);
          }

          parsedCards = JSON.parse(rawText.trim());
        } else {
          console.warn('Anthropic API responded with error status:', response.status);
          parsedCards = generateMockFlashcards(note.title);
        }
      } catch (err) {
        console.warn('Failed to query Anthropic API, falling back to mock.', err);
        parsedCards = generateMockFlashcards(note.title);
      }
    } else {
      parsedCards = generateMockFlashcards(note.title);
    }

    // Save cards to MongoDB
    const cardsData = parsedCards.map((card) => ({
      user: req.user.id,
      note: noteId,
      front: card.front,
      back: card.back,
      nextReviewDate: new Date(),
    }));

    const createdCards = await Flashcard.insertMany(cardsData);

    res.status(201).json({
      success: true,
      count: createdCards.length,
      data: createdCards,
    });
  } catch (error) {
    console.error('Flashcard generation error:', error);
    res.status(500).json({ success: false, error: 'Server Error during flashcard generation' });
  }
};

// @desc    Log review score, update spaced repetition metadata using SuperMemo SM-2
// @route   PUT /api/flashcards/:id/review
// @access  Private
exports.reviewFlashcard = async (req, res, next) => {
  try {
    const { rating } = req.body; // 1 = Again, 2 = Hard, 3 = Good, 4 = Easy

    if (!rating || rating < 1 || rating > 4) {
      return res.status(400).json({ success: false, error: 'Invalid rating. Must be between 1 and 4.' });
    }

    let card = await Flashcard.findById(req.params.id);

    if (!card) {
      return res.status(404).json({ success: false, error: 'Flashcard not found' });
    }

    if (card.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    // Map user rating to standard SM-2 q input (0 to 5 scale)
    // 1 (Again) -> q = 0 (Repetition failed)
    // 2 (Hard)  -> q = 3 (Repetition succeeded, difficult)
    // 3 (Good)  -> q = 4 (Repetition succeeded, moderately easy)
    // 4 (Easy)  -> q = 5 (Repetition succeeded, extremely easy)
    let q = 4;
    if (rating === 1) q = 0;
    else if (rating === 2) q = 3;
    else if (rating === 3) q = 4;
    else if (rating === 4) q = 5;

    let { easeFactor, interval, repetitions } = card;

    if (q < 3) {
      // Repetition failed: restart review cycle
      repetitions = 0;
      interval = 1;
    } else {
      // Repetition succeeded
      if (repetitions === 0) {
        interval = 1;
      } else if (repetitions === 1) {
        interval = 6;
      } else {
        interval = Math.round(interval * easeFactor);
      }
      repetitions += 1;
    }

    // Calculate ease factor adjustment
    easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    if (easeFactor < 1.3) easeFactor = 1.3;

    // Calculate next review date: add interval in days
    const nextReviewDate = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);

    card.easeFactor = easeFactor;
    card.interval = interval;
    card.repetitions = repetitions;
    card.nextReviewDate = nextReviewDate;

    await card.save();

    res.status(200).json({
      success: true,
      data: card,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error during review' });
  }
};

// @desc    Delete flashcard
// @route   DELETE /api/flashcards/:id
// @access  Private
exports.deleteFlashcard = async (req, res, next) => {
  try {
    const card = await Flashcard.findById(req.params.id);

    if (!card) {
      return res.status(404).json({ success: false, error: 'Flashcard not found' });
    }

    if (card.user.toString() !== req.user.id) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    await card.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error during delete' });
  }
};

// Heuristic mock flashcard list builder
function generateMockFlashcards(noteTitle) {
  const titleLower = noteTitle.toLowerCase();

  if (titleLower.includes('react') || titleLower.includes('hook')) {
    return [
      {
        front: 'What is the purpose of React useState hook?',
        back: 'It declares state variables inside functional components to store reactive values.',
      },
      {
        front: 'When does the cleanup function in useEffect execute?',
        back: 'Right before the component unmounts, or before running the effect again due to dependency updates.',
      },
      {
        front: 'How does useRef differ from useState?',
        back: 'useRef stores persistent values without triggering component re-renders when mutated.',
      },
      {
        front: 'What is the standard dependencies array to trigger useEffect on mount only?',
        back: 'An empty array: []',
      },
    ];
  }

  if (titleLower.includes('mongoose') || titleLower.includes('database') || titleLower.includes('mongo')) {
    return [
      {
        front: 'What is Mongoose schema validation?',
        back: 'A configuration setting specifying datatypes, required constraints, and uniqueness checks for MongoDB fields.',
      },
      {
        front: 'Which schema option automatically trims whitespace from String values?',
        back: 'The "trim: true" configuration parameter.',
      },
      {
        front: 'How do you model one-to-many relationships in Mongoose?',
        back: 'By storing an array of Schema.Types.ObjectId values referencing the target collection.',
      },
      {
        front: 'What is the difference between Mongoose pre and post save hooks?',
        back: '"pre" runs before writing data (e.g. hashing passwords); "post" runs after DB write confirmation.',
      },
    ];
  }

  // Default
  return [
    {
      front: 'What is Active Recall?',
      back: 'Testing your memory by retrieving concept definitions without looking at note sheets.',
    },
    {
      front: 'How does the Feynman Technique work?',
      back: 'Explaining a complex topic in simple language as if teaching it to a child.',
    },
    {
      front: 'What is Spaced Repetition?',
      back: 'Reviewing information at increasing intervals over time to strengthen memory retention.',
    },
    {
      front: 'What is the default duration of a Pomodoro study session?',
      back: '25 minutes of focused study, followed by a 5-minute break.',
    },
  ];
}
