import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  Sparkles, Plus, Trash2, Award, Zap, HelpCircle,
  AlertCircle, BookOpen, RotateCw, CheckCircle, Info
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/flashcards';
const NOTES_URL = 'http://localhost:5000/api/notes';

const AiFlashcards = () => {
  const { token } = useAuth();

  const [notes, setNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState('');
  
  // Flashcard Deck States
  const [deck, setDeck] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Active view: 'review' or 'browser' (lists all generated cards)
  const [activeTab, setActiveTab] = useState('review');

  // Fetch saved notes (context source)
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
      if (stored) setNotes(JSON.parse(stored));
    }
  };

  // Fetch Flashcards deck
  const fetchFlashcards = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve flashcards');
      const json = await res.json();
      setDeck(json.data || []);
      setIsOfflineMode(false);
      setError(null);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-flashcards');
      if (stored) {
        setDeck(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'fc-mock-1',
            front: 'What is the purpose of React useState hook?',
            back: 'It declares state variables inside functional components to store reactive values.',
            easeFactor: 2.5,
            interval: 0,
            repetitions: 0,
            nextReviewDate: new Date().toISOString(),
          },
          {
            _id: 'fc-mock-2',
            front: 'When does the cleanup function in useEffect execute?',
            back: 'Right before the component unmounts, or before running the effect again due to dependency updates.',
            easeFactor: 2.5,
            interval: 0,
            repetitions: 0,
            nextReviewDate: new Date().toISOString(),
          },
        ];
        setDeck(initialMock);
        localStorage.setItem('studyhub-mock-flashcards', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached study flashcard decks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotes();
      fetchFlashcards();
    }
  }, [token]);

  // Generate Flashcards from Note
  const handleGenerateCards = async (e) => {
    e.preventDefault();
    if (!selectedNoteId) {
      toast.error('Please select a note context to generate flashcards.');
      return;
    }

    setGenerating(true);
    setError(null);

    if (isOfflineMode) {
      // Replicate generation logic locally (offline fallback)
      setTimeout(() => {
        const note = notes.find((n) => n._id === selectedNoteId);
        const mockQAs = runLocalCardBuilder(note?.title);
        
        const newCards = mockQAs.map((item, idx) => ({
          _id: `mock-fc-${Date.now()}-${idx}`,
          note: selectedNoteId,
          front: item.front,
          back: item.back,
          easeFactor: 2.5,
          interval: 0,
          repetitions: 0,
          nextReviewDate: new Date().toISOString(),
        }));

        const updatedDeck = [...newCards, ...deck];
        setDeck(updatedDeck);
        localStorage.setItem('studyhub-mock-flashcards', JSON.stringify(updatedDeck));
        setGenerating(false);
        setCurrentIndex(0);
        setIsFlipped(false);
      }, 1550);
    } else {
      // Dispatch payload to API
      try {
        const res = await fetch(`${API_URL}/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ noteId: selectedNoteId }),
        });

        const json = await res.json();
        if (res.ok && json.success) {
          setDeck([...json.data, ...deck]);
          setCurrentIndex(0);
          setIsFlipped(false);
        } else {
          setError(json.error || 'Failed to generate flashcards');
        }
      } catch (err) {
        setError('Network error. Failed to generate cards.');
      } finally {
        setGenerating(false);
      }
    }
  };

  // Local card builder mock fallback
  const runLocalCardBuilder = (title) => {
    const t = (title || '').toLowerCase();
    
    if (t.includes('react') || t.includes('hook')) {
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

    if (t.includes('mongoose') || t.includes('database') || t.includes('mongo')) {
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
  };

  // Review (Again/Hard/Good/Easy) - SuperMemo SM-2 Spaced Repetition Logic
  const handleReviewCard = async (cardId, rating) => {
    // rating: 1 = Again, 2 = Hard, 3 = Good, 4 = Easy

    if (isOfflineMode || cardId.startsWith('mock-')) {
      // Local client-side SM-2 processing
      const updatedDeck = deck.map((c) => {
        if (c._id === cardId) {
          let q = 4; // default Good
          if (rating === 1) q = 0; // Again
          else if (rating === 2) q = 3; // Hard
          else if (rating === 3) q = 4; // Good
          else if (rating === 4) q = 5; // Easy

          let { easeFactor, interval, repetitions } = c;

          if (q < 3) {
            repetitions = 0;
            interval = 1;
          } else {
            if (repetitions === 0) {
              interval = 1;
            } else if (repetitions === 1) {
              interval = 6;
            } else {
              interval = Math.round(interval * easeFactor);
            }
            repetitions += 1;
          }

          easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
          if (easeFactor < 1.3) easeFactor = 1.3;

          const nextReviewDate = new Date(Date.now() + interval * 24 * 60 * 60 * 1000).toISOString();

          return {
            ...c,
            easeFactor,
            interval,
            repetitions,
            nextReviewDate,
          };
        }
        return c;
      });

      setDeck(updatedDeck);
      localStorage.setItem('studyhub-mock-flashcards', JSON.stringify(updatedDeck));
      advanceQueue();
    } else {
      // API call
      try {
        const res = await fetch(`${API_URL}/${cardId}/review`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ rating }),
        });
        const json = await res.json();
        if (json.success) {
          setDeck(deck.map((c) => (c._id === cardId ? json.data : c)));
          advanceQueue();
        }
      } catch (err) {
        console.error('Failed to submit review', err);
      }
    }
  };

  const advanceQueue = () => {
    setIsFlipped(false);
    // Add small delay to allow flip animation to revert smoothly
    setTimeout(() => {
      setCurrentIndex((prev) => prev + 1);
    }, 300);
  };

  // Delete card record
  const handleDeleteCard = async (id) => {
    if (!window.confirm('Delete this flashcard record?')) return;

    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = deck.filter((c) => c._id !== id);
      setDeck(updated);
      localStorage.setItem('studyhub-mock-flashcards', JSON.stringify(updated));
      if (currentIndex >= updated.length && currentIndex > 0) {
        setCurrentIndex(updated.length - 1);
      }
    } else {
      try {
        const res = await fetch(`${API_URL}/${id}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const json = await res.json();
        if (json.success) {
          setDeck(deck.filter((c) => c._id !== id));
          if (currentIndex >= deck.length - 1 && currentIndex > 0) {
            setCurrentIndex(deck.length - 2);
          }
        }
      } catch (err) {
        console.error('Failed to delete card', err);
      }
    }
  };

  // Filter "Due" cards
  const now = new Date();
  const dueCards = deck.filter((c) => new Date(c.nextReviewDate) <= now);
  const activeCard = dueCards[currentIndex];

  return (
    <div className="space-y-6 py-2">
      {/* 3D Animation styles injection */}
      <style>{`
        .perspective-1000 {
          perspective: 1000px;
        }
        .preserve-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
        .flashcard-inner {
          transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .flashcard-inner.flipped {
          transform: rotateY(180deg);
        }
      `}</style>

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <RotateCw className="h-7 w-7 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">AI Flashcards</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Develop flashcard decks automatically and review them with Anki spaced-repetition schedules.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      {/* Tabs switches */}
      <div className="flex items-center space-x-1.5 bg-slate-100/70 dark:bg-slate-900 border border-slate-250/20 dark:border-slate-800/50 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => {
            setActiveTab('review');
            setCurrentIndex(0);
            setIsFlipped(false);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'review'
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-105 shadow-sm'
              : 'text-slate-450 hover:text-slate-750'
          }`}
        >
          Spaced Repetition Review ({dueCards.length} Due)
        </button>
        <button
          onClick={() => setActiveTab('browser')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'browser'
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-105 shadow-sm'
              : 'text-slate-450 hover:text-slate-750'
          }`}
        >
          All Cards Deck ({deck.length})
        </button>
      </div>

      {/* Tab Panel 1: Review Mode */}
      {activeTab === 'review' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Creator panel sidebar Column 1 */}
          <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
            <h2 className="text-base font-extrabold flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-primary-500" />
              <span>Generate Flashcard Deck</span>
            </h2>

            <form onSubmit={handleGenerateCards} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-655 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="note-select" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Select Notebook Note <span className="text-red-500">*</span>
                </label>
                <select
                  id="note-select"
                  value={selectedNoteId}
                  onChange={(e) => setSelectedNoteId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs focus:outline-none text-slate-855 dark:text-slate-200 font-bold"
                  required
                >
                  <option value="">-- Choose Study Note --</option>
                  {notes.map((n) => (
                    <option key={n._id} value={n._id}>
                      {n.title} ({n.subject})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={generating || !selectedNoteId}
                className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer"
              >
                {generating ? (
                  <>
                    <div className="animate-spin rounded-full h-4.5 w-4.5 border-b-2 border-white"></div>
                    <span>Claude generating Q&A...</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-4.5 w-4.5" />
                    <span>Generate AI Cards</span>
                  </>
                )}
              </button>
            </form>

            <div className="p-4 bg-slate-50 dark:bg-slate-955 rounded-2xl flex items-start space-x-2.5">
              <Info className="h-4.5 w-4.5 text-primary-500 shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-500 leading-relaxed">
                **Spaced Repetition Heuristics**: Cards rated **Again/Hard** will repeat immediately. **Good/Easy** ratings calculate further review dates based on card memory retention parameters.
              </p>
            </div>
          </div>

          {/* 3D Flip Card Review Workspace Column 2 */}
          <div className="lg:col-span-2 space-y-6">
            {generating ? (
              <div className="h-[280px] bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl flex items-center justify-center animate-pulse">
                <div className="text-center space-y-3">
                  <RotateCw className="h-8 w-8 text-primary-500 mx-auto animate-spin" />
                  <p className="text-xs text-slate-550 font-bold">Structuring spaced-repetition Q&As...</p>
                </div>
              </div>
            ) : !activeCard ? (
              <div className="h-[280px] bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl flex flex-col items-center justify-center p-6 text-center space-y-4">
                <CheckCircle className="h-12 w-12 text-emerald-500" />
                <div>
                  <h3 className="font-extrabold text-slate-855 dark:text-slate-105 text-base">You are all caught up!</h3>
                  <p className="text-slate-500 dark:text-slate-450 text-xs mt-1">No flashcards due for review today. Generate cards from a note or check all decks.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Spaced-Repetition Review Card block */}
                <div className="perspective-1000 w-full h-[260px] cursor-pointer" onClick={() => setIsFlipped(!isFlipped)}>
                  <div className={`flashcard-inner preserve-3d w-full h-full relative rounded-3xl border border-slate-250/20 dark:border-slate-800/70 shadow-md ${isFlipped ? 'flipped' : ''}`}>
                    
                    {/* FRONT SIDE (Question) */}
                    <div className="flashcard-front backface-hidden absolute inset-0 bg-white dark:bg-slate-900 p-6 rounded-3xl flex flex-col justify-between">
                      <div className="flex justify-between items-center text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                        <span>Flashcard Question</span>
                        <span>Card {currentIndex + 1} of {dueCards.length}</span>
                      </div>

                      <div className="text-center px-4 my-auto">
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-850 dark:text-slate-100 leading-snug">
                          {activeCard.front}
                        </h3>
                      </div>

                      <div className="text-center text-[9px] font-bold text-slate-400">
                        Click card to flip and reveal answer
                      </div>
                    </div>

                    {/* BACK SIDE (Answer) */}
                    <div className="flashcard-back backface-hidden absolute inset-0 bg-slate-50 dark:bg-slate-950 p-6 rounded-3xl flex flex-col justify-between rotate-y-180">
                      <div className="flex justify-between items-center text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                        <span>Flashcard Answer</span>
                        <span>Card {currentIndex + 1} of {dueCards.length}</span>
                      </div>

                      <div className="text-center px-4 my-auto">
                        <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                          {activeCard.back}
                        </p>
                      </div>

                      <div className="text-center text-[9px] font-bold text-slate-400">
                        Rate review difficulty below to reschedule
                      </div>
                    </div>

                  </div>
                </div>

                {/* Rating buttons (Anki: Again, Hard, Good, Easy) */}
                {isFlipped && (
                  <div className="grid grid-cols-4 gap-3 bg-white dark:bg-slate-900 p-4 rounded-2.5xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm animate-in slide-in-from-bottom-2 duration-300">
                    <button
                      onClick={() => handleReviewCard(activeCard._id, 1)}
                      className="py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-650 dark:text-red-400 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-red-500/10"
                      title="Show again tomorrow (interval=1d)"
                    >
                      Again
                    </button>
                    <button
                      onClick={() => handleReviewCard(activeCard._id, 2)}
                      className="py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-amber-500/10"
                      title="Repeat soon (interval=1d)"
                    >
                      Hard
                    </button>
                    <button
                      onClick={() => handleReviewCard(activeCard._id, 3)}
                      className="py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-650 dark:text-indigo-400 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-indigo-500/10"
                      title="Good memory progress"
                    >
                      Good
                    </button>
                    <button
                      onClick={() => handleReviewCard(activeCard._id, 4)}
                      className="py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-450 font-bold rounded-xl text-xs transition-colors cursor-pointer border border-emerald-500/10"
                      title="Easy! Schedule far out"
                    >
                      Easy
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Panel 2: Deck Browser List */}
      {activeTab === 'browser' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-base font-bold flex items-center space-x-2">
            <BookOpen className="h-5 w-5 text-indigo-500" />
            <span>Master Flashcard Deck Catalog</span>
          </h2>

          {loading ? (
            <div className="text-center py-10">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500 mx-auto"></div>
            </div>
          ) : deck.length === 0 ? (
            <p className="text-xs text-slate-450 italic text-center py-8">No flashcards generated yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[480px] overflow-y-auto pr-1">
              {deck.map((card) => {
                const isDue = new Date(card.nextReviewDate) <= now;
                return (
                  <div
                    key={card._id}
                    className="p-4 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-250/20 dark:border-slate-800/60 rounded-2.5xl flex items-start justify-between group hover:border-slate-350 dark:hover:border-slate-700 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="space-y-0.5">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Front (Question)</span>
                        <h4 className="font-bold text-xs text-slate-855 dark:text-slate-105 leading-snug">{card.front}</h4>
                      </div>

                      <div className="space-y-0.5 pt-1 border-t border-slate-100 dark:border-slate-900">
                        <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Back (Answer)</span>
                        <p className="text-xs font-semibold text-slate-655 dark:text-slate-300 leading-relaxed">{card.back}</p>
                      </div>

                      <div className="flex items-center space-x-3 pt-1 text-[9px] font-extrabold text-slate-400">
                        <span>Repetitions: {card.repetitions}</span>
                        <span>Ease Factor: {card.easeFactor.toFixed(2)}</span>
                        {isDue ? (
                          <span className="text-red-500 bg-red-500/10 px-1.5 py-0.5 rounded">Due</span>
                        ) : (
                          <span className="text-slate-400 bg-slate-100 dark:bg-slate-850 px-1.5 py-0.5 rounded">
                            Review in {Math.max(1, Math.ceil((new Date(card.nextReviewDate) - now) / (1000 * 60 * 60 * 24)))} days
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteCard(card._id)}
                      className="p-1.5 text-slate-350 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-955/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all border-0 bg-transparent cursor-pointer shrink-0 ml-3"
                      title="Delete card"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AiFlashcards;
