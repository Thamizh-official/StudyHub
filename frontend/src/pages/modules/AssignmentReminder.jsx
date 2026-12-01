import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  BellRing, Plus, Edit2, Trash2, Calendar, CheckSquare, Square,
  AlertCircle, Clock, CheckCircle2, ListFilter, Trash
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/assignments';

const AssignmentReminder = () => {
  const { token } = useAuth();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('medium');
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState(null);

  // Filter state
  const [filterStatus, setFilterStatus] = useState('pending'); // 'all', 'pending', 'completed'

  // Fetch Assignments
  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch assignments');
      const json = await res.json();
      setAssignments(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage mock assignments.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-assignments');
      if (stored) {
        setAssignments(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-a1',
            title: 'Term Project API Integration',
            subject: 'Web Development',
            dueDate: new Date(Date.now() + 3600000 * 24).toISOString().substring(0, 16),
            priority: 'high',
            status: 'pending',
          },
          {
            _id: 'mock-a2',
            title: 'Algorithms Problem Set 4',
            subject: 'Advanced Mathematics',
            dueDate: new Date(Date.now() + 3600000 * 24 * 3).toISOString().substring(0, 16),
            priority: 'medium',
            status: 'pending',
          },
          {
            _id: 'mock-a3',
            title: 'Cache Controller Analysis',
            subject: 'Computer Architecture',
            dueDate: new Date(Date.now() + 3600000 * 24 * 5).toISOString().substring(0, 16),
            priority: 'low',
            status: 'completed',
          },
        ];
        setAssignments(initialMock);
        localStorage.setItem('studyhub-mock-assignments', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached assignments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAssignments();
    }
  }, [token]);

  // Handle Submit (Create or Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title || !subject || !dueDate) {
      setFormError('Please fill out all required fields.');
      return;
    }

    const payload = {
      title,
      subject,
      dueDate: new Date(dueDate).toISOString(),
      priority,
    };

    if (isOfflineMode) {
      // Offline implementation
      let updated;
      if (editingId) {
        updated = assignments.map((a) =>
          a._id === editingId ? { ...a, ...payload } : a
        );
        setEditingId(null);
      } else {
        const newAssignment = {
          ...payload,
          _id: `mock-a-${Date.now()}`,
          status: 'pending',
        };
        updated = [...assignments, newAssignment];
      }
      // Sort by due date ascending
      updated.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      setAssignments(updated);
      localStorage.setItem('studyhub-mock-assignments', JSON.stringify(updated));
      resetForm();
    } else {
      // Online REST API call
      try {
        let res, json;
        if (editingId) {
          res = await fetch(`${API_URL}/${editingId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
          });
          json = await res.json();
          if (json.success) {
            setAssignments(
              assignments
                .map((a) => (a._id === editingId ? json.data : a))
                .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            );
            setEditingId(null);
            resetForm();
          } else {
            setFormError(json.error || 'Failed to update assignment');
          }
        } else {
          res = await fetch(API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
          });
          json = await res.json();
          if (json.success) {
            setAssignments(
              [...assignments, json.data].sort(
                (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
              )
            );
            resetForm();
          } else {
            setFormError(json.error || 'Failed to create assignment');
          }
        }
      } catch (err) {
        setFormError('Connection error. Action failed.');
      }
    }
  };

  // Toggle Status Complete/Pending
  const handleToggleComplete = async (assignment) => {
    const nextStatus = assignment.status === 'completed' ? 'pending' : 'completed';

    if (isOfflineMode) {
      const updated = assignments.map((a) =>
        a._id === assignment._id ? { ...a, status: nextStatus } : a
      );
      setAssignments(updated);
      localStorage.setItem('studyhub-mock-assignments', JSON.stringify(updated));
    } else {
      try {
        const res = await fetch(`${API_URL}/${assignment._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        });
        const json = await res.json();
        if (json.success) {
          setAssignments(
            assignments.map((a) => (a._id === assignment._id ? json.data : a))
          );
        }
      } catch (err) {
        console.error('Failed to update status', err);
      }
    }
  };

  // Delete Assignment
  const handleDelete = async (id) => {
    if (isOfflineMode || id.startsWith('mock-a')) {
      const updated = assignments.filter((a) => a._id !== id);
      setAssignments(updated);
      localStorage.setItem('studyhub-mock-assignments', JSON.stringify(updated));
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
          setAssignments(assignments.filter((a) => a._id !== id));
        }
      } catch (err) {
        console.error('Failed to delete assignment', err);
      }
    }
  };

  // Trigger Edit
  const startEdit = (assignment) => {
    setEditingId(assignment._id);
    setTitle(assignment.title);
    setSubject(assignment.subject);
    
    // Format date string to fit datetime-local input (YYYY-MM-DDTHH:MM)
    const d = new Date(assignment.dueDate);
    const tzoffset = d.getTimezoneOffset() * 60000; //offset in milliseconds
    const localISOTime = (new Date(d.getTime() - tzoffset)).toISOString().slice(0,16);
    setDueDate(localISOTime);
    
    setPriority(assignment.priority);
  };

  const cancelEdit = () => {
    setEditingId(null);
    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setSubject('');
    setDueDate('');
    setPriority('medium');
    setFormError('');
  };

  // Filter & Stats calculations
  const filteredAssignments = assignments.filter((a) => {
    if (filterStatus === 'all') return true;
    return a.status === filterStatus;
  });

  const pendingCount = assignments.filter((a) => a.status === 'pending').length;
  const completedCount = assignments.filter((a) => a.status === 'completed').length;
  const totalCount = assignments.length;
  const completionRatio = totalCount > 0 ? ((completedCount / totalCount) * 100).toFixed(0) : 0;

  const getPriorityStyles = (prio) => {
    switch (prio) {
      case 'high':
        return 'bg-red-500/10 text-red-500 border-red-500/25';
      case 'medium':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/25';
      case 'low':
        return 'bg-slate-500/10 text-slate-500 border-slate-500/25';
      default:
        return 'bg-slate-100 text-slate-500';
    }
  };

  return (
    <div className="space-y-8 py-2">
      {/* Module Title Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-600/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <BellRing className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Assignment Reminder</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Keep track of your project due dates and details.</p>
          </div>
        </div>

        {/* Offline Badge */}
        {isOfflineMode && (
          <div className="px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Sandbox Active
          </div>
        )}
      </div>

      {/* Progress Ratio Bar */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="font-bold text-base">Your Task Progression</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            You have completed <span className="font-bold text-primary-600 dark:text-primary-400">{completedCount}</span> out of <span className="font-bold">{totalCount}</span> total assignments.
          </p>
        </div>

        <div className="w-full sm:w-72 space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span>Completion Ratio</span>
            <span className="text-primary-600 dark:text-primary-400">{completionRatio}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-850 h-3.5 rounded-full overflow-hidden border border-slate-200/20">
            <div
              className="bg-gradient-to-r from-primary-500 to-indigo-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${completionRatio}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Core Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Form Column */}
        <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md">
          <h2 className="text-lg font-bold mb-5 flex items-center space-x-2">
            <Plus className="h-5 w-5 text-primary-500" />
            <span>{editingId ? 'Edit Assignment' : 'New Assignment'}</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="h-4 w-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="title" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Assignment Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Algorithms Problem Set 4"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="subject" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Subject/Course <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Advanced Mathematics"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dueDate" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Due Date & Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                id="dueDate"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="priority" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Priority Status
              </label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="flex-grow py-3 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center space-x-1"
              >
                <span>{editingId ? 'Update Task' : 'Add Reminder'}</span>
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-5 py-3 bg-slate-150 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 font-bold rounded-2xl transition-all duration-300"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* List Column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-lg font-bold flex items-center space-x-2">
              <CheckCircle2 className="h-5 w-5 text-indigo-500" />
              <span>Reminder Tasks</span>
            </h2>

            {/* Filters Toggles */}
            <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-1 rounded-2xl">
              <button
                onClick={() => setFilterStatus('pending')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterStatus === 'pending'
                    ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                    : 'text-slate-450 hover:text-slate-750'
                }`}
              >
                Pending ({pendingCount})
              </button>
              <button
                onClick={() => setFilterStatus('completed')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterStatus === 'completed'
                    ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                    : 'text-slate-450 hover:text-slate-750'
                }`}
              >
                Completed ({completedCount})
              </button>
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterStatus === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-sm'
                    : 'text-slate-450 hover:text-slate-750'
                }`}
              >
                All ({totalCount})
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
              <p className="mt-4 text-slate-500 text-sm">Loading task reminders...</p>
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
              <BellRing className="h-10 w-10 text-slate-300 dark:text-slate-750 mx-auto" />
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-350">No assignments found</p>
                <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">
                  {filterStatus === 'pending'
                    ? 'All clean! You have completed all logged assignments.'
                    : 'Try logging a new assignment reminder.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
              {filteredAssignments.map((assignment) => (
                <div
                  key={assignment._id}
                  className={`p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 hover:border-slate-300 dark:hover:border-slate-750 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 flex items-start justify-between gap-4 ${
                    assignment.status === 'completed' ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-start space-x-3.5">
                    {/* Completion Toggle */}
                    <button
                      onClick={() => handleToggleComplete(assignment)}
                      className="mt-1 text-primary-600 dark:text-primary-400 hover:scale-105 transition-transform cursor-pointer border-0 bg-transparent"
                      aria-label="Toggle Complete"
                    >
                      {assignment.status === 'completed' ? (
                        <CheckSquare className="h-5.5 w-5.5 text-emerald-500" />
                      ) : (
                        <Square className="h-5.5 w-5.5 text-slate-400 hover:text-primary-500" />
                      )}
                    </button>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-full">
                          {assignment.subject}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-extrabold uppercase border rounded-md ${getPriorityStyles(assignment.priority)}`}>
                          {assignment.priority}
                        </span>
                      </div>

                      <h3 className={`font-bold text-base text-slate-850 dark:text-slate-100 ${
                        assignment.status === 'completed' ? 'line-through text-slate-450 dark:text-slate-500' : ''
                      }`}>
                        {assignment.title}
                      </h3>

                      <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center space-x-1 font-semibold">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Due: {new Date(assignment.dueDate).toLocaleDateString()}</span>
                        </span>
                        <span className="flex items-center space-x-1 font-semibold">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{new Date(assignment.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => startEdit(assignment)}
                      className="p-2 text-slate-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-950/20 rounded-xl transition-all cursor-pointer border border-transparent"
                      aria-label="Edit Assignment"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(assignment._id)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer border border-transparent"
                      aria-label="Delete Assignment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AssignmentReminder;
