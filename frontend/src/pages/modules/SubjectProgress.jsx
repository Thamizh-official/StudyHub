import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpen, Plus, Trash2, CheckCircle, AlertCircle,
  ChevronDown, ChevronUp, CheckSquare, Square, ListTodo
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/subject-progress';

const SubjectProgress = () => {
  const { token } = useAuth();

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form States
  const [subjectName, setSubjectName] = useState('');
  const [topicsList, setTopicsList] = useState([]);
  const [newTopicText, setNewTopicText] = useState('');
  const [formError, setFormError] = useState('');

  // Expand status for checklist view
  const [expandedId, setExpandedId] = useState(null);

  // Fetch Subject Progress
  const fetchProgress = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve syllabus progress');
      const json = await res.json();
      setSubjects(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-subject-progress');
      if (stored) {
        setSubjects(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-sp1',
            subject: 'Software Engineering II',
            topics: [
              { name: 'Requirement Analysis & Specs', completed: true },
              { name: 'REST API Design Heuristics', completed: true },
              { name: 'Mongoose schema validators', completed: false },
              { name: 'CI/CD pipeline test runs', completed: false },
            ],
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'mock-sp2',
            subject: 'Advanced Algorithms',
            topics: [
              { name: 'Sorting & Search runtimes', completed: true },
              { name: 'Dynamic programming matrix scaling', completed: false },
              { name: 'Graph traversal optimization', completed: false },
            ],
            createdAt: new Date().toISOString(),
          },
        ];
        setSubjects(initialMock);
        localStorage.setItem('studyhub-mock-subject-progress', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached study syllabus trackers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProgress();
    }
  }, [token]);

  // Add Topic to form builder list
  const handleAddTopicInput = (e) => {
    e.preventDefault();
    if (!newTopicText.trim()) return;
    setTopicsList([...topicsList, { name: newTopicText.trim(), completed: false }]);
    setNewTopicText('');
  };

  // Remove Topic from form builder list
  const handleRemoveTopicInput = (index) => {
    setTopicsList(topicsList.filter((_, idx) => idx !== index));
  };

  // Submit Form
  const handleSubmitSubject = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!subjectName.trim()) {
      setFormError('Please enter a subject title');
      return;
    }

    if (topicsList.length === 0) {
      setFormError('Please enter at least one syllabus topic.');
      return;
    }

    const payload = {
      subject: subjectName.trim(),
      topics: topicsList,
    };

    if (isOfflineMode) {
      const newSubject = {
        ...payload,
        _id: `mock-sp-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newSubject, ...subjects];
      setSubjects(updated);
      localStorage.setItem('studyhub-mock-subject-progress', JSON.stringify(updated));
      resetForm();
    } else {
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.success) {
          setSubjects([json.data, ...subjects]);
          resetForm();
        } else {
          setFormError(json.error || 'Failed to create tracker');
        }
      } catch (err) {
        setFormError('Connection error. Failed to save subject.');
      }
    }
  };

  // Toggle Topic checklist inside Card
  const handleToggleTopic = async (sub, topicIdx) => {
    const updatedTopics = sub.topics.map((t, idx) =>
      idx === topicIdx ? { ...t, completed: !t.completed } : t
    );

    // Optimistic UI updates
    const updated = subjects.map((s) =>
      s._id === sub._id ? { ...s, topics: updatedTopics } : s
    );
    setSubjects(updated);

    if (isOfflineMode) {
      localStorage.setItem('studyhub-mock-subject-progress', JSON.stringify(updated));
    } else {
      try {
        const res = await fetch(`${API_URL}/${sub._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ topics: updatedTopics }),
        });
        const json = await res.json();
        if (!json.success) {
          fetchProgress(); // Revert on failure
        }
      } catch (err) {
        fetchProgress(); // Revert
      }
    }
  };

  // Delete Subject Tracker
  const handleDeleteTracker = async (id) => {
    if (!window.confirm('Delete this course syllabus tracker?')) return;

    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = subjects.filter((s) => s._id !== id);
      setSubjects(updated);
      localStorage.setItem('studyhub-mock-subject-progress', JSON.stringify(updated));
      if (expandedId === id) setExpandedId(null);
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
          setSubjects(subjects.filter((s) => s._id !== id));
          if (expandedId === id) setExpandedId(null);
        }
      } catch (err) {
        console.error('Failed to delete tracker', err);
      }
    }
  };

  const resetForm = () => {
    setSubjectName('');
    setTopicsList([]);
    setNewTopicText('');
    setFormError('');
  };

  // Percent calculation
  const getSyllabusStats = (topics) => {
    if (!topics || topics.length === 0) return { percent: 0, completed: 0, total: 0 };
    const completed = topics.filter((t) => t.completed).length;
    const total = topics.length;
    return {
      percent: Math.round((completed / total) * 100),
      completed,
      total,
    };
  };

  // Circular progress ring metrics
  const radius = 24;
  const stroke = 4;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="space-y-8 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <ListTodo className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Subject Progress Tracker</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Upload course syllabus guidelines and check off topics systematically.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Creator panel Column 1 */}
        <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
          <h2 className="text-lg font-bold flex items-center space-x-2">
            <Plus className="h-5 w-5 text-primary-500" />
            <span>Create Course Syllabus</span>
          </h2>

          <form onSubmit={handleSubmitSubject} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-655 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="h-4 w-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="subject" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Subject Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="subject"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g. Computer Networks"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-sm focus:outline-none text-slate-855 dark:text-slate-100 font-bold"
                required
              />
            </div>

            {/* Topics dynamic builder */}
            <div className="space-y-2 pt-2 border-t border-slate-150/40 dark:border-slate-800/40">
              <label className="text-xs font-bold text-slate-655 dark:text-slate-300 block">
                Syllabus Topics Checklist <span className="text-red-500">*</span>
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTopicText}
                  onChange={(e) => setNewTopicText(e.target.value)}
                  placeholder="e.g. OSI Reference Model"
                  className="flex-grow px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-primary-505 text-xs text-slate-855 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddTopicInput}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-transparent"
                >
                  Add
                </button>
              </div>

              {/* Render builder checklist */}
              <div className="space-y-1.5 pt-2 max-h-[150px] overflow-y-auto pr-1">
                {topicsList.map((t, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/20">
                    <span className="truncate pr-4">{t.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTopicInput(idx)}
                      className="text-slate-400 hover:text-red-500 bg-transparent border-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {topicsList.length === 0 && (
                  <p className="text-[10px] text-slate-400 italic">No topics added. Add syllabus parts above.</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <span>Create Syllabus Tracker</span>
            </button>
          </form>
        </div>

        {/* Syllabus Grid Columns 2 */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-base font-bold flex items-center space-x-2">
            <BookOpen className="h-5 w-5 text-indigo-500" />
            <span>Course syllabus grids</span>
          </h2>

          {loading ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm animate-pulse">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
              <p className="mt-4 text-slate-500 text-sm">Opening syllabus binders...</p>
            </div>
          ) : subjects.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
              <ListTodo className="h-10 w-10 text-slate-350 dark:text-slate-700 mx-auto" />
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-300">No syllabus profiles active</p>
                <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Use the left profile builder to list study courses.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {subjects.map((sub) => {
                const isExpanded = expandedId === sub._id;
                const { percent, completed, total } = getSyllabusStats(sub.topics);
                const strokeDashoffset = circumference - (percent / 100) * circumference;

                return (
                  <div
                    key={sub._id}
                    className="p-5 bg-white dark:bg-slate-900 border border-slate-200/55 dark:border-slate-800/55 hover:border-slate-300 dark:hover:border-slate-700 rounded-2.5xl shadow-sm transition-all duration-300 space-y-4"
                  >
                    {/* Header Card Summary Row */}
                    <div className="flex justify-between items-center gap-4">
                      
                      {/* Left title & statistics */}
                      <div className="flex items-center space-x-4">
                        {/* SVG Progress Ring */}
                        <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                          <svg className="w-full h-full transform -rotate-90">
                            <circle
                              cx="28"
                              cy="28"
                              r={radius}
                              className="stroke-slate-100 dark:stroke-slate-805"
                              strokeWidth={stroke}
                              fill="transparent"
                            />
                            <circle
                              cx="28"
                              cy="28"
                              r={radius}
                              className="stroke-primary-500 transition-all duration-500"
                              strokeWidth={stroke}
                              fill="transparent"
                              strokeDasharray={circumference}
                              strokeDashoffset={strokeDashoffset}
                              strokeLinecap="round"
                            />
                          </svg>
                          <span className="absolute text-[10px] font-extrabold text-slate-800 dark:text-slate-100">
                            {percent}%
                          </span>
                        </div>

                        <div>
                          <h4 className="font-extrabold text-sm sm:text-base text-slate-855 dark:text-slate-100 leading-snug">
                            {sub.subject}
                          </h4>
                          <p className="text-[10px] text-slate-450 dark:text-slate-500 font-bold mt-0.5">
                            {completed} of {total} topics revised
                          </p>
                        </div>
                      </div>

                      {/* Right actions toggler */}
                      <div className="flex items-center space-x-1.5 shrink-0">
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : sub._id)}
                          className="p-2 text-slate-400 hover:text-primary-500 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl transition-all cursor-pointer border-0 bg-transparent"
                          title="Open Checklist"
                        >
                          {isExpanded ? <ChevronUp className="h-4.5 w-4.5" /> : <ChevronDown className="h-4.5 w-4.5" />}
                        </button>

                        <button
                          onClick={() => handleDeleteTracker(sub._id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-55/10 rounded-xl transition-all cursor-pointer border-0 bg-transparent"
                          title="Delete Tracker"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded checklist content */}
                    {isExpanded && (
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-805 space-y-2.5 animate-in slide-in-from-top-2 duration-200">
                        <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Syllabus Breakdown</h5>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {sub.topics.map((topic, tIdx) => (
                            <div
                              key={tIdx}
                              onClick={() => handleToggleTopic(sub, tIdx)}
                              className="flex items-center space-x-3 p-2.5 bg-slate-50/50 dark:bg-slate-950/40 rounded-xl border border-slate-200/20 hover:border-slate-300 dark:hover:border-slate-800 cursor-pointer select-none text-xs transition-colors"
                            >
                              <span className="shrink-0 text-primary-600 dark:text-primary-400">
                                {topic.completed ? (
                                  <CheckSquare className="h-4.5 w-4.5 text-emerald-500" />
                                ) : (
                                  <Square className="h-4.5 w-4.5 text-slate-400 hover:text-primary-500" />
                                )}
                              </span>
                              <span className={`font-semibold ${
                                topic.completed ? 'line-through text-slate-400 dark:text-slate-500 font-medium' : 'text-slate-700 dark:text-slate-200'
                              }`}>
                                {topic.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubjectProgress;
