import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  CalendarDays, Plus, Trash2, ShieldAlert, Sparkles, Save, HelpCircle,
  Clock, CheckCircle, GripVertical
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/timetable';

const StudyTimetable = () => {
  const { token } = useAuth();

  const [timetable, setTimetable] = useState(null);
  const [schedule, setSchedule] = useState({
    Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [], Saturday: [], Sunday: []
  });
  const [freeHoursPerWeek, setFreeHoursPerWeek] = useState(10);
  const [subjects, setSubjects] = useState([
    { name: 'Mathematics', priority: 'high', hoursNeeded: 4 },
    { name: 'Computer Science', priority: 'medium', hoursNeeded: 3 },
  ]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Input states for adding new subject
  const [newSubName, setNewSubName] = useState('');
  const [newSubPriority, setNewSubPriority] = useState('medium');
  const [newSubHours, setNewSubHours] = useState(2);

  // Fetch Timetable
  const fetchTimetable = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch timetable');
      const json = await res.json();
      
      if (json.data) {
        setTimetable(json.data);
        setSchedule(json.data.schedule || {});
        setFreeHoursPerWeek(json.data.freeHoursPerWeek || 10);
        setSubjects(json.data.subjects || []);
      }
      setIsOfflineMode(false);
      setError(null);
    } catch (err) {
      console.warn('API is unreachable. Checking local mock storage.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-timetable');
      if (stored) {
        const parsed = JSON.parse(stored);
        setSchedule(parsed.schedule);
        setFreeHoursPerWeek(parsed.freeHoursPerWeek);
        setSubjects(parsed.subjects);
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached timetable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchTimetable();
    }
  }, [token]);

  // Add a Subject to the Input List
  const handleAddSubjectInput = (e) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    
    // Prevent duplicates
    if (subjects.some(s => s.name.toLowerCase() === newSubName.trim().toLowerCase())) {
      toast.error('Subject already exists in list');
      return;
    }

    setSubjects([
      ...subjects,
      { name: newSubName.trim(), priority: newSubPriority, hoursNeeded: parseInt(newSubHours) }
    ]);
    setNewSubName('');
    setNewSubPriority('medium');
    setNewSubHours(2);
  };

  // Remove Subject from Input List
  const handleRemoveSubjectInput = (index) => {
    setSubjects(subjects.filter((_, idx) => idx !== index));
  };

  // Auto-Generate timetable (Client + Server dual architecture)
  const handleGenerate = async () => {
    setSuccessMsg('');
    if (subjects.length === 0) {
      toast.error('Please add at least one subject to generate the timetable.');
      return;
    }

    if (isOfflineMode) {
      // Replicate scheduling algorithm locally
      const generated = runLocalScheduler(subjects, freeHoursPerWeek);
      setSchedule(generated);
      
      // Save locally
      localStorage.setItem('studyhub-mock-timetable', JSON.stringify({
        subjects,
        freeHoursPerWeek,
        schedule: generated
      }));
      setSuccessMsg('Timetable auto-generated offline!');
    } else {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/generate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ subjects, freeHoursPerWeek }),
        });
        const json = await res.json();
        if (json.success) {
          setSchedule(json.data.schedule);
          setSuccessMsg('Weekly slots allocated! Remember to save your schedule.');
        } else {
          toast.error(json.error || 'Failed to generate timetable');
        }
      } catch (err) {
        toast.error('Connection error. Try generating in offline mode.');
      } finally {
        setLoading(false);
      }
    }
  };

  // Save/Persist Timetable Layout
  const handleSave = async (scheduleToSave = schedule) => {
    setSuccessMsg('');
    const payload = {
      subjects,
      freeHoursPerWeek,
      schedule: scheduleToSave,
    };

    if (isOfflineMode) {
      localStorage.setItem('studyhub-mock-timetable', JSON.stringify(payload));
      setSuccessMsg('Timetable changes saved locally.');
      // Update global timetable list card
      setTimeout(() => setSuccessMsg(''), 3000);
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
          setSuccessMsg('Timetable layout saved to cloud database!');
          setTimeout(() => setSuccessMsg(''), 3000);
        }
      } catch (err) {
        toast.error('Failed to save layout to database.');
      }
    }
  };

  // Local Timetable Generation Algorithm for offline fallback
  const runLocalScheduler = (subjList, hoursLimit) => {
    const getWeight = (p) => {
      if (p === 'high') return 3;
      if (p === 'medium') return 2;
      return 1;
    };

    const weighted = subjList.map(s => ({
      ...s,
      score: s.hoursNeeded * getWeight(s.priority)
    }));

    const totalScore = weighted.reduce((acc, curr) => acc + curr.score, 0);

    let allocations = weighted.map(s => {
      let hrs = Math.round((s.score / totalScore) * hoursLimit);
      if (hrs === 0) hrs = 1;
      return { name: s.name, hours: hrs };
    });

    let sum = allocations.reduce((acc, curr) => acc + curr.hours, 0);
    let diff = hoursLimit - sum;
    while (diff !== 0) {
      if (diff > 0) {
        allocations[0].hours += 1;
        diff -= 1;
      } else {
        const reducible = allocations.find(a => a.hours > 1);
        if (reducible) {
          reducible.hours -= 1;
          diff += 1;
        } else {
          break;
        }
      }
    }

    const flatSlots = [];
    allocations.forEach(a => {
      for (let i = 0; i < a.hours; i++) {
        flatSlots.push(a.name);
      }
    });

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const newSchedule = {
      Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [], Saturday: [], Sunday: []
    };

    const timeBlocks = ['09:00 - 10:00', '11:00 - 12:00', '14:00 - 15:00', '16:00 - 17:00', '19:00 - 20:00'];
    let dayIndex = 0;

    flatSlots.forEach((subj, idx) => {
      const day = days[dayIndex];
      const slotCount = newSchedule[day].length;
      const time = timeBlocks[slotCount % timeBlocks.length];

      newSchedule[day].push({
        _id: `mock-slot-${Date.now()}-${idx}`,
        time,
        subject: subj,
        duration: 60
      });

      dayIndex = (dayIndex + 1) % days.length;
    });

    return newSchedule;
  };

  // HTML5 Native Drag & Drop Handlers
  const handleDragStart = (e, data) => {
    e.dataTransfer.setData('text/plain', JSON.stringify(data));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e, toDay) => {
    e.preventDefault();
    const rawData = e.dataTransfer.getData('text/plain');
    if (!rawData) return;

    const { fromDay, slotId } = JSON.parse(rawData);
    if (fromDay === toDay) return;

    // Find dragging slot
    const slotToMove = schedule[fromDay].find(s => s._id === slotId);
    if (!slotToMove) return;

    // Remove from source and append to destination
    const updatedFromDay = schedule[fromDay].filter(s => s._id !== slotId);
    const updatedToDay = [...schedule[toDay], slotToMove];

    // Reformat time block slots
    const formatTimes = (slots) => {
      const timeBlocks = ['09:00 - 10:00', '11:00 - 12:00', '14:00 - 15:00', '16:00 - 17:00', '19:00 - 20:00'];
      return slots.map((s, idx) => ({
        ...s,
        time: timeBlocks[idx % timeBlocks.length],
      }));
    };

    const updatedSchedule = {
      ...schedule,
      [fromDay]: formatTimes(updatedFromDay),
      [toDay]: formatTimes(updatedToDay),
    };

    setSchedule(updatedSchedule);
    // Autosave layout change
    handleSave(updatedSchedule);
  };

  return (
    <div className="space-y-8 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <CalendarDays className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Study Timetable Generator</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Auto-allocate weekly blocks and drag slots to customize.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-355 rounded-2xl text-sm flex items-center space-x-2">
          <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-450" />
          <span className="font-bold">{successMsg}</span>
        </div>
      )}

      {/* Input panel & Subject setup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Allocation Parameters */}
        <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-6">
          <h2 className="text-lg font-bold">1. Define Weekly Targets</h2>

          {/* Available Hours */}
          <div className="space-y-2">
            <label htmlFor="hours-limit" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Total Weekly Study Hours Limit
            </label>
            <input
              type="number"
              id="hours-limit"
              value={freeHoursPerWeek}
              onChange={(e) => setFreeHoursPerWeek(Math.max(1, parseInt(e.target.value) || 1))}
              min="1"
              max="168"
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-primary-500 text-sm font-bold text-slate-850 dark:text-slate-100"
            />
          </div>

          {/* Add Subject form */}
          <form onSubmit={handleAddSubjectInput} className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800/50">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Add Subject target</h3>
            
            <div className="space-y-1.5">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subject Name (e.g. Physics)"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-primary-500 text-xs text-slate-850 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={newSubPriority}
                onChange={(e) => setNewSubPriority(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none text-slate-850 dark:text-slate-100"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
              <input
                type="number"
                value={newSubHours}
                onChange={(e) => setNewSubHours(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                placeholder="Hrs target"
                className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none text-slate-850 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center space-x-1 cursor-pointer transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Subject Parameters</span>
            </button>
          </form>

          {/* Subjects List */}
          <div className="space-y-3.5 pt-4 border-t border-slate-100 dark:border-slate-800/50">
            <h3 className="text-xs font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider">Subjects Weight List</h3>
            {subjects.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No subject targets added.</p>
            ) : (
              <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1">
                {subjects.map((sub, index) => (
                  <div key={index} className="flex items-center justify-between text-xs p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/20">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{sub.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Priority: {sub.priority} &bull; Target: {sub.hoursNeeded}h/wk</p>
                    </div>
                    <button
                      onClick={() => handleRemoveSubjectInput(index)}
                      className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors border-0 bg-transparent cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/50 space-y-3">
            <button
              onClick={handleGenerate}
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Auto-Generate Layout</span>
            </button>
            
            <button
              onClick={() => handleSave()}
              className="w-full py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-750 dark:text-slate-200 font-bold rounded-2xl transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Save Schedule Layout</span>
            </button>
          </div>
        </div>

        {/* 2. Interactive Timetable Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center space-x-2">
              <Clock className="h-5 w-5 text-indigo-500" />
              <span>2. Weekly Grid Layout</span>
            </h2>
            
            <div className="flex items-center space-x-1 text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200/10">
              <HelpCircle className="h-3.5 w-3.5 text-slate-450" />
              <span>Drag & drop cards between days to reschedule. Autosaves on drop.</span>
            </div>
          </div>

          {/* Grid columns Mon-Sun */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {Object.keys(schedule).map((day) => (
              <div
                key={day}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, day)}
                className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2.5xl p-3 flex flex-col min-h-[350px] shadow-sm hover:border-primary-500/20 dark:hover:border-primary-500/20 transition-colors"
              >
                <div className="text-center pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800/60">
                  <h3 className="font-extrabold text-xs text-slate-700 dark:text-slate-200 uppercase tracking-wider">{day.slice(0, 3)}</h3>
                  <span className="text-[10px] text-slate-400 font-semibold">{schedule[day].length} blocks</span>
                </div>

                <div className="flex-grow space-y-2.5 overflow-y-auto">
                  {schedule[day].length === 0 ? (
                    <div className="h-full flex items-center justify-center p-4 border border-dashed border-slate-200/40 dark:border-slate-800/40 rounded-xl">
                      <span className="text-[9px] text-slate-350 dark:text-slate-600 text-center italic">Free block</span>
                    </div>
                  ) : (
                    schedule[day].map((slot) => (
                      <div
                        key={slot._id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, { fromDay: day, slotId: slot._id })}
                        className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200/30 dark:border-slate-850 hover:border-primary-500/20 dark:hover:border-primary-500/20 rounded-xl space-y-1.5 cursor-grab active:cursor-grabbing hover:shadow-sm transition-all relative group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] font-bold text-slate-400 tracking-wide uppercase shrink-0">
                            {slot.time.split(' ')[0]}
                          </span>
                          <GripVertical className="h-3 w-3 text-slate-300 dark:text-slate-750 group-hover:text-slate-400" />
                        </div>
                        <h4 className="font-bold text-xs text-slate-800 dark:text-slate-150 leading-tight truncate">
                          {slot.subject}
                        </h4>
                        <p className="text-[9px] text-slate-400 font-semibold flex items-center space-x-0.5">
                          <Clock className="h-2.5 w-2.5" />
                          <span>{slot.duration}m</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudyTimetable;
