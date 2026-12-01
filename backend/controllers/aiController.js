const ChatHistory = require('../models/ChatHistory');
const Note = require('../models/Note');

// @desc    Get user's chat history
// @route   GET /api/ai/history
// @access  Private
exports.getChatHistory = async (req, res, next) => {
  try {
    let history = await ChatHistory.findOne({ user: req.user.id });
    
    if (!history) {
      history = await ChatHistory.create({
        user: req.user.id,
        messages: [
          {
            sender: 'ai',
            text: 'Hello! I am your AI Study Assistant. Select a note as context or ask me any question about your subjects.',
          },
        ],
      });
    }

    res.status(200).json({
      success: true,
      data: history,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error' });
  }
};

// @desc    Post user query, fetch Claude response (with mock fallback)
// @route   POST /api/ai/chat
// @access  Private
exports.postChatMessage = async (req, res, next) => {
  try {
    const { message, noteContextId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message content is required' });
    }

    let history = await ChatHistory.findOne({ user: req.user.id });
    if (!history) {
      history = await ChatHistory.create({ user: req.user.id, messages: [] });
    }

    // Append user message to history
    history.messages.push({ sender: 'user', text: message });

    // Fetch Note text context if noteId is passed
    let noteText = '';
    let noteTitle = '';
    if (noteContextId) {
      const note = await Note.findById(noteContextId);
      if (note) {
        noteTitle = note.title;
        // Strip HTML tags for context prompt
        const cleanContent = note.content.replace(/<[^>]*>/g, '');
        noteText = `Note Context:\nTitle: ${note.title}\nSubject: ${note.subject}\nContent:\n${cleanContent}`;
      }
    }

    const systemPrompt = `You are a helpful AI study assistant for StudyHub. Help the student understand their academic notes, concepts, and solve problems. Keep responses educational, clear, and structured.`;
    const promptContent = noteText
      ? `Student's note context:\n${noteText}\n\nStudent's Question:\n${message}`
      : message;

    let aiResponseText = '';

    // If Anthropic Claude API key is set in environment, execute network request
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
            max_tokens: 1024,
            system: systemPrompt,
            messages: [{ role: 'user', content: promptContent }],
          }),
        });

        if (response.ok) {
          const json = await response.json();
          aiResponseText = json.content[0].text;
        } else {
          console.warn('Anthropic API responded with error status:', response.status);
          aiResponseText = generateMockResponse(message, noteTitle);
        }
      } catch (err) {
        console.warn('Failed to query Anthropic API, falling back to mock.', err);
        aiResponseText = generateMockResponse(message, noteTitle);
      }
    } else {
      // Mock advisor response generator
      aiResponseText = generateMockResponse(message, noteTitle);
    }

    // Append AI response to history
    history.messages.push({ sender: 'ai', text: aiResponseText });
    await history.save();

    res.status(200).json({
      success: true,
      data: history.messages[history.messages.length - 1],
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server Error during chat' });
  }
};

// Heuristic mock advisor response generator
function generateMockResponse(query, noteTitle) {
  const queryLower = query.toLowerCase();
  
  let prefix = '';
  if (noteTitle) {
    prefix = `[Context Note: "${noteTitle}"]\n\n`;
  }

  if (queryLower.includes('react') || queryLower.includes('hook')) {
    return prefix + `To manage state and side effects in React, you use Hooks. Here is a quick summary:
- **useState**: Keeps track of state values in functional components.
- **useEffect**: Runs side effects like data fetching or DOM updates.
- **useRef**: Holds references to DOM nodes without causing re-renders.

Let me know if you would like me to write a sample React hook component!`;
  }

  if (queryLower.includes('mongoose') || queryLower.includes('database') || queryLower.includes('mongo')) {
    return prefix + `Mongoose schemas define model validation rules inside MongoDB. Key parameters include:
- \`type\`: Data type declaration (String, Number, Date, ObjectId).
- \`required\`: Toggles mandatory inputs with error messages.
- \`unique\`: Prevents duplicate entries.

Would you like me to write a custom Mongoose validation schema template?`;
  }

  if (noteTitle) {
    return prefix + `I have analyzed your note context. Here are some study points:
1. **Core Concept**: Identify the main formulas and definitions inside the note.
2. **Key Terms**: Review the technical words defined in the content.
3. **Practice**: Try summarizing this topic in 3 bullet points.

Feel free to ask a specific question about these topics!`;
  }

  return `That is a great academic question! As your StudyHub AI Advisor, here is how you should structure your study:
1. **Divide Concepts**: Break down the topic into smaller chunks.
2. **Active Recall**: Test yourself by writing down everything you know without looking.
3. **Feynman Technique**: Try explaining the concept simply as if teaching a child.

What specific subject details would you like to review next?`;
}
