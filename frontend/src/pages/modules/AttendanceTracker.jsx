import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle, Plus, Trash2, Award, Zap, AlertTriangle,
  RotateCcw, ThumbsUp, ThumbsDown, BookOpen, BarChart2
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/attendance';

const AttendanceTracker = () => {
  const { token } = useAuth();

  const [subjectsList, setSubjectsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form States
  const [newSubjectName, setNewSubjectName] = useState('');
  const [initialAttended, setInitialAttended] = useState('0');
  const [initialTotal, setInitialTotal] = useState('0');
  const [formError, setFormError] = useState('');

  // Fetch Attendance records
  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve attendance logs');
      const json = await res.json();
      setSubjectsList(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-attendance');
      if (stored) {
        setSubjectsList(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-a1',
            subject: 'Software Engineering II',
            attendedClasses: 12,
            totalClasses: 15, // 80%
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'mock-a2',
            subject: 'Advanced Algorithms',
            attendedClasses: 8,
            totalClasses: 12, // 66.6% (Warning!)
            createdAt: new Date().toISOString(),
          },
        ];
        setSubjectsList(initialMock);
        localStorage.setItem('studyhub-mock-attendance', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached attendance catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAttendance();
    }
  }, [token]);

  // Handle Create Subject Tracker
  const handleSubmitSubject = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!newSubjectName.trim()) {
      setFormError('Please enter a subject name');
      return;
    }

    const attendedVal = parseInt(initialAttended) || 0;
    const totalVal = parseInt(initialTotal) || 0;

    if (attendedVal > totalVal) {
      setFormError('Attended classes cannot exceed total classes');
      return;
    }

    const payload = {
      subject: newSubjectName.trim(),
      attendedClasses: attendedVal,
      totalClasses: totalVal,
    };

    if (isOfflineMode) {
      // Offline fallback saving
      const newRecord = {
        ...payload,
        _id: `mock-a-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newRecord, ...subjectsList];
      setSubjectsList(updated);
      localStorage.setItem('studyhub-mock-attendance', JSON.stringify(updated));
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
          setSubjectsList([json.data, ...subjectsList]);
          resetForm();
        } else {
          setFormError(json.error || 'Failed to create tracker');
        }
      } catch (err) {
        setFormError('Connection error. Failed to save subject.');
      }
    }
  };

  // Handle Mark Attendance Action (Present / Absent)
  const handleMarkSubject = async (id, status) => {
    // Optimistic UI updates
    const updated = subjectsList.map((sub) => {
      if (sub._id === id) {
        let attended = sub.attendedClasses;
        let total = sub.totalClasses;
        
        if (status === 'present') {
          attended += 1;
          total += 1;
        } else if (status === 'absent') {
          total += 1;
        } else if (status === 'reset') {
          attended = 0;
          total = 0;
        }
        return { ...sub, attendedClasses: attended, totalClasses: total };
      }
      return sub;
    });

    setSubjectsList(updated);

    if (isOfflineMode) {
      localStorage.setItem('studyhub-mock-attendance', JSON.stringify(updated));
    } else {
      try {
        const res = await fetch(`${API_URL}/${id}/mark`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        });
        const json = await res.json();
        if (!json.success) {
          // Revert on error
          fetchAttendance();
        }
      } catch (err) {
        fetchAttendance(); // Revert
      }
    }
  };

  // Delete Subject Tracker
  const handleDeleteTracker = async (id) => {
    if (!window.confirm('Delete this attendance tracker?')) return;

    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = subjectsList.filter((s) => s._id !== id);
      setSubjectsList(updated);
      localStorage.setItem('studyhub-mock-attendance', JSON.stringify(updated));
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
          setSubjectsList(subjectsList.filter((s) => s._id !== id));
        }
      } catch (err) {
        console.error('Failed to delete tracker', err);
      }
    }
  };

  const resetForm = () => {
    setNewSubjectName('');
    setInitialAttended('0');
    setInitialTotal('0');
    setFormError('');
  };

  // Mathematics Percentage calculation helper
  const getPercentage = (attended, total) => {
    if (total === 0) return 100;
    return Math.round((attended / total) * 100);
  };

  // Compile overall statistics
  const totalAttendedAcross = subjectsList.reduce((acc, curr) => acc + curr.attendedClasses, 0);
  const totalClassesAcross = subjectsList.reduce((acc, curr) => acc + curr.totalClasses, 0);
  const overallPercentage = getPercentage(totalAttendedAcross, totalClassesAcross);

  // Check if any subject has warning status (< 75%)
  const warningSubjects = subjectsList.filter(
    (s) => s.totalClasses > 0 && getPercentage(s.attendedClasses, s.totalClasses) < 75
  );

  return (
    <div className="space-y-8 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <CheckCircle className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Attendance Tracker</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Monitor class attendances and keep scores above the 75% requirement.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      {/* Critical Warnings Indicator */}
      {warningSubjects.length > 0 && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-650 dark:text-red-400 rounded-2xl text-xs space-y-2">
          <div className="flex items-center space-x-2 font-bold">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 animate-bounce" />
            <span>Attendance Warning Status!</span>
          </div>
          <p className="leading-relaxed">
            Your attendance in the following subject(s) has dropped below the required 75% threshold: {' '}
            <span className="font-extrabold">{warningSubjects.map((s) => s.subject).join(', ')}</span>.
            Attend subsequent lectures to secure eligibility for examinations.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Subject Register panel column 1 */}
        <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
          <h2 className="text-lg font-bold flex items-center space-x-2">
            <Plus className="h-5 w-5 text-primary-500" />
            <span>Track New Course</span>
          </h2>

          <form onSubmit={handleSubmitSubject} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-650 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="subject" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Subject/Course Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="subject"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="e.g. Advanced Calculus"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-sm focus:outline-none text-slate-855 dark:text-slate-100 font-bold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="attended" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Attended Classes
                </label>
                <input
                  type="number"
                  id="attended"
                  value={initialAttended}
                  onChange={(e) => setInitialAttended(Math.max(0, parseInt(e.target.value) || 0).toString())}
                  min="0"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-xs focus:outline-none text-slate-855 dark:text-slate-100 font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="total" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Total Classes
                </label>
                <input
                  type="number"
                  id="total"
                  value={initialTotal}
                  onChange={(e) => setInitialTotal(Math.max(0, parseInt(e.target.value) || 0).toString())}
                  min="0"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-xs focus:outline-none text-slate-855 dark:text-slate-100 font-bold"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <span>Add Subject Tracker</span>
            </button>
          </form>
        </div>

        {/* Attendance subject cards grid Column 2 */}
        <div className="lg:col-span-2 space-y-6">
          {/* Summary gauge dashboard */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-5 rounded-3xl shadow-sm">
            <div className="sm:col-span-1 border-r border-slate-100 dark:border-slate-800/60 pr-4 flex flex-col justify-center text-center sm:text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Overall Attendance</span>
              <span className={`text-3xl font-extrabold mt-1 block ${
                overallPercentage < 75 ? 'text-red-500' : 'text-emerald-500'
              }`}>
                {overallPercentage}%
              </span>
            </div>

            <div className="sm:col-span-1 border-r border-slate-100 dark:border-slate-800/60 px-4 flex flex-col justify-center text-center sm:text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Total Lectures</span>
              <span className="text-xl font-extrabold text-slate-800 dark:text-slate-100 mt-1 block">
                {totalAttendedAcross} / {totalClassesAcross}
              </span>
            </div>

            <div className="sm:col-span-1 pl-4 flex items-center justify-center">
              <div className="flex items-center space-x-2 text-xs font-bold">
                {overallPercentage >= 75 ? (
                  <>
                    <ThumbsUp className="h-5 w-5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-450">Exam Eligible</span>
                  </>
                ) : (
                  <>
                    <ThumbsDown className="h-5 w-5 text-red-500 animate-bounce" />
                    <span className="text-red-550 dark:text-red-400">Attendance Deficit</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Subjects cards grid */}
          <div className="space-y-4">
            <h2 className="text-base font-bold flex items-center space-x-2">
              <BookOpen className="h-5 w-5 text-indigo-500" />
              <span>Subject Trackers</span>
            </h2>

            {loading ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm animate-pulse">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-4 text-slate-500 text-sm">Opening register lists...</p>
              </div>
            ) : subjectsList.length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
                <CheckCircle className="h-10 w-10 text-slate-350 dark:text-slate-700 mx-auto" />
                <div>
                  <p className="font-bold text-slate-700 dark:text-slate-300">No courses monitored</p>
                  <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Add course papers on the left panel to begin class tracking.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[420px] overflow-y-auto pr-1">
                {subjectsList.map((sub) => {
                  const percent = getPercentage(sub.attendedClasses, sub.totalClasses);
                  const isWarning = percent < 75;
                  
                  return (
                    <div
                      key={sub._id}
                      className="p-5 bg-white dark:bg-slate-900 border border-slate-200/55 dark:border-slate-800/55 hover:border-slate-300 dark:hover:border-slate-700 rounded-2.5xl shadow-sm flex flex-col justify-between space-y-4 transition-all duration-300 group"
                    >
                      <div className="space-y-3.5">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h4 className="font-extrabold text-sm text-slate-855 dark:text-slate-100 leading-snug line-clamp-1">
                              {sub.subject}
                            </h4>
                            <p className="text-[10px] text-slate-450 dark:text-slate-500 font-bold mt-0.5">
                              {sub.attendedClasses} attended of {sub.totalClasses} classes
                            </p>
                          </div>

                          <button
                            onClick={() => handleDeleteTracker(sub._id)}
                            className="p-1 text-slate-300 hover:text-red-500 hover:bg-red-55/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity border-0 bg-transparent cursor-pointer"
                            title="Delete Course Tracker"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Warnings progress meter */}
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[10px] font-bold">
                            <span className="text-slate-400 uppercase tracking-wider">Attendance Ratio</span>
                            <span className={isWarning ? 'text-red-500' : 'text-emerald-500'}>{percent}%</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-850 h-2.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isWarning
                                  ? 'bg-gradient-to-r from-red-550 to-rose-500'
                                  : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Present/Absent Actions triggers */}
                      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-3">
                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => handleMarkSubject(sub._id, 'present')}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-900/30 text-emerald-600 dark:text-emerald-450 font-bold rounded-lg text-[10px] transition-colors cursor-pointer border border-transparent"
                          >
                            Present
                          </button>
                          <button
                            onClick={() => handleMarkSubject(sub._id, 'absent')}
                            className="px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-900/30 text-red-550 dark:text-red-400 font-bold rounded-lg text-[10px] transition-colors cursor-pointer border border-transparent"
                          >
                            Absent
                          </button>
                        </div>

                        <button
                          onClick={() => handleMarkSubject(sub._id, 'reset')}
                          className="p-1.5 text-slate-400 hover:text-slate-650 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl transition-all cursor-pointer border-0 bg-transparent"
                          title="Reset counters to 0"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceTracker;
