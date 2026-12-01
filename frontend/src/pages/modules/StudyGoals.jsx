import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Target, Plus, Trash2, Calendar, CheckSquare, Square,
  AlertCircle, CheckCircle2, ListFilter, ArrowRight, ChevronDown, ChevronUp
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/goals';

const StudyGoals = () => {
  const { token } = useAuth();

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form States
  const [title, setTitle] = useState('');
  const [type, setType] = useState('short-term');
  const [targetDate, setTargetDate] = useState('');
  const [milestonesInputList, setMilestonesInputList] = useState([]);
  const [newMilestoneText, setNewMilestoneText] = useState('');
  const [formError, setFormError] = useState('');

  // Expand state for goal checklists
  const [expandedGoalId, setExpandedGoalId] = useState(null);

  // Filter state
  const [filterType, setFilterType] = useState('all'); // 'all', 'short-term', 'long-term', 'completed'

  // Fetch Goals
  const fetchGoals = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve study goals');
      const json = await res.json();
      setGoals(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-goals');
      if (stored) {
        setGoals(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-g1',
            title: 'Master React Router v6 & Context API',
            type: 'short-term',
            targetDate: new Date(Date.now() + 3600000 * 24 * 5).toISOString(),
            progress: 33,
            milestones: [
              { text: 'Complete React Router tutorial', completed: true },
              { text: 'Set up AuthContext and route guards in StudyHub', completed: false },
              { text: 'Add query parameter route handling', completed: false },
            ],
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'mock-g2',
            title: 'Prepare and Ace Database Systems Final Exam',
            type: 'long-term',
            targetDate: new Date(Date.now() + 3600000 * 24 * 14).toISOString(),
            progress: 50,
            milestones: [
              { text: 'Review Relational Algebra lectures', completed: true },
              { text: 'Solve past papers from library', completed: true },
              { text: 'Revise Mongoose validator parameters', completed: false },
              { text: 'Complete Mock database test session', completed: false },
            ],
            createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
          },
        ];
        setGoals(initialMock);
        localStorage.setItem('studyhub-mock-goals', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached targets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchGoals();
    }
  }, [token]);

  // Add Milestone to Form builder list
  const handleAddMilestoneInput = (e) => {
    e.preventDefault();
    if (!newMilestoneText.trim()) return;
    setMilestonesInputList([...milestonesInputList, { text: newMilestoneText.trim(), completed: false }]);
    setNewMilestoneText('');
  };

  // Remove Milestone from Form builder list
  const handleRemoveMilestoneInput = (index) => {
    setMilestonesInputList(milestonesInputList.filter((_, idx) => idx !== index));
  };

  // Submit Goal Form (Create)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !targetDate) {
      setFormError('Please provide a goal title and target completion date.');
      return;
    }

    if (milestonesInputList.length === 0) {
      setFormError('Please add at least one milestone for this goal.');
      return;
    }

    const payload = {
      title: title.trim(),
      type,
      targetDate: new Date(targetDate).toISOString(),
      milestones: milestonesInputList,
    };

    if (isOfflineMode) {
      // Offline fallback saving
      const newGoal = {
        ...payload,
        _id: `mock-g-${Date.now()}`,
        progress: 0,
        createdAt: new Date().toISOString(),
      };
      const updated = [newGoal, ...goals];
      setGoals(updated);
      localStorage.setItem('studyhub-mock-goals', JSON.stringify(updated));
      resetForm();
    } else {
      // Online saving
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
          setGoals([json.data, ...goals]);
          resetForm();
        } else {
          setFormError(json.error || 'Failed to save goal');
        }
      } catch (err) {
        setFormError('Connection error. Failed to save goal.');
      }
    }
  };

  // Toggle Milestone completion inside Goal Card
  const handleToggleMilestone = async (goal, milestoneIdx) => {
    const updatedMilestones = goal.milestones.map((m, idx) =>
      idx === milestoneIdx ? { ...m, completed: !m.completed } : m
    );

    // Calculate progress ratio
    const completed = updatedMilestones.filter((m) => m.completed).length;
    const progress = Math.round((completed / updatedMilestones.length) * 100);

    if (isOfflineMode) {
      const updated = goals.map((g) =>
        g._id === goal._id ? { ...g, milestones: updatedMilestones, progress } : g
      );
      setGoals(updated);
      localStorage.setItem('studyhub-mock-goals', JSON.stringify(updated));
    } else {
      try {
        const res = await fetch(`${API_URL}/${goal._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ milestones: updatedMilestones }),
        });
        const json = await res.json();
        if (json.success) {
          setGoals(goals.map((g) => (g._id === goal._id ? json.data : g)));
        }
      } catch (err) {
        console.error('Failed to toggle milestone', err);
      }
    }
  };

  // Delete Goal
  const handleDeleteGoal = async (id) => {
    if (!window.confirm('Remove this study target?')) return;

    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = goals.filter((g) => g._id !== id);
      setGoals(updated);
      localStorage.setItem('studyhub-mock-goals', JSON.stringify(updated));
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
          setGoals(goals.filter((g) => g._id !== id));
        }
      } catch (err) {
        console.error('Failed to delete goal', err);
      }
    }
  };

  const resetForm = () => {
    setTitle('');
    setType('short-term');
    setTargetDate('');
    setMilestonesInputList([]);
    setNewMilestoneText('');
    setFormError('');
  };

  // Filter list of goals
  const filteredGoals = goals.filter((goal) => {
    if (filterType === 'all') return true;
    if (filterType === 'completed') return goal.progress === 100;
    return goal.type === filterType;
  });

  const getRemainingDays = (dateString) => {
    const target = new Date(dateString);
    const now = new Date();
    const diff = target - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return 'Overdue';
    if (days === 0) return 'Due today';
    if (days === 1) return '1 day remaining';
    return `${days} days remaining`;
  };

  return (
    <div className="space-y-8 py-2">
      {/* Title Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Target className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Study Goal Tracker</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Set timelines, build milestones, and track your daily/weekly study progression.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Form Column */}
        <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
          <h2 className="text-lg font-bold flex items-center space-x-2">
            <Plus className="h-5 w-5 text-primary-500" />
            <span>Create Study Goal</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-650 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="h-4 w-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="title" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Goal Description <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Master algorithms complexities"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-850 dark:text-slate-100"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="type" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Goal Term
                </label>
                <select
                  id="type"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-xs focus:outline-none text-slate-850 dark:text-slate-100"
                >
                  <option value="short-term">Short-term</option>
                  <option value="long-term">Long-term</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="targetDate" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Target Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  id="targetDate"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-xs focus:outline-none text-slate-850 dark:text-slate-100"
                  required
                />
              </div>
            </div>

            {/* Milestones Builder */}
            <div className="space-y-2 pt-2 border-t border-slate-150/40 dark:border-slate-800/40">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block">
                Milestones Checklist <span className="text-red-500">*</span>
              </label>

              {/* Milestones dynamic list builder input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMilestoneText}
                  onChange={(e) => setNewMilestoneText(e.target.value)}
                  placeholder="e.g. Read Lecture 1 notes"
                  className="flex-grow px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-primary-505 text-xs text-slate-850 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddMilestoneInput}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-transparent"
                >
                  Add
                </button>
              </div>

              {/* Render builder milestones */}
              <div className="space-y-1.5 pt-2 max-h-[150px] overflow-y-auto pr-1">
                {milestonesInputList.map((m, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/20">
                    <span className="truncate pr-4">{m.text}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMilestoneInput(idx)}
                      className="text-slate-400 hover:text-red-500 bg-transparent border-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {milestonesInputList.length === 0 && (
                  <p className="text-[10px] text-slate-400 italic">No milestones added yet. A goal must have at least one milestone.</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <span>Add Study Target</span>
            </button>
          </form>
        </div>

        {/* Goals List Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold flex items-center space-x-2">
              <CheckCircle2 className="h-5 w-5 text-indigo-500" />
              <span>Study Targets</span>
            </h2>

            {/* Filter Types tabs */}
            <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-1 rounded-2xl shrink-0">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterType === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                    : 'text-slate-450 hover:text-slate-750'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterType('short-term')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterType === 'short-term'
                    ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                    : 'text-slate-450 hover:text-slate-750'
                }`}
              >
                Short-Term
              </button>
              <button
                onClick={() => setFilterType('long-term')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterType === 'long-term'
                    ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                    : 'text-slate-450 hover:text-slate-750'
                }`}
              >
                Long-Term
              </button>
              <button
                onClick={() => setFilterType('completed')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterType === 'completed'
                    ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                    : 'text-slate-450 hover:text-slate-750'
                }`}
              >
                Completed
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
              <p className="mt-4 text-slate-500 text-sm">Opening targets charts...</p>
            </div>
          ) : filteredGoals.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
              <Target className="h-10 w-10 text-slate-300 dark:text-slate-750 mx-auto" />
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-350">No targets found</p>
                <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Define milestones in the left panel to register study targets.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
              {filteredGoals.map((goal) => {
                const isExpanded = expandedGoalId === goal._id;
                return (
                  <div
                    key={goal._id}
                    className="p-5 bg-white dark:bg-slate-900 border border-slate-200/55 dark:border-slate-800/55 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl shadow-sm transition-all duration-300 space-y-4"
                  >
                    {/* Header Card Row */}
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 text-[9px] font-bold uppercase rounded-full tracking-wider ${
                            goal.type === 'short-term'
                              ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-400'
                              : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400'
                          }`}>
                            {goal.type === 'short-term' ? 'Short Term' : 'Long Term'}
                          </span>
                          
                          <span className="flex items-center text-[10px] text-slate-500 dark:text-slate-400 space-x-1 font-bold">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{getRemainingDays(goal.targetDate)}</span>
                          </span>
                        </div>

                        <h3 className="font-extrabold text-sm sm:text-base text-slate-850 dark:text-slate-100">
                          {goal.title}
                        </h3>
                      </div>

                      <div className="flex items-center space-x-1.5 shrink-0">
                        <button
                          onClick={() => setExpandedGoalId(isExpanded ? null : goal._id)}
                          className="p-2 text-slate-400 hover:text-primary-500 hover:bg-slate-55 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl transition-all cursor-pointer border-0 bg-transparent"
                          title="View Milestones Checklist"
                        >
                          {isExpanded ? <ChevronUp className="h-4.5 w-4.5" /> : <ChevronDown className="h-4.5 w-4.5" />}
                        </button>
                        <button
                          onClick={() => handleDeleteGoal(goal._id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer border-0 bg-transparent"
                          title="Delete Target"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar Row */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">Goal Progress</span>
                        <span className="text-primary-600 dark:text-primary-400">{goal.progress}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-850 h-3 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-primary-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Expanded Milestones Checklist */}
                    {isExpanded && (
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60 space-y-2 animate-in slide-in-from-top-2 duration-200">
                        <h4 className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                          Milestones Checklist
                        </h4>
                        
                        <div className="space-y-2">
                          {goal.milestones.map((milestone, mIdx) => (
                            <div
                              key={mIdx}
                              onClick={() => handleToggleMilestone(goal, mIdx)}
                              className="flex items-center space-x-3 p-2.5 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200/20 hover:border-slate-300 dark:hover:border-slate-800 cursor-pointer select-none text-xs transition-colors"
                            >
                              <span className="shrink-0 text-primary-600 dark:text-primary-400">
                                {milestone.completed ? (
                                  <CheckSquare className="h-4.5 w-4.5 text-emerald-500" />
                                ) : (
                                  <Square className="h-4.5 w-4.5 text-slate-400 hover:text-primary-500" />
                                )}
                              </span>
                              <span className={`font-semibold ${
                                milestone.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-700 dark:text-slate-200'
                              }`}>
                                {milestone.text}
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

export default StudyGoals;
