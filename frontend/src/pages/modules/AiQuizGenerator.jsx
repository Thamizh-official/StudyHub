import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  Brain, Plus, Trash2, Award, Zap, HelpCircle, Check, X,
  AlertCircle, History, BookOpen, Sparkles, CheckCircle2
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/quizzes';
const NOTES_URL = 'http://localhost:5000/api/notes';

const AiQuizGenerator = () => {
  const { token } = useAuth();

  const [notes, setNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState('');
  const [scores, setScores] = useState([]);

  // Active Quiz State
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [selectedOptions, setSelectedOptions] = useState({}); // { questionIdx: optionIdx }
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [scoreEarned, setScoreEarned] = useState(0);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Active View Tab: 'generator' or 'history'
  const [activeTab, setActiveTab] = useState('generator');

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

  // Fetch Quiz Score History logs
  const fetchScoreHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/scores`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve quiz logs');
      const json = await res.json();
      setScores(json.data || []);
      setIsOfflineMode(false);
      setError(null);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-quiz-scores');
      if (stored) {
        setScores(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'qscore-mock-1',
            quizTitle: 'React Hooks Reference Guide Quiz',
            subject: 'Frontend Development',
            score: 3,
            totalQuestions: 3,
            completedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
          },
          {
            _id: 'qscore-mock-2',
            quizTitle: 'Mongoose Validation Rules Quiz',
            subject: 'Database Management',
            score: 2,
            totalQuestions: 3,
            completedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          },
        ];
        setScores(initialMock);
        localStorage.setItem('studyhub-mock-quiz-scores', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached quiz scoreboards.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotes();
      fetchScoreHistory();
    }
  }, [token]);

  // Trigger Quiz Generation
  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    if (!selectedNoteId) {
      toast.error('Please select a note context to generate the quiz.');
      return;
    }

    setGenerating(true);
    setError(null);
    setIsSubmitted(false);
    setSelectedOptions({});
    setActiveQuiz(null);

    if (isOfflineMode) {
      // Replicate generation logic locally (offline fallback)
      setTimeout(() => {
        const note = notes.find((n) => n._id === selectedNoteId);
        const mockQuestions = runLocalQuizBuilder(note?.title);
        
        const mockQuiz = {
          _id: `mock-q-${Date.now()}`,
          title: `${note?.title || 'Study'} Quiz`,
          subject: note?.subject || 'General Studies',
          questions: mockQuestions,
        };

        setActiveQuiz(mockQuiz);
        setGenerating(false);
      }, 1500);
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
          setActiveQuiz(json.data);
        } else {
          setError(json.error || 'Failed to generate quiz');
        }
      } catch (err) {
        setError('Network error. Failed to generate.');
      } finally {
        setGenerating(false);
      }
    }
  };

  // Local Quiz builder mock fallback
  const runLocalQuizBuilder = (title) => {
    const t = (title || '').toLowerCase();
    
    if (t.includes('react') || t.includes('hook')) {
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

    if (t.includes('mongoose') || t.includes('database') || t.includes('mongo')) {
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

    // Default
    return [
      {
        questionText: `Which active recall study method is most effective for reviewing the topic "${title || 'General'}"?`,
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
  };

  // Option selection handler
  const handleSelectOption = (questionIdx, optionIdx) => {
    if (isSubmitted) return;
    setSelectedOptions({
      ...selectedOptions,
      [questionIdx]: optionIdx,
    });
  };

  // Submit and self-grade quiz
  const handleSubmitQuiz = async () => {
    // Verify all questions are answered
    const totalQ = activeQuiz.questions.length;
    const answeredCount = Object.keys(selectedOptions).length;

    if (answeredCount < totalQ) {
      toast.error('Please answer all questions before submitting.');
      return;
    }

    // Self grading
    let correctCount = 0;
    activeQuiz.questions.forEach((q, idx) => {
      if (selectedOptions[idx] === q.correctAnswer) {
        correctCount += 1;
      }
    });

    setScoreEarned(correctCount);
    setIsSubmitted(true);

    const scorecard = {
      quizTitle: activeQuiz.title,
      subject: activeQuiz.subject,
      score: correctCount,
      totalQuestions: totalQ,
    };

    if (isOfflineMode) {
      // Offline saving
      const mockScore = {
        ...scorecard,
        _id: `mock-score-${Date.now()}`,
        completedAt: new Date().toISOString(),
      };
      const updated = [mockScore, ...scores];
      setScores(updated);
      localStorage.setItem('studyhub-mock-quiz-scores', JSON.stringify(updated));
    } else {
      // Submit score to backend
      try {
        const res = await fetch(`${API_URL}/score`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(scorecard),
        });
        const json = await res.json();
        if (json.success) {
          setScores([json.data, ...scores]);
        }
      } catch (err) {
        console.error('Failed to log quiz score', err);
      }
    }
  };

  return (
    <div className="space-y-6 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Brain className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">AI Quiz Generator</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Generate automated multiple-choice tests from study notes.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      {/* Tabs list switches */}
      <div className="flex items-center space-x-1.5 bg-slate-100/70 dark:bg-slate-900 border border-slate-250/20 dark:border-slate-800/50 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('generator')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'generator'
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-105 shadow-sm'
              : 'text-slate-450 hover:text-slate-750'
          }`}
        >
          Quiz Generator
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'history'
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-105 shadow-sm'
              : 'text-slate-450 hover:text-slate-750'
          }`}
        >
          Scoreboard History ({scores.length})
        </button>
      </div>

      {/* Tab Panel 1: Quiz Generator Panel */}
      {activeTab === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Form Side-Panel Column 1 */}
          <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
            <h2 className="text-base font-extrabold flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-primary-500" />
              <span>Generate Quiz Context</span>
            </h2>

            <form onSubmit={handleGenerateQuiz} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-655 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="note-select" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Select Context Note <span className="text-red-500">*</span>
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
                    <span>Claude building questions...</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-4.5 w-4.5" />
                    <span>Generate AI Quiz</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Quiz Active Sheet Column 2 */}
          <div className="lg:col-span-2 space-y-6">
            {generating ? (
              <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4 animate-pulse">
                <Brain className="h-10 w-10 text-primary-555 dark:text-primary-400 mx-auto animate-bounce" />
                <div>
                  <p className="font-bold text-slate-700 dark:text-slate-300">Reading note and generating MCQs...</p>
                  <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Calculating option parameters and correct keys...</p>
                </div>
              </div>
            ) : !activeQuiz ? (
              <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
                <HelpCircle className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto" />
                <div>
                  <p className="font-bold text-slate-700 dark:text-slate-350">No active quiz worksheet</p>
                  <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Select a study note on the left panel to generate test sheets.</p>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-6">
                {/* Quiz header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 dark:border-slate-800/60 pb-4 gap-3">
                  <div>
                    <h3 className="font-extrabold text-slate-855 dark:text-slate-100 text-base">{activeQuiz.title}</h3>
                    <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400 rounded-full font-bold text-[9px] uppercase mt-1 inline-block">
                      {activeQuiz.subject}
                    </span>
                  </div>

                  {isSubmitted && (
                    <div className="flex items-center space-x-2 text-sm font-extrabold text-emerald-600 dark:text-emerald-450 bg-emerald-50 dark:bg-emerald-950/25 px-3 py-1.5 rounded-xl border border-emerald-500/10">
                      <CheckCircle2 className="h-4.5 w-4.5" />
                      <span>Graded: {scoreEarned} / {activeQuiz.questions.length} Correct</span>
                    </div>
                  )}
                </div>

                {/* Questions list */}
                <div className="space-y-6 max-h-[450px] overflow-y-auto pr-1">
                  {activeQuiz.questions.map((q, idx) => (
                    <div key={idx} className="space-y-3">
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-start space-x-2">
                        <span className="bg-slate-100 dark:bg-slate-850 px-2 py-0.5 rounded text-[10px] font-extrabold">{idx + 1}</span>
                        <span>{q.questionText}</span>
                      </h4>

                      {/* Options cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-6">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = selectedOptions[idx] === oIdx;
                          const isCorrectOpt = q.correctAnswer === oIdx;
                          
                          let cardStyle = 'border-slate-200/50 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-950/20 hover:border-slate-350 dark:hover:border-slate-700';
                          let icon = null;

                          if (isSelected) {
                            cardStyle = 'border-primary-500 bg-primary-50/5';
                          }

                          if (isSubmitted) {
                            if (isCorrectOpt) {
                              cardStyle = 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 font-bold';
                              icon = <Check className="h-4 w-4 text-emerald-500 shrink-0" />;
                            } else if (isSelected) {
                              cardStyle = 'border-red-500 bg-red-500/5 text-red-550 dark:text-red-400 font-bold';
                              icon = <X className="h-4 w-4 text-red-500 shrink-0" />;
                            } else {
                              cardStyle = 'border-slate-200 dark:border-slate-800 opacity-50';
                            }
                          }

                          return (
                            <div
                              key={oIdx}
                              onClick={() => handleSelectOption(idx, oIdx)}
                              className={`p-3 border rounded-xl flex items-center justify-between text-xs cursor-pointer select-none transition-all duration-200 ${cardStyle}`}
                            >
                              <span>{opt}</span>
                              {icon}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Submission triggers */}
                {!isSubmitted ? (
                  <button
                    onClick={handleSubmitQuiz}
                    className="w-full py-3 bg-gradient-to-r from-emerald-550 to-teal-550 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>Submit and Self Grade Quiz</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setIsSubmitted(false);
                      setSelectedOptions({});
                      setActiveQuiz(null);
                    }}
                    className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold rounded-2xl transition-all flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <span>Discard and Load New Generator</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Panel 2: Scoreboard History list */}
      {activeTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-base font-bold flex items-center space-x-2">
            <History className="h-5 w-5 text-indigo-500" />
            <span>Academic Performance Scoreboard</span>
          </h2>

          {loading ? (
            <div className="text-center py-10">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500 mx-auto"></div>
            </div>
          ) : scores.length === 0 ? (
            <p className="text-xs text-slate-400 italic text-center py-8">No quiz score logs completed yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-[450px] overflow-y-auto pr-1">
              {scores.map((log) => {
                const percent = Math.round((log.score / log.totalQuestions) * 100);
                return (
                  <div key={log._id} className="py-3.5 flex justify-between items-center text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-800 dark:text-slate-100">{log.quizTitle}</span>
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-850 text-slate-455 text-[8px] font-bold uppercase rounded-md">
                          {log.subject}
                        </span>
                      </div>
                      <p className="text-[9px] text-slate-400 font-bold">
                        Completed {new Date(log.completedAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className={`text-sm font-extrabold block ${
                        percent >= 75 ? 'text-emerald-500' : percent >= 50 ? 'text-amber-500' : 'text-red-500'
                      }`}>
                        {log.score} / {log.totalQuestions} ({percent}%)
                      </span>
                    </div>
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

export default AiQuizGenerator;
