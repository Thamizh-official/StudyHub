import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  Timer, Play, Pause, RotateCcw, Volume2, Save,
  AlertCircle, History, Flame, BookOpen, Clock, Settings
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/pomodoro';

const PomodoroTimer = () => {
  const { token } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Timer Configuration
  const [workMinutes, setWorkMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [subject, setSubject] = useState('General Studies');

  // Active Timer State
  const [mode, setMode] = useState('work'); // 'work' or 'break'
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [totalCycleSeconds, setTotalCycleSeconds] = useState(25 * 60);

  const timerRef = useRef(null);

  // Audio Synthesis for alarm chimes
  const playSynthesizedAlert = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      // Chime sequence: Two clean bell notes (A5 -> C#6)
      const playTone = (freq, time, duration) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time);
        
        gainNode.gain.setValueAtTime(0.3, time);
        gainNode.gain.exponentialRampToValueAtTime(0.001, time + duration);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(time);
        osc.stop(time + duration);
      };

      // Play note 1: A5 (880 Hz)
      playTone(880, ctx.currentTime, 0.8);
      // Play note 2: C#6 (1109 Hz) shortly after
      playTone(1109, ctx.currentTime + 0.2, 1.2);
    } catch (err) {
      console.warn('Web Audio API is blocked or unsupported.', err);
    }
  };

  // Fetch Session History
  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve Pomodoro history');
      const json = await res.json();
      setSessions(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-pomodoro');
      if (stored) {
        setSessions(JSON.parse(stored));
      } else {
        // Pre-populate some mock data
        const initialMock = [
          {
            _id: 'p-mock-1',
            duration: 25,
            subject: 'Web Development',
            completedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          },
          {
            _id: 'p-mock-2',
            duration: 25,
            subject: 'Database Systems',
            completedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          },
          {
            _id: 'p-mock-3',
            duration: 50, // Double session
            subject: 'Algorithms',
            completedAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
          },
        ];
        setSessions(initialMock);
        localStorage.setItem('studyhub-mock-pomodoro', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading local focus history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchHistory();
    }
  }, [token]);

  // Log completed focus block
  const handleLogFocusSession = async () => {
    const sessionDuration = workMinutes;
    const payload = {
      duration: sessionDuration,
      subject: subject.trim() || 'General Studies',
    };

    if (isOfflineMode) {
      const mockSession = {
        ...payload,
        _id: `mock-ps-${Date.now()}`,
        completedAt: new Date().toISOString(),
      };
      const updated = [mockSession, ...sessions];
      setSessions(updated);
      localStorage.setItem('studyhub-mock-pomodoro', JSON.stringify(updated));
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
          setSessions([json.data, ...sessions]);
        }
      } catch (err) {
        console.error('Failed to log focus session to backend', err);
      }
    }
  };

  // Timer Core Countdown Tick Loop
  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsActive(false);
            playSynthesizedAlert();
            
            // Cycle finished
            if (mode === 'work') {
              handleLogFocusSession();
              // Auto switch to break
              setMode('break');
              setSecondsRemaining(breakMinutes * 60);
              setTotalCycleSeconds(breakMinutes * 60);
              toast.success('Focus block complete! Take a break.');
            } else {
              setMode('work');
              setSecondsRemaining(workMinutes * 60);
              setTotalCycleSeconds(workMinutes * 60);
              toast.success('Break complete! Time to focus.');
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isActive, mode, workMinutes, breakMinutes]);

  // Update browser document tab title dynamically (e.g. "[25:00] Focus!")
  useEffect(() => {
    const mins = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    const label = mode === 'work' ? 'Focus!' : 'Break';
    document.title = isActive ? `[${formatted}] ${label}` : 'StudyHub - Smart Learning Platform';
    
    return () => {
      document.title = 'StudyHub - Smart Learning Platform';
    };
  }, [secondsRemaining, isActive, mode]);

  // Button handlers
  const handleStartPause = () => {
    setIsActive(!isActive);
  };

  const handleReset = () => {
    setIsActive(false);
    setMode('work');
    setSecondsRemaining(workMinutes * 60);
    setTotalCycleSeconds(workMinutes * 60);
  };

  // Sync settings modifications
  const handleApplySettings = (e) => {
    e.preventDefault();
    handleReset();
  };

  // Circular progress dimensions computations
  const radius = 110;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = secondsRemaining / totalCycleSeconds;
  const strokeDashoffset = circumference - progressRatio * circumference;

  // Chart computations: sum minutes of study for last 7 days
  const getLast7DaysData = () => {
    const dailyStudyMinutes = {};
    const daysArr = [];
    
    // Initialize last 7 days (including today)
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toDateString(); // e.g. "Mon Jul 24 2026"
      dailyStudyMinutes[dateKey] = 0;
      daysArr.push({
        dateKey,
        label: d.toLocaleDateString([], { weekday: 'short' }), // "Mon", "Tue"
        formattedDate: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
      });
    }

    // Sum focus sessions
    sessions.forEach((s) => {
      const sessionDate = new Date(s.completedAt).toDateString();
      if (dailyStudyMinutes[sessionDate] !== undefined) {
        dailyStudyMinutes[sessionDate] += s.duration;
      }
    });

    // Find max value to scale chart bars proportionally
    const durations = Object.values(dailyStudyMinutes);
    const maxDuration = Math.max(...durations, 60); // min scale is 60 minutes

    return daysArr.map((d) => ({
      ...d,
      minutes: dailyStudyMinutes[d.dateKey],
      heightPercentage: Math.min(100, Math.round((dailyStudyMinutes[d.dateKey] / maxDuration) * 100)),
    }));
  };

  const chartData = getLast7DaysData();
  const totalFocusMinutesWeek = chartData.reduce((acc, curr) => acc + curr.minutes, 0);

  const formatTimerDigits = () => {
    const mins = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-8 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Timer className="h-7 w-7 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Pomodoro Focus Timer</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Boost your cognitive focus and log study sessions dynamically.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Column 1: Pomodoro Active Timer Display & Settings */}
        <div className="lg:col-span-2 space-y-6">
          <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex flex-col items-center justify-center space-y-8 min-h-[450px] relative overflow-hidden">
            {/* Ambient Background Glow matching modes */}
            <div className={`absolute inset-0 transition-opacity duration-700 pointer-events-none opacity-[0.03] dark:opacity-[0.05] ${
              mode === 'work' ? 'bg-primary-500' : 'bg-emerald-500'
            }`} />

            {/* Mode Banner Indicator */}
            <span className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-widest border transition-all duration-300 ${
              mode === 'work'
                ? 'bg-primary-50 border-primary-200/50 text-primary-600 dark:bg-primary-950/20 dark:border-primary-800/30 dark:text-primary-400'
                : 'bg-emerald-50 border-emerald-200/50 text-emerald-600 dark:bg-emerald-950/20 dark:border-emerald-800/30 dark:text-emerald-400'
            }`}>
              {mode === 'work' ? '⚡ Focus Period' : '☕ Relax Break'}
            </span>

            {/* Circular Timer Visual Wrapper */}
            <div className="relative w-64 h-64 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                {/* Background Ring */}
                <circle
                  cx="128"
                  cy="128"
                  r={radius}
                  className="stroke-slate-100 dark:stroke-slate-800"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
                {/* Active Progress Ring */}
                <circle
                  cx="128"
                  cy="128"
                  r={radius}
                  className={`transition-all duration-1000 ease-linear ${
                    mode === 'work' ? 'stroke-primary-500' : 'stroke-emerald-500'
                  }`}
                  strokeWidth={strokeWidth}
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>

              {/* Digital Time display inside circle */}
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-4xl font-extrabold tracking-tighter tabular-nums text-slate-850 dark:text-slate-50">
                  {formatTimerDigits()}
                </span>
                <span className="text-[10px] text-slate-400 dark:text-slate-550 uppercase tracking-widest mt-1.5 font-bold">
                  {subject}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center space-x-4">
              <button
                onClick={handleReset}
                className="p-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 dark:text-slate-350 rounded-2xl transition-colors cursor-pointer border border-transparent shadow-sm"
                title="Reset Timer"
              >
                <RotateCcw className="h-5 w-5" />
              </button>

              <button
                onClick={handleStartPause}
                className={`px-8 py-3.5 rounded-2xl text-white font-extrabold text-sm flex items-center space-x-2 cursor-pointer shadow-md transition-all duration-300 hover:scale-105 ${
                  isActive
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-primary-600 hover:bg-primary-750'
                }`}
              >
                {isActive ? (
                  <>
                    <Pause className="h-4.5 w-4.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4.5 w-4.5 fill-current" />
                    <span>Start Focus</span>
                  </>
                )}
              </button>

              <button
                onClick={playSynthesizedAlert}
                className="p-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 dark:text-slate-355 rounded-2xl transition-colors cursor-pointer border border-transparent shadow-sm"
                title="Test Chime Volume"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Configuration Form Panel */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
            <h2 className="text-base font-bold flex items-center space-x-2">
              <Settings className="h-5 w-5 text-primary-500 animate-spin-slow" />
              <span>Timer Parameters Settings</span>
            </h2>

            <form onSubmit={handleApplySettings} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Work Block (min)</label>
                <input
                  type="number"
                  value={workMinutes}
                  onChange={(e) => {
                    const val = Math.max(1, parseInt(e.target.value) || 1);
                    setWorkMinutes(val);
                    if (mode === 'work') {
                      setSecondsRemaining(val * 60);
                      setTotalCycleSeconds(val * 60);
                    }
                  }}
                  min="1"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 rounded-xl focus:outline-none text-xs text-slate-850 dark:text-slate-100 font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Break Block (min)</label>
                <input
                  type="number"
                  value={breakMinutes}
                  onChange={(e) => {
                    const val = Math.max(1, parseInt(e.target.value) || 1);
                    setBreakMinutes(val);
                    if (mode === 'break') {
                      setSecondsRemaining(val * 60);
                      setTotalCycleSeconds(val * 60);
                    }
                  }}
                  min="1"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 rounded-xl focus:outline-none text-xs text-slate-855 dark:text-slate-100 font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Study Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Algorithms"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 rounded-xl focus:outline-none text-xs text-slate-855 dark:text-slate-100 font-bold"
                />
              </div>
            </form>
          </div>
        </div>

        {/* Column 2: Bar Chart Summary & History Logs */}
        <div className="lg:col-span-1 space-y-6">
          {/* Daily study bar chart */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-5">
            <div>
              <h2 className="text-base font-bold flex items-center space-x-2">
                <History className="h-5 w-5 text-indigo-500" />
                <span>Weekly Focus Analytics</span>
              </h2>
              <p className="text-[10px] text-slate-400 mt-1">
                Total focus time this week: <span className="font-bold text-primary-650 dark:text-primary-400">{totalFocusMinutesWeek} mins</span>
              </p>
            </div>

            {/* Custom CSS Bar Chart */}
            <div className="flex items-end justify-between h-40 pt-4 px-2 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/10 dark:border-slate-850 rounded-2xl relative">
              {chartData.map((d, index) => (
                <div key={index} className="flex flex-col items-center flex-grow group relative">
                  {/* Tooltip on hover showing minutes */}
                  <div className="absolute bottom-full mb-2 bg-slate-950 text-slate-50 text-[9px] px-2 py-1 rounded font-bold opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 shadow-md whitespace-nowrap z-50">
                    {d.minutes} min ({d.formattedDate})
                  </div>

                  {/* Colored Bar */}
                  <div className="w-5 bg-slate-200 dark:bg-slate-800 rounded-t-md h-28 flex items-end">
                    <div
                      className="bg-gradient-to-t from-primary-650 to-indigo-550 w-full rounded-t-md transition-all duration-500"
                      style={{ height: `${d.heightPercentage}%` }}
                    />
                  </div>

                  {/* Day Label */}
                  <span className="text-[9px] text-slate-400 dark:text-slate-550 mt-2 font-bold uppercase tracking-wider">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Focus History list logs */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
            <h2 className="text-base font-bold flex items-center space-x-2">
              <History className="h-5 w-5 text-indigo-500" />
              <span>Completed Blocks</span>
            </h2>

            {loading ? (
              <div className="text-center py-6">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-500 mx-auto"></div>
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">No logged focus sessions yet.</p>
            ) : (
              <div className="space-y-3.5 max-h-[170px] overflow-y-auto pr-1">
                {sessions.map((session) => (
                  <div key={session._id} className="flex justify-between items-center text-xs border-b border-slate-100 dark:border-slate-800/60 pb-3 last:border-b-0 last:pb-0">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-855 dark:text-slate-200">{session.subject}</h4>
                      <p className="text-[9px] text-slate-400 flex items-center space-x-1 font-semibold">
                        <Clock className="h-2.5 w-2.5" />
                        <span>Completed {new Date(session.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </p>
                    </div>
                    <span className="px-2 py-0.5 bg-primary-50 dark:bg-primary-950/40 text-primary-650 dark:text-primary-400 rounded-md font-bold text-[10px]">
                      {session.duration}m
                    </span>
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

export default PomodoroTimer;
