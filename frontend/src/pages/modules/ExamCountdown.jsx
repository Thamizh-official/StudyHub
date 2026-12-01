import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Hourglass, Plus, Trash2, Calendar, BookOpen, AlertCircle,
  Clock, CheckCircle, ChevronRight, ListChecks, HelpCircle
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/exams';

// Live Ticker Component for precise countdown updates
const CountdownTicker = ({ targetDate }) => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: false });

  useEffect(() => {
    const calculateTime = () => {
      const difference = +new Date(targetDate) - +new Date();
      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }
      
      setTimeLeft({
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
        expired: false,
      });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (timeLeft.expired) {
    return (
      <span className="text-red-500 font-bold uppercase tracking-wide text-xs">
        Exam Finished / Active
      </span>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-1.5 text-center">
      <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-200/20">
        <p className="text-sm font-extrabold text-slate-850 dark:text-slate-100">{timeLeft.days}</p>
        <p className="text-[8px] text-slate-400 dark:text-slate-550 uppercase tracking-widest mt-0.5">Days</p>
      </div>
      <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-200/20">
        <p className="text-sm font-extrabold text-slate-850 dark:text-slate-100">{timeLeft.hours}</p>
        <p className="text-[8px] text-slate-400 dark:text-slate-550 uppercase tracking-widest mt-0.5">Hrs</p>
      </div>
      <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-200/20">
        <p className="text-sm font-extrabold text-slate-850 dark:text-slate-100">{timeLeft.minutes}</p>
        <p className="text-[8px] text-slate-400 dark:text-slate-550 uppercase tracking-widest mt-0.5">Mins</p>
      </div>
      <div className="bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-200/20">
        <p className="text-sm font-extrabold text-slate-850 dark:text-slate-100">{timeLeft.seconds}</p>
        <p className="text-[8px] text-slate-400 dark:text-slate-550 uppercase tracking-widest mt-0.5">Secs</p>
      </div>
    </div>
  );
};

const ExamCountdown = () => {
  const { token } = useAuth();

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form States
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [topicInput, setTopicInput] = useState('');
  const [syllabusTopics, setSyllabusTopics] = useState([]);
  const [formError, setFormError] = useState('');

  // Selected Exam for Revision Plan
  const [selectedExam, setSelectedExam] = useState(null);
  const [revisionPlan, setRevisionPlan] = useState([]);

  // Fetch Exams list
  const fetchExams = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve exams list');
      const json = await res.json();
      setExams(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-exams');
      if (stored) {
        setExams(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-e1',
            name: 'Final Examination Sem 2',
            subject: 'Computer Science',
            examDate: new Date(Date.now() + 3600000 * 24 * 5).toISOString(), // 5 days from now
            syllabusTopics: [
              'Big O Notation & Complexity',
              'Binary Trees & Traversals',
              'Graph Algorithms (BFS/DFS)',
              'Dynamic Programming Basics',
            ],
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'mock-e2',
            name: 'Midterm Evaluation Quiz',
            subject: 'Database Management Systems',
            examDate: new Date(Date.now() + 3600000 * 24 * 10).toISOString(), // 10 days from now
            syllabusTopics: [
              'Entity-Relationship Models',
              'Relational Algebra Queries',
              'Normal Forms (1NF, 2NF, 3NF)',
            ],
            createdAt: new Date().toISOString(),
          },
        ];
        setExams(initialMock);
        localStorage.setItem('studyhub-mock-exams', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached calendars.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchExams();
    }
  }, [token]);

  // Add Syllabus Topic to input builder list
  const handleAddTopicInput = (e) => {
    e.preventDefault();
    if (!topicInput.trim()) return;
    setSyllabusTopics([...syllabusTopics, topicInput.trim()]);
    setTopicInput('');
  };

  // Remove Syllabus Topic from input builder list
  const handleRemoveTopicInput = (index) => {
    setSyllabusTopics(syllabusTopics.filter((_, idx) => idx !== index));
  };

  // Handle Exam Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !subject.trim() || !examDate) {
      setFormError('Please fill out all required fields.');
      return;
    }

    if (syllabusTopics.length === 0) {
      setFormError('Please enter at least one syllabus topic.');
      return;
    }

    const payload = {
      name: name.trim(),
      subject: subject.trim(),
      examDate: new Date(examDate).toISOString(),
      syllabusTopics,
    };

    if (isOfflineMode) {
      const newExam = {
        ...payload,
        _id: `mock-e-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newExam, ...exams];
      setExams(updated);
      localStorage.setItem('studyhub-mock-exams', JSON.stringify(updated));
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
          setExams([...exams, json.data].sort((a, b) => new Date(a.examDate) - new Date(b.examDate)));
          resetForm();
        } else {
          setFormError(json.error || 'Failed to register exam');
        }
      } catch (err) {
        setFormError('Connection error. Failed to save exam.');
      }
    }
  };

  // Delete Exam
  const handleDeleteExam = async (id) => {
    if (!window.confirm('Delete this exam calendar?')) return;

    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = exams.filter((e) => e._id !== id);
      setExams(updated);
      localStorage.setItem('studyhub-mock-exams', JSON.stringify(updated));
      if (selectedExam && selectedExam._id === id) {
        setSelectedExam(null);
        setRevisionPlan([]);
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
          setExams(exams.filter((e) => e._id !== id));
          if (selectedExam && selectedExam._id === id) {
            setSelectedExam(null);
            setRevisionPlan([]);
          }
        }
      } catch (err) {
        console.error('Failed to delete exam', err);
      }
    }
  };

  const resetForm = () => {
    setName('');
    setSubject('');
    setExamDate('');
    setSyllabusTopics([]);
    setTopicInput('');
    setFormError('');
  };

  // Auto-Generate Revision Plan Distribution Algorithm
  const handleGenerateRevisionPlan = (exam) => {
    setSelectedExam(exam);

    const targetDateStr = exam.examDate;
    const difference = +new Date(targetDateStr) - +new Date();
    const remainingDays = Math.ceil(difference / (1000 * 60 * 60 * 24));

    if (remainingDays <= 0) {
      setRevisionPlan([{ day: 'Today', dateLabel: 'Exam Overdue / Active', topics: ['No revision plan required. Exam in progress.'] }]);
      return;
    }

    const topics = [...exam.syllabusTopics];
    const plan = [];

    // Distribute topics across remaining days
    const studyDays = remainingDays; 
    const topicsPerDay = Math.ceil(topics.length / studyDays);

    for (let day = 1; day <= studyDays; day++) {
      const dayDate = new Date();
      dayDate.setDate(dayDate.getDate() + (day - 1));

      // Extract slice of topics
      const dayTopics = topics.splice(0, topicsPerDay);
      if (dayTopics.length > 0) {
        plan.push({
          day: `Day ${day}`,
          dateLabel: dayDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
          topics: dayTopics,
        });
      }
    }

    setRevisionPlan(plan);
  };

  return (
    <div className="space-y-8 py-2">
      {/* Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Hourglass className="h-7 w-7 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Exam Countdown & Revision Planner</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Monitor timelines in real-time and auto-distribute revision topics.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Form Panel Column 1 */}
        <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
          <h2 className="text-lg font-bold flex items-center space-x-2">
            <Plus className="h-5 w-5 text-primary-500" />
            <span>Add Exam Details</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-650 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="h-4 w-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="name" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Exam Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sem 2 Calculus Paper"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-sm focus:outline-none text-slate-850 dark:text-slate-100 font-bold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="subject" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Mathematics"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-xs focus:outline-none text-slate-850 dark:text-slate-100 font-bold"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="examDate" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Exam Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  id="examDate"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-xs focus:outline-none text-slate-855 dark:text-slate-100"
                  required
                />
              </div>
            </div>

            {/* Syllabus Topic Tag box builder */}
            <div className="space-y-2 pt-2 border-t border-slate-150/40 dark:border-slate-800/40">
              <label className="text-xs font-bold text-slate-655 dark:text-slate-300 block">
                Syllabus Topics <span className="text-red-500">*</span>
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="e.g. Integral Calculus"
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

              {/* Render tag topics list */}
              <div className="flex flex-wrap gap-1.5 pt-2 max-h-[120px] overflow-y-auto">
                {syllabusTopics.map((t, idx) => (
                  <span
                    key={idx}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 text-[10px] font-semibold rounded-xl text-slate-600 dark:text-slate-350"
                  >
                    <span>{t}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTopicInput(idx)}
                      className="text-slate-400 hover:text-red-500 bg-transparent border-0 cursor-pointer font-bold leading-none p-0.5 ml-1 rounded-full"
                    >
                      &times;
                    </button>
                  </span>
                ))}
                {syllabusTopics.length === 0 && (
                  <p className="text-[10px] text-slate-400 italic">No topics added. Enter syllabus areas above.</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <span>Add Exam & Plan</span>
            </button>
          </form>
        </div>

        {/* Live Countdowns Grid Column 2 */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Ticking countdown grid */}
          <div className="space-y-4">
            <h2 className="text-base font-bold flex items-center space-x-2">
              <Clock className="h-5 w-5 text-indigo-500" />
              <span>Live Ticking Countdowns</span>
            </h2>

            {loading ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm animate-pulse">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-4 text-slate-550 text-sm">Opening countdown clocks...</p>
              </div>
            ) : exams.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
                <Calendar className="h-10 w-10 text-slate-350 dark:text-slate-700 mx-auto" />
                <div>
                  <p className="font-bold text-slate-755 dark:text-slate-350">No exam count-downs active</p>
                  <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Use the left builder to schedule semestral papers.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[350px] overflow-y-auto pr-1">
                {exams.map((exam) => (
                  <div
                    key={exam._id}
                    onClick={() => handleGenerateRevisionPlan(exam)}
                    className={`p-5 bg-white dark:bg-slate-900 border hover:border-slate-350 dark:hover:border-slate-700 rounded-2.5xl shadow-sm transition-all duration-300 space-y-4 cursor-pointer relative group ${
                      selectedExam && selectedExam._id === exam._id
                        ? 'border-primary-500 dark:border-primary-500 bg-primary-50/5'
                        : 'border-slate-200/55 dark:border-slate-800/55'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1">
                        <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400 rounded-full font-bold text-[9px] uppercase tracking-wide">
                          {exam.subject}
                        </span>
                        <h4 className="font-extrabold text-sm text-slate-855 dark:text-slate-100 tracking-tight leading-snug truncate max-w-[150px]">
                          {exam.name}
                        </h4>
                        <p className="text-[10px] text-slate-450 dark:text-slate-500">
                          {new Date(exam.examDate).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteExam(exam._id);
                        }}
                        className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity border-0 bg-transparent cursor-pointer"
                        title="Delete Exam Record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Embed Ticking child */}
                    <CountdownTicker targetDate={exam.examDate} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Revision planner schedule board */}
          {selectedExam && (
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-5 animate-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-extrabold text-slate-855 dark:text-slate-100 text-sm">
                    Revision Schedule: {selectedExam.name}
                  </h3>
                  <p className="text-[10px] text-slate-450 mt-0.5">Auto-distributed topics across remaining study timeline.</p>
                </div>

                <div className="flex items-center space-x-1 text-[9px] text-slate-400 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-200/10">
                  <ListChecks className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Interactive Guide</span>
                </div>
              </div>

              {/* Distributed Checklist Calendar list */}
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {revisionPlan.map((planItem, idx) => (
                  <div key={idx} className="flex gap-4 items-start border-l-2 border-primary-500/20 pl-4 relative">
                    {/* Ring dot marker */}
                    <div className="absolute left-[-5px] top-1.5 w-2 h-2 rounded-full bg-primary-550 border-2 border-white dark:border-slate-900" />
                    
                    <div className="w-20 shrink-0 mt-0.5">
                      <span className="font-extrabold text-xs text-slate-800 dark:text-slate-200 block">{planItem.day}</span>
                      <span className="text-[9px] text-slate-400 dark:text-slate-550 font-bold block">{planItem.dateLabel}</span>
                    </div>

                    <div className="flex-grow space-y-2">
                      {planItem.topics.map((topic, tIdx) => (
                        <div
                          key={tIdx}
                          className="flex items-center space-x-2.5 p-2 bg-slate-50/50 dark:bg-slate-950/40 rounded-xl border border-slate-200/20"
                        >
                          <input
                            type="checkbox"
                            className="rounded text-primary-600 focus:ring-primary-500 h-3.5 w-3.5 cursor-pointer"
                          />
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-205">{topic}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ExamCountdown;
