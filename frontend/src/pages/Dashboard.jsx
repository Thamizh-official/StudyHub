import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  BookOpen, Calendar, Clock, Plus, Trash2, Award, Zap, AlertCircle,
  Flame, Bell, Hourglass, CheckCircle2, ArrowUpRight, ArrowRight, ListTodo
} from 'lucide-react';
import { Link } from 'react-router-dom';

const API_URL = 'http://localhost:5000/api/study-sessions';
const ASSIGNMENTS_API_URL = 'http://localhost:5000/api/assignments';
const TIMETABLE_API_URL = 'http://localhost:5000/api/timetable';

const ATTENDANCE_API_URL = 'http://localhost:5000/api/attendance';
const MARKS_API_URL = 'http://localhost:5000/api/marks';
const PROGRESS_API_URL = 'http://localhost:5000/api/subject-progress';
const STREAK_API_URL = 'http://localhost:5000/api/streak';

const Dashboard = () => {
  const { user, token } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [timetable, setTimetable] = useState(null);
  
  // Real dashboard metrics states
  const [attendance, setAttendance] = useState([]);
  const [marks, setMarks] = useState([]);
  const [progress, setProgress] = useState([]);
  const [streak, setStreak] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Fetch study sessions
  const fetchSessions = async () => {
    try {
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch from API');
      const json = await res.json();
      setSessions(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Falling back to local storage sessions.', err);
      const stored = localStorage.getItem('studyhub-mock-sessions');
      if (stored) {
        setSessions(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-1',
            title: 'Learning React Hooks',
            subject: 'Frontend Development',
            duration: 45,
            notes: 'Covered useState, useEffect, and custom theme hook setup.',
            createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          },
          {
            _id: 'mock-2',
            title: 'Mongoose Schemas Setup',
            subject: 'Database Management',
            duration: 60,
            notes: 'Defined models and validation structures for MongoDB connection.',
            createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          },
        ];
        setSessions(initialMock);
        localStorage.setItem('studyhub-mock-sessions', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database API is offline. Loading cached dashboard.');
    }
  };

  // Fetch assignments
  const fetchAssignments = async () => {
    try {
      const res = await fetch(ASSIGNMENTS_API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch assignments');
      const json = await res.json();
      setAssignments(json.data || []);
    } catch (err) {
      console.warn('API is unreachable. Falling back to local storage assignments.', err);
      const stored = localStorage.getItem('studyhub-mock-assignments');
      if (stored) {
        setAssignments(JSON.parse(stored));
      } else {
        setAssignments([]);
      }
    }
  };

  // Fetch timetable
  const fetchTimetable = async () => {
    try {
      const res = await fetch(TIMETABLE_API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch timetable');
      const json = await res.json();
      if (json.data) {
        setTimetable(json.data);
      }
    } catch (err) {
      console.warn('API is unreachable. Falling back to local storage timetable.', err);
      const stored = localStorage.getItem('studyhub-mock-timetable');
      if (stored) {
        setTimetable(JSON.parse(stored));
      }
    }
  };

  // Fetch Attendance
  const fetchAttendance = async () => {
    try {
      const res = await fetch(ATTENDANCE_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setAttendance(json.data || []);
      }
    } catch (err) {
      const stored = localStorage.getItem('studyhub-mock-attendance');
      if (stored) setAttendance(JSON.parse(stored));
    }
  };

  // Fetch Marks
  const fetchMarks = async () => {
    try {
      const res = await fetch(MARKS_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setMarks(json.data || []);
      }
    } catch (err) {
      const stored = localStorage.getItem('studyhub-mock-marks');
      if (stored) setMarks(JSON.parse(stored));
    }
  };

  // Fetch Progress
  const fetchProgress = async () => {
    try {
      const res = await fetch(PROGRESS_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setProgress(json.data || []);
      }
    } catch (err) {
      const stored = localStorage.getItem('studyhub-mock-subject-progress');
      if (stored) setProgress(JSON.parse(stored));
    }
  };

  // Fetch Streak
  const fetchStreak = async () => {
    try {
      const res = await fetch(STREAK_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setStreak(json.data);
      }
    } catch (err) {
      const stored = localStorage.getItem('studyhub-mock-streak');
      if (stored) setStreak(JSON.parse(stored));
    }
  };

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      if (token) {
        await Promise.all([
          fetchSessions(),
          fetchAssignments(),
          fetchTimetable(),
          fetchAttendance(),
          fetchMarks(),
          fetchProgress(),
          fetchStreak()
        ]);
      }
      setLoading(false);
    };

    loadDashboardData();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title || !subject || !duration) {
      setFormError('Please fill out all required fields.');
      return;
    }

    const durationNum = parseInt(duration);
    if (isNaN(durationNum) || durationNum <= 0) {
      setFormError('Duration must be a positive number.');
      return;
    }

    const newSessionData = {
      title,
      subject,
      duration: durationNum,
      notes,
    };

    if (isOfflineMode) {
      const newSession = {
        ...newSessionData,
        _id: `mock-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      const updated = [newSession, ...sessions];
      setSessions(updated);
      localStorage.setItem('studyhub-mock-sessions', JSON.stringify(updated));
      resetForm();
    } else {
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(newSessionData),
        });
        const json = await res.json();
        if (json.success) {
          setSessions([json.data, ...sessions]);
          resetForm();
        } else {
          setFormError(Array.isArray(json.error) ? json.error.join(', ') : json.error || 'Failed to create session');
        }
      } catch (err) {
        setFormError('Could not connect to database to submit.');
      }
    }
  };

  const handleDelete = async (id) => {
    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = sessions.filter((s) => s._id !== id);
      setSessions(updated);
      localStorage.setItem('studyhub-mock-sessions', JSON.stringify(updated));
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
          setSessions(sessions.filter((s) => s._id !== id));
          toast.success('Session deleted successfully.');
        } else {
          toast.error('Failed to delete item.');
        }
      } catch (err) {
        toast.error('Failed to delete: Could not reach backend.');
      }
    }
  };

  const resetForm = () => {
    setTitle('');
    setSubject('');
    setDuration('');
    setNotes('');
  };

  // Metrics Arithmetic
  const totalDuration = sessions.reduce((acc, curr) => acc + curr.duration, 0);
  const totalHours = (totalDuration / 60).toFixed(1);

  const pendingAssignments = assignments.filter((a) => a.status === 'pending');

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayDayName = daysOfWeek[new Date().getDay()];
  const todaySlots = timetable?.schedule?.[todayDayName] || [];

  // Live GPA
  const calculateGPA = () => {
    if (marks.length === 0) return '0.00';
    let totalPoints = 0;
    let totalCredits = 0;
    marks.forEach((m) => {
      let pt = 0;
      if (m.marks >= 85) pt = 4.0;
      else if (m.marks >= 75) pt = 3.5;
      else if (m.marks >= 65) pt = 3.0;
      else if (m.marks >= 55) pt = 2.5;
      else if (m.marks >= 50) pt = 2.0;
      else if (m.marks >= 40) pt = 1.0;
      
      totalPoints += pt * m.credits;
      totalCredits += m.credits;
    });
    return totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : '0.00';
  };
  const liveGPA = calculateGPA();

  // Live Attendance
  const calculateAttendance = () => {
    if (attendance.length === 0) return '100%';
    const total = attendance.reduce((acc, curr) => acc + curr.totalClasses, 0);
    const attended = attendance.reduce((acc, curr) => acc + curr.attendedClasses, 0);
    return total > 0 ? `${Math.round((attended / total) * 100)}%` : '100%';
  };
  const liveAttendance = calculateAttendance();

  // Live Progress
  const calculateProgress = () => {
    if (progress.length === 0) return '0%';
    let totalTopics = 0;
    let completedTopics = 0;
    progress.forEach((s) => {
      totalTopics += s.topics.length;
      completedTopics += s.topics.filter(t => t.completed).length;
    });
    return totalTopics > 0 ? `${Math.round((completedTopics / totalTopics) * 100)}%` : '0%';
  };
  const liveProgress = calculateProgress();

  const formatDueDate = (dateString) => {
    const d = new Date(dateString);
    const now = new Date();
    const diffTime = d - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    if (diffDays < 0) return 'Overdue';
    return `Due in ${diffDays} days`;
  };

  return (
    <div className="space-y-8 py-2">
      {/* Welcome Banner */}
      <section className="bg-gradient-to-r from-primary-600 to-indigo-650 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-lg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,_var(--tw-gradient-stops))] from-white/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-extrabold">Welcome back, {user?.name}!</h1>
            <p className="text-primary-100 text-sm max-w-md">
              Ready to crush your learning targets today? Here is your study status at a glance.
            </p>
          </div>
          <Link
            to="/dashboard/pomodoro"
            className="px-5 py-3 bg-white text-primary-700 hover:bg-slate-55 font-bold rounded-2xl text-sm transition-all duration-300 hover:scale-105 shadow-md shrink-0 flex items-center space-x-1"
          >
            <span>Start Pomodoro Session</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Grid: 4 Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Study Streak */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-orange-100 dark:bg-orange-950/40 text-orange-650 dark:text-orange-400 rounded-2xl">
              <Flame className="h-6 w-6 animate-pulse" />
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">Streak</p>
              <h3 className="text-lg font-extrabold mt-0.5">{(streak?.currentStreak) || 0} Days</h3>
            </div>
          </div>
          <Link to="/dashboard/streak" className="p-2 text-slate-455 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* GPA */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-primary-100 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 rounded-2xl">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">Cumulative CGPA</p>
              <h3 className="text-lg font-extrabold mt-0.5">{liveGPA} / 4.0</h3>
            </div>
          </div>
          <Link to="/dashboard/gpa" className="p-2 text-slate-455 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Attendance */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">Attendance</p>
              <h3 className="text-lg font-extrabold mt-0.5">{liveAttendance}</h3>
            </div>
          </div>
          <Link to="/dashboard/attendance" className="p-2 text-slate-455 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Syllabus Completion Progress */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="p-3 bg-indigo-100 dark:bg-indigo-950/40 text-indigo-655 dark:text-indigo-400 rounded-2xl">
              <ListTodo className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider">Syllabus Completion</p>
              <h3 className="text-lg font-extrabold mt-0.5">{liveProgress}</h3>
            </div>
          </div>
          <Link to="/dashboard/progress" className="p-2 text-slate-455 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Main Core Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Double-Column Panel */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Today's Timetable */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-primary-500" />
                <span>Today's Study Timetable ({todayDayName})</span>
              </h2>
              <Link to="/dashboard/timetable" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">
                View Full Grid
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {loading ? (
                <div className="space-y-3 py-2 animate-pulse">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-10 bg-slate-100 dark:bg-slate-800/60 rounded-xl w-full"></div>
                  ))}
                </div>
              ) : todaySlots.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-dashed border-slate-200/40 dark:border-slate-800/40">
                  <p className="text-xs text-slate-450 italic">No study blocks allocated for today. Take a break! 🛋️</p>
                </div>
              ) : (
                todaySlots.map((slot) => (
                  <div key={slot._id} className="py-3.5 flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-4">
                      <span className="font-semibold text-primary-600 dark:text-primary-450 bg-primary-50 dark:bg-primary-955/20 px-2.5 py-1 rounded-lg text-xs w-28 text-center shrink-0">
                        {slot.time}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 truncate max-w-xs sm:max-w-sm">
                        {slot.subject}
                      </span>
                    </div>
                    <span className="text-slate-455 text-xs italic shrink-0">{slot.duration} min block</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Study Logger Component Panel */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm">
            <h2 className="text-lg font-bold mb-5 flex items-center space-x-2">
              <Plus className="h-5 w-5 text-primary-500" />
              <span>Quick Log Study Session</span>
            </h2>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {formError && (
                <div className="sm:col-span-2 p-3 bg-red-500/10 border border-red-500/30 text-red-650 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="title" className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Session Title</label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Build API Endpoints"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl transition-all text-xs focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="subject" className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Subject</label>
                <input
                  type="text"
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Web Development"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl transition-all text-xs focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="duration" className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Duration (min)</label>
                <input
                  type="number"
                  id="duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 45"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl transition-all text-xs focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="notes" className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Notes</label>
                <input
                  type="text"
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="What did you learn?"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl transition-all text-xs focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer flex items-center justify-center space-x-1"
                >
                  <Zap className="h-4 w-4" />
                  <span>Log Session</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Single-Column Panel */}
        <div className="lg:col-span-1 space-y-8">
          
          {/* Upcoming Assignments Card */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center space-x-2">
                <Bell className="h-5 w-5 text-indigo-505" />
                <span>Upcoming Assignments</span>
              </h2>
              <Link to="/dashboard/assignments" className="text-xs text-primary-600 dark:text-primary-400 hover:underline">
                View All ({pendingAssignments.length})
              </Link>
            </div>

            <div className="space-y-3">
              {loading ? (
                <div className="space-y-3 py-2 animate-pulse">
                  {[1, 2].map((n) => (
                    <div key={n} className="h-16 bg-slate-100 dark:bg-slate-800/60 rounded-2xl w-full"></div>
                  ))}
                </div>
              ) : pendingAssignments.length === 0 ? (
                <div className="text-center py-6 bg-slate-50 dark:bg-slate-955 rounded-xl border border-dashed border-slate-200/50 dark:border-slate-855">
                  <p className="text-[10px] text-slate-400">All assignments complete! 🎉</p>
                </div>
              ) : (
                pendingAssignments.slice(0, 3).map((task) => (
                  <div key={task._id} className="p-3 bg-slate-50 dark:bg-slate-955 border border-slate-200/30 dark:border-slate-855 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold text-indigo-655 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 rounded-md">
                        {task.subject}
                      </span>
                      <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                        task.priority === 'high'
                          ? 'bg-red-500/10 text-red-550 border border-red-550/10'
                          : task.priority === 'medium'
                          ? 'bg-amber-500/10 text-amber-500 border border-amber-550/10'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-505'
                      }`}>
                        {task.priority}
                      </span>
                    </div>
                    <h4 className="font-bold text-xs text-slate-800 dark:text-slate-105 leading-tight">
                      {task.title}
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      {formatDueDate(task.dueDate)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Stats Summary / Recent Logs list */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
            <h2 className="text-lg font-bold flex items-center space-x-2">
              <BookOpen className="h-5 w-5 text-indigo-555" />
              <span>Recent Activity Logs</span>
            </h2>

            {loading ? (
              <div className="space-y-3 py-2 animate-pulse">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-12 bg-slate-100 dark:bg-slate-800/60 rounded-xl w-full"></div>
                ))}
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No recent logs recorded.</p>
            ) : (
              <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
                {sessions.slice(0, 3).map((session) => (
                  <div key={session._id} className="flex justify-between items-start text-xs border-b border-slate-100 dark:border-slate-800/60 pb-3 last:border-b-0 last:pb-0">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-855 dark:text-slate-200">{session.title}</h4>
                      <p className="text-[10px] text-slate-455">{session.subject} &bull; {session.duration} min</p>
                    </div>
                    <button
                      onClick={() => handleDelete(session._id)}
                      className="p-1 text-slate-450 hover:text-red-500 rounded-lg transition-colors border-0 bg-transparent cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
