import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, BookOpen,
  Hourglass, ListTodo, Award, AlertCircle, X, Clock, HelpCircle
} from 'lucide-react';

const TIMETABLE_API = 'http://localhost:5000/api/timetable';
const ASSIGNMENTS_API = 'http://localhost:5000/api/assignments';
const EXAMS_API = 'http://localhost:5000/api/exams';
const GOALS_API = 'http://localhost:5000/api/goals';

const SmartCalendar = () => {
  const { token } = useAuth();

  const [timetable, setTimetable] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [exams, setExams] = useState([]);
  const [goals, setGoals] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Calendar parameters
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month'); // 'month' or 'week'

  // Modal active state
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Fetch unified events
  const loadCalendarData = async () => {
    try {
      setLoading(true);
      
      const [resTimetable, resAssignments, resExams, resGoals] = await Promise.all([
        fetch(TIMETABLE_API, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(ASSIGNMENTS_API, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(EXAMS_API, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(GOALS_API, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (resTimetable.ok) {
        const json = await resTimetable.json();
        setTimetable(json.data);
      }
      if (resAssignments.ok) {
        const json = await resAssignments.json();
        setAssignments(json.data || []);
      }
      if (resExams.ok) {
        const json = await resExams.json();
        setExams(json.data || []);
      }
      if (resGoals.ok) {
        const json = await resGoals.json();
        setGoals(json.data || []);
      }

      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallbacks
      const cacheTimetable = localStorage.getItem('studyhub-mock-timetable');
      if (cacheTimetable) setTimetable(JSON.parse(cacheTimetable));

      const cacheAssignments = localStorage.getItem('studyhub-mock-assignments');
      if (cacheAssignments) setAssignments(JSON.parse(cacheAssignments));

      const cacheExams = localStorage.getItem('studyhub-mock-exams');
      if (cacheExams) setExams(JSON.parse(cacheExams));

      const cacheGoals = localStorage.getItem('studyhub-mock-goals');
      if (cacheGoals) setGoals(JSON.parse(cacheGoals));

      setIsOfflineMode(true);
      setError('Database is offline. Loading cached calendar events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadCalendarData();
    }
  }, [token]);

  // Date Navigators
  const handlePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    } else {
      setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() - 7)));
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    } else {
      setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() + 7)));
    }
  };

  // Helper: check if two dates are same calendar day
  const isSameDay = (date1, date2) => {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  };

  // Consolidate all items to events mapped to target date
  const getEventsForDate = (date) => {
    const list = [];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDayName = dayNames[date.getDay()];

    // 1. Timetable Slots (recurring weekly scheduled slots)
    if (timetable?.schedule?.[currentDayName]) {
      timetable.schedule[currentDayName].forEach((slot) => {
        list.push({
          id: `t-${slot._id || slot.time}`,
          title: slot.subject,
          type: 'timetable',
          time: slot.time,
          description: `Regular Weekly class: ${slot.duration} mins`,
          color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400',
          original: slot,
        });
      });
    }

    // 2. Assignments
    assignments.forEach((item) => {
      const itemDate = new Date(item.dueDate);
      if (isSameDay(date, itemDate)) {
        list.push({
          id: `a-${item._id}`,
          title: item.title,
          type: 'assignment',
          time: 'Due Time',
          description: `Subject: ${item.subject}\nPriority: ${item.priority}\nStatus: ${item.status}`,
          color: 'bg-blue-500/10 border-blue-500/30 text-blue-755 dark:text-blue-400',
          original: item,
        });
      }
    });

    // 3. Exams
    exams.forEach((item) => {
      const itemDate = new Date(item.examDate);
      if (isSameDay(date, itemDate)) {
        list.push({
          id: `e-${item._id}`,
          title: `${item.name} Exam`,
          type: 'exam',
          time: 'All Day',
          description: `Subject: ${item.subject}\nSyllabus Checklist: ${item.syllabusTopics?.join(', ') || 'No topics listed'}`,
          color: 'bg-red-500/10 border-red-500/30 text-red-655 dark:text-red-400',
          original: item,
        });
      }
    });

    // 4. Goals
    goals.forEach((item) => {
      const itemDate = new Date(item.targetDate);
      if (isSameDay(date, itemDate)) {
        list.push({
          id: `g-${item._id}`,
          title: item.title,
          type: 'goal',
          time: 'Target Date',
          description: `Term: ${item.type}\nMilestones Checklist: ${item.milestones?.map(m => `${m.name} (${m.completed ? 'Done' : 'Pending'})`).join(', ') || 'No milestones'}`,
          color: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400',
          original: item,
        });
      }
    });

    return list;
  };

  // Generate Month Grid coordinates
  const getMonthDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // Weekday index (0-6) of 1st day
    const totalDays = new Date(year, month + 1, 0).getDate(); // Last day of month (e.g. 31)

    const prevMonthTotalDays = new Date(year, month, 0).getDate();

    const cells = [];

    // Add padding days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      cells.push({
        date: new Date(year, month - 1, prevMonthTotalDays - i),
        isCurrentMonth: false,
      });
    }

    // Add days of current month
    for (let i = 1; i <= totalDays; i++) {
      cells.push({
        date: new Date(year, month, i),
        isCurrentMonth: true,
      });
    }

    // Add padding days from next month to fill complete grid rows (multiple of 7)
    const remainingSlots = 42 - cells.length;
    for (let i = 1; i <= remainingSlots; i++) {
      cells.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
      });
    }

    return cells;
  };

  // Generate Week Grid coordinates
  const getWeekDays = () => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    // Offset back to Sunday
    startOfWeek.setDate(startOfWeek.getDate() - day);

    const cells = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      cells.push(date);
    }
    return cells;
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <CalendarIcon className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Smart Calendar</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Unified academic agenda combining class slots, assignment deadlines, exams, and goals.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      {/* Calendar controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200/55 dark:border-slate-800/50 p-4 rounded-2.5xl shadow-sm">
        {/* Navigation month/week switches */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handlePrev}
            className="p-2 border border-slate-205 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </button>

          <span className="font-extrabold text-sm text-slate-800 dark:text-slate-105 min-w-[130px] text-center">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </span>

          <button
            onClick={handleNext}
            className="p-2 border border-slate-205 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl cursor-pointer"
          >
            <ChevronRight className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* View tab switches */}
        <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
          <button
            onClick={() => setViewMode('month')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'month' ? 'bg-white dark:bg-slate-800 shadow-sm text-slate-800 dark:text-slate-105' : 'text-slate-450'
            }`}
          >
            Month
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'week' ? 'bg-white dark:bg-slate-800 shadow-sm text-slate-800 dark:text-slate-105' : 'text-slate-450'
            }`}
          >
            Week
          </button>
        </div>
      </div>

      {/* Unified calendar grids */}
      {loading ? (
        <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm animate-pulse">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
          <p className="mt-4 text-slate-550 text-sm">Consolidating schedule worksheets...</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm overflow-x-auto">
          
          {/* MONTH VIEW GRID */}
          {viewMode === 'month' && (
            <div className="min-w-[700px]">
              {/* Month headers (Sun-Sat) */}
              <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 pb-3 text-center">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <span key={d} className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    {d}
                  </span>
                ))}
              </div>

              {/* Day cells (Grid: 42 cells) */}
              <div className="grid grid-cols-7 gap-px bg-slate-100 dark:bg-slate-805 mt-2">
                {getMonthDays().map((cell, idx) => {
                  const events = getEventsForDate(cell.date);
                  const isToday = isSameDay(cell.date, new Date());
                  
                  return (
                    <div
                      key={idx}
                      className={`min-h-[100px] p-2 bg-white dark:bg-slate-900 relative flex flex-col justify-between ${
                        !cell.isCurrentMonth ? 'opacity-40' : ''
                      }`}
                    >
                      {/* Day Number */}
                      <span className={`text-[10px] font-extrabold w-6 h-6 flex items-center justify-center rounded-full self-start ${
                        isToday ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-500'
                      }`}>
                        {cell.date.getDate()}
                      </span>

                      {/* Day events stack */}
                      <div className="space-y-1 mt-2 flex-grow overflow-y-auto max-h-[80px]">
                        {events.map((e) => (
                          <div
                            key={e.id}
                            onClick={() => setSelectedEvent(e)}
                            className={`p-1.5 border rounded-lg text-[9px] font-bold leading-tight truncate cursor-pointer transition-all hover:scale-98 ${e.color}`}
                            title={`${e.title} (${e.time})`}
                          >
                            {e.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WEEK VIEW GRID */}
          {viewMode === 'week' && (
            <div className="min-w-[700px]">
              {/* Week headers */}
              <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800 pb-3 text-center">
                {getWeekDays().map((date, idx) => {
                  const isToday = isSameDay(date, new Date());
                  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                  return (
                    <div key={idx} className="flex flex-col items-center space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {dayNames[date.getDay()]}
                      </span>
                      <span className={`text-xs font-extrabold w-7 h-7 flex items-center justify-center rounded-full ${
                        isToday ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-800 dark:text-slate-200'
                      }`}>
                        {date.getDate()}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Week columns */}
              <div className="grid grid-cols-7 gap-px bg-slate-100 dark:bg-slate-805 mt-4">
                {getWeekDays().map((date, idx) => {
                  const events = getEventsForDate(date);
                  return (
                    <div key={idx} className="min-h-[250px] p-2 bg-white dark:bg-slate-900 space-y-2">
                      {events.map((e) => (
                        <div
                          key={e.id}
                          onClick={() => setSelectedEvent(e)}
                          className={`p-2.5 border rounded-xl text-[10px] font-bold leading-tight cursor-pointer space-y-1 transition-all hover:scale-98 ${e.color}`}
                        >
                          <div className="font-extrabold truncate">{e.title}</div>
                          <div className="text-[8px] flex items-center gap-1 opacity-80">
                            <Clock className="h-3 w-3" />
                            <span>{e.time}</span>
                          </div>
                        </div>
                      ))}
                      {events.length === 0 && (
                        <div className="h-full flex items-center justify-center opacity-30 select-none">
                          <span className="text-[9px] italic text-slate-400">No events</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      )}

      {/* EVENT DETAILS MODAL OVERLAY */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-2xl relative animate-in zoom-in-95 duration-200 space-y-4">
            
            {/* Modal header close */}
            <div className="flex justify-between items-start gap-4">
              <div>
                <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-850 text-slate-500 rounded-full font-bold text-[8px] uppercase tracking-wider">
                  {selectedEvent.type}
                </span>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-850 dark:text-slate-100 mt-1 leading-snug">
                  {selectedEvent.title}
                </h3>
              </div>

              <button
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors border-0 bg-transparent cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="space-y-3.5 pt-2 border-t border-slate-100 dark:border-slate-805">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-655 dark:text-slate-350">
                <Clock className="h-4.5 w-4.5 text-primary-500" />
                <span>Time/Target: {selectedEvent.time}</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-205/20">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Event Details</h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {selectedEvent.description}
                </p>
              </div>
            </div>

            {/* Modal actions */}
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 font-bold rounded-xl text-xs transition-colors cursor-pointer border-0"
              >
                Close details
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default SmartCalendar;
