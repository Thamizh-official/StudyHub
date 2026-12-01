import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  Sparkles, Send, Bot, User, BookOpen, AlertCircle,
  BrainCircuit, ChevronRight, X, Trash2
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/ai';
const NOTES_URL = 'http://localhost:5000/api/notes';

const AiStudyAssistant = () => {
  const { token } = useAuth();
  const chatEndRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [notes, setNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState('');
  
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Fetch Saved Notes (to use as context)
  const fetchNotes = async () => {
    try {
      const res = await fetch(NOTES_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const json = await res.json();
        setNotes(json.data || []);
      }
    } catch (err) {
      const stored = localStorage.getItem('studyhub-mock-notes');
      if (stored) {
        setNotes(JSON.parse(stored));
      }
    }
  };

  // Fetch Chat History
  const fetchChatHistory = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/history`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve chat logs');
      const json = await res.json();
      setMessages(json.data.messages || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-chat-history');
      if (stored) {
        setMessages(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            sender: 'ai',
            text: 'Hello! I am your AI Study Assistant. Select a note as context or ask me any question about your subjects.',
            createdAt: new Date().toISOString(),
          },
        ];
        setMessages(initialMock);
        localStorage.setItem('studyhub-mock-chat-history', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading offline study advisor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotes();
      fetchChatHistory();
    }
  }, [token]);

  // Auto-scroll chat view to the bottom
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  // Handle Send Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const userMessageText = input.trim();
    setInput('');
    setSending(true);

    const userMsg = {
      sender: 'user',
      text: userMessageText,
      createdAt: new Date().toISOString(),
    };

    // Optimistically update list
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);

    if (isOfflineMode) {
      // Offline fallback processing
      setTimeout(() => {
        const note = notes.find((n) => n._id === selectedNoteId);
        const replyText = generateClientMockReply(userMessageText, note?.title);
        
        const aiMsg = {
          sender: 'ai',
          text: replyText,
          createdAt: new Date().toISOString(),
        };

        const finalMessages = [...updatedMessages, aiMsg];
        setMessages(finalMessages);
        localStorage.setItem('studyhub-mock-chat-history', JSON.stringify(finalMessages));
        setSending(false);
      }, 1000);
    } else {
      // Dispatch payload to API
      try {
        const res = await fetch(`${API_URL}/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: userMessageText,
            noteContextId: selectedNoteId || null,
          }),
        });

        const json = await res.json();
        if (res.ok && json.success) {
          setMessages([...updatedMessages, json.data]);
        } else {
          toast.error(json.error || 'Failed to fetch AI reply');
        }
      } catch (err) {
        toast.error('Failed to connect to AI server.');
      } finally {
        setSending(false);
      }
    }
  };

  // Client-side mock responder helper
  const generateClientMockReply = (query, noteTitle) => {
    const q = query.toLowerCase();
    let prefix = noteTitle ? `[Note: "${noteTitle}"]\n` : '';
    
    if (q.includes('react') || q.includes('hook')) {
      return prefix + `React hooks are helper functions that allow functional components to manage local state values and trigger side effects. Key hooks include:\n1. **useState**: Declares reactive state values.\n2. **useEffect**: Handles data fetching or subscriptions.`;
    }
    if (q.includes('mongoose') || q.includes('database')) {
      return prefix + `Mongoose acts as a schemas validation mapping layer between Node.js and MongoDB. Schemas define validation limits such as data types, required constraints, and unique fields.`;
    }
    return `That is a great question! As your StudyHub tutor, I suggest looking into this concept by explaining it in simple terms or teaching it to a classmate. Let me know if you want me to summarize your note context!`;
  };

  // Clear Chat History logs
  const handleClearHistory = () => {
    if (!window.confirm('Clear AI chat history log?')) return;
    const initial = [
      {
        sender: 'ai',
        text: 'Hello! I am your AI Study Assistant. Select a note as context or ask me any question about your subjects.',
        createdAt: new Date().toISOString(),
      },
    ];
    setMessages(initial);
    if (isOfflineMode) {
      localStorage.setItem('studyhub-mock-chat-history', JSON.stringify(initial));
    }
  };

  const selectedNote = notes.find((n) => n._id === selectedNoteId);

  return (
    <div className="space-y-6 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <BrainCircuit className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">AI Study Assistant</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Ask study questions, review notes, and receive structured tutoring explanations.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleClearHistory}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-550 dark:text-slate-350 rounded-2xl text-xs flex items-center space-x-1 cursor-pointer border border-transparent"
            title="Clear Chat Logs"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">Clear Chat</span>
          </button>
          
          {isOfflineMode && (
            <span className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-xs font-bold">
              Local Advisor
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-190px)] min-h-[500px]">
        {/* Left Side Column: Context Selection (1/4 width) */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-5 shadow-sm space-y-5 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center space-x-2">
              <BookOpen className="h-4 w-4 text-indigo-505" />
              <span>Prompt Note Context</span>
            </h3>

            <p className="text-xs text-slate-550 leading-relaxed">
              Attach one of your notebook notes as context. The chatbot will read its contents and answer questions based on the text.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="context-note-select" className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                Select Study Note
              </label>
              <select
                id="context-note-select"
                value={selectedNoteId}
                onChange={(e) => setSelectedNoteId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs focus:outline-none text-slate-855 dark:text-slate-200 font-semibold"
              >
                <option value="">-- No Context Note --</option>
                {notes.map((n) => (
                  <option key={n._id} value={n._id}>
                    {n.title} ({n.subject})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Context Preview */}
          {selectedNote && (
            <div className="p-4 bg-primary-50/15 border border-primary-500/10 rounded-2xl space-y-2 animate-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-primary-600 uppercase tracking-wide">Active Context</span>
                <button
                  onClick={() => setSelectedNoteId('')}
                  className="text-slate-400 hover:text-red-500 p-0.5 bg-transparent border-0 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <h4 className="font-bold text-xs text-slate-855 dark:text-slate-200 truncate">{selectedNote.title}</h4>
              <p className="text-[9px] text-slate-400 font-semibold">Subject: {selectedNote.subject}</p>
            </div>
          )}
        </div>

        {/* Right Columns: Chat window thread (3/4 width) */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex flex-col h-full overflow-hidden">
          {/* Messages list */}
          <div className="flex-grow p-6 overflow-y-auto space-y-4">
            {messages.map((msg, index) => {
              const isAi = msg.sender === 'ai';
              return (
                <div key={index} className={`flex ${isAi ? 'justify-start' : 'justify-end'}`}>
                  <div className={`flex items-start space-x-2.5 max-w-[85%] sm:max-w-[70%]`}>
                    {isAi && (
                      <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400 rounded-xl shrink-0">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    
                    <div className={`p-4 rounded-2.5xl text-xs leading-relaxed space-y-1 ${
                      isAi
                        ? 'bg-slate-100 dark:bg-slate-850 text-slate-855 dark:text-slate-150 rounded-tl-none'
                        : 'bg-primary-600 text-white rounded-tr-none shadow-md font-medium'
                    }`}>
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      
                      <span className={`text-[8px] block text-right mt-1.5 font-bold ${
                        isAi ? 'text-slate-400' : 'text-primary-100'
                      }`}>
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {!isAi && (
                      <div className="p-2 bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 rounded-xl shrink-0">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Typing Indicator */}
            {sending && (
              <div className="flex justify-start">
                <div className="flex items-start space-x-2.5 max-w-[70%]">
                  <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400 rounded-xl shrink-0 animate-pulse">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="p-3 bg-slate-100 dark:bg-slate-850 rounded-2xl rounded-tl-none">
                    <div className="flex space-x-1 items-center h-3">
                      <div className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Form message input container */}
          <div className="p-4 border-t border-slate-100 dark:border-slate-805 bg-slate-50/50 dark:bg-slate-950/25">
            <form onSubmit={handleSendMessage} className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={selectedNote ? `Ask about "${selectedNote.title}"...` : "Ask a study question..."}
                className="flex-grow px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-primary-500 rounded-2xl focus:outline-none text-xs text-slate-855 dark:text-slate-100 shadow-sm"
                required
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="p-3 bg-primary-600 hover:bg-primary-750 text-white rounded-2xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiStudyAssistant;
