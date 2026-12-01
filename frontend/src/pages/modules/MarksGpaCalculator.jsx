import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Award, Plus, Trash2, BookOpen, AlertCircle, TrendingUp,
  HelpCircle, ChevronRight, BarChart2, Sparkles, Star
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/marks';

const MarksGpaCalculator = () => {
  const { token } = useAuth();

  const [marksList, setMarksList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Form States
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState('1');
  const [credits, setCredits] = useState('3');
  const [marks, setMarks] = useState('');
  const [formError, setFormError] = useState('');

  // Fetch Marks list
  const fetchMarks = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve marks');
      const json = await res.json();
      setMarksList(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-marks');
      if (stored) {
        setMarksList(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-m1',
            subject: 'Calculus I',
            semester: 1,
            credits: 4,
            marks: 88, // 4.0 (A)
          },
          {
            _id: 'mock-m2',
            subject: 'Physics Labs',
            semester: 1,
            credits: 2,
            marks: 78, // 3.5 (B+)
          },
          {
            _id: 'mock-m3',
            subject: 'Advanced Algorithms',
            semester: 2,
            credits: 4,
            marks: 72, // 3.0 (B)
          },
          {
            _id: 'mock-m4',
            subject: 'Database Systems',
            semester: 2,
            credits: 3,
            marks: 92, // 4.0 (A)
          },
        ];
        setMarksList(initialMock);
        localStorage.setItem('studyhub-mock-marks', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached report cards.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMarks();
    }
  }, [token]);

  // Convert Percentage to Grade Point (4.0 Scale) & Letter Grade
  const getGradeDetails = (score) => {
    if (score >= 85) return { point: 4.0, letter: 'A', color: 'text-emerald-500' };
    if (score >= 75) return { point: 3.5, letter: 'B+', color: 'text-teal-500' };
    if (score >= 65) return { point: 3.0, letter: 'B', color: 'text-indigo-500' };
    if (score >= 55) return { point: 2.5, letter: 'C+', color: 'text-amber-500' };
    if (score >= 50) return { point: 2.0, letter: 'C', color: 'text-orange-500' };
    if (score >= 40) return { point: 1.0, letter: 'D', color: 'text-yellow-600' };
    return { point: 0.0, letter: 'F', color: 'text-red-500' };
  };

  // Submit Marks Form
  const handleSubmitMark = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!subject.trim() || !marks) {
      setFormError('Please enter a subject name and numerical marks.');
      return;
    }

    const marksNum = parseFloat(marks);
    if (isNaN(marksNum) || marksNum < 0 || marksNum > 100) {
      setFormError('Marks must be a valid percentage between 0 and 100.');
      return;
    }

    const payload = {
      subject: subject.trim(),
      semester: parseInt(semester),
      credits: parseInt(credits),
      marks: marksNum,
    };

    if (isOfflineMode) {
      const newEntry = {
        ...payload,
        _id: `mock-m-${Date.now()}`,
      };
      const updated = [...marksList, newEntry].sort((a, b) => a.semester - b.semester);
      setMarksList(updated);
      localStorage.setItem('studyhub-mock-marks', JSON.stringify(updated));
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
          setMarksList([...marksList, json.data].sort((a, b) => a.semester - b.semester));
          resetForm();
        } else {
          setFormError(json.error || 'Failed to submit marks entry');
        }
      } catch (err) {
        setFormError('Connection error. Failed to save academic entry.');
      }
    }
  };

  // Delete Entry
  const handleDeleteEntry = async (id) => {
    if (!window.confirm('Remove this academic course grade record?')) return;

    if (isOfflineMode || id.startsWith('mock-')) {
      const updated = marksList.filter((m) => m._id !== id);
      setMarksList(updated);
      localStorage.setItem('studyhub-mock-marks', JSON.stringify(updated));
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
          setMarksList(marksList.filter((m) => m._id !== id));
        }
      } catch (err) {
        console.error('Failed to delete grade entry', err);
      }
    }
  };

  const resetForm = () => {
    setSubject('');
    setSemester('1');
    setCredits('3');
    setMarks('');
    setFormError('');
  };

  // Mathematical GPA/CGPA calculations
  const calculateGPAStats = () => {
    const semStats = {}; // { semNumber: { totalPoints: X, totalCredits: Y } }
    
    marksList.forEach((entry) => {
      const sem = entry.semester;
      const cred = entry.credits;
      const { point } = getGradeDetails(entry.marks);

      if (!semStats[sem]) {
        semStats[sem] = { totalPoints: 0, totalCredits: 0 };
      }
      semStats[sem].totalPoints += point * cred;
      semStats[sem].totalCredits += cred;
    });

    // Compute GPA per semester
    const semestersGPA = [];
    let cumulativePoints = 0;
    let cumulativeCredits = 0;

    Object.keys(semStats).sort((a, b) => a - b).forEach((semStr) => {
      const sem = parseInt(semStr);
      const { totalPoints, totalCredits } = semStats[sem];
      const semGPA = totalCredits > 0 ? parseFloat((totalPoints / totalCredits).toFixed(2)) : 0;
      
      cumulativePoints += totalPoints;
      cumulativeCredits += totalCredits;

      semestersGPA.push({
        semester: sem,
        gpa: semGPA,
        credits: totalCredits,
      });
    });

    const cgpa = cumulativeCredits > 0 ? parseFloat((cumulativePoints / cumulativeCredits).toFixed(2)) : 0.0;

    return {
      semestersGPA,
      cgpa,
      totalCreditsCompleted: cumulativeCredits,
    };
  };

  const { semestersGPA, cgpa, totalCreditsCompleted } = calculateGPAStats();

  // Custom SVG line chart coordinates generator
  const getLineChartPath = () => {
    if (semestersGPA.length === 0) return '';
    
    // Chart grid dimensions: 400x120 SVG viewbox
    const paddingX = 40;
    const paddingY = 20;
    const width = 360;
    const height = 80;

    const points = semestersGPA.map((d, index) => {
      const x = paddingX + (index * (width / (Math.max(2, semestersGPA.length) - 1)));
      // GPA scale: 0.0 to 4.0 -> inverted relative to SVG top coordinate (paddingY + height)
      const y = paddingY + height - (d.gpa / 4.0) * height;
      return { x, y, val: d.gpa, sem: d.semester };
    });

    // Draw straight connecting paths
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }

    return { path, points };
  };

  const chartSVG = getLineChartPath();

  // Group marks by semester for grid tables
  const groupedMarks = {};
  marksList.forEach((entry) => {
    if (!groupedMarks[entry.semester]) {
      groupedMarks[entry.semester] = [];
    }
    groupedMarks[entry.semester].push(entry);
  });

  return (
    <div className="space-y-8 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Award className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Marks & GPA Calculator</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Organize semester grades, log credits, and analyze cumulative GPA trends.</p>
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
            <span>Add Course Grade</span>
          </h2>

          <form onSubmit={handleSubmitMark} className="space-y-4">
            {formError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-655 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
                <AlertCircle className="h-4 w-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="subject" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Course Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Advanced Calculus II"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-sm focus:outline-none text-slate-855 dark:text-slate-100 font-bold"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="semester" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Semester
                </label>
                <select
                  id="semester"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full px-2 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-xs focus:outline-none text-slate-855 dark:text-slate-100"
                >
                  {[...Array(8)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>Sem {i + 1}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="credits" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Credits
                </label>
                <select
                  id="credits"
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  className="w-full px-2 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-xs focus:outline-none text-slate-850 dark:text-slate-100"
                >
                  {[1, 2, 3, 4, 5, 6].map((c) => (
                    <option key={c} value={c}>{c} Cr</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="marks" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Marks (%) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  id="marks"
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  placeholder="e.g. 85"
                  min="0"
                  max="100"
                  className="w-full px-2 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all text-xs focus:outline-none text-slate-855 dark:text-slate-100 font-bold"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <span>Add Grade entry</span>
            </button>
          </form>
        </div>

        {/* GPA dashboard summary & Trends line chart Column 2 */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* GPA/CGPA summary blocks + Trend line graph */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-stretch">
            
            {/* Summary details card */}
            <div className="sm:col-span-1 p-5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Academic CGPA</span>
                  <span className="text-4xl font-extrabold text-primary-600 dark:text-primary-400 mt-1 block">
                    {cgpa.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-500">
                  <Star className="h-4 w-4 text-amber-500 fill-current" />
                  <span>{totalCreditsCompleted} Credits Logged</span>
                </div>
              </div>
            </div>

            {/* SVG line trends graph */}
            <div className="sm:col-span-2 p-5 bg-white dark:bg-slate-900 border border-slate-200/55 dark:border-slate-800/55 rounded-3xl shadow-sm space-y-4 flex flex-col justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center space-x-2">
                <TrendingUp className="h-4 w-4 text-indigo-500" />
                <span>GPA Trend Progression</span>
              </h3>

              {semestersGPA.length === 0 ? (
                <div className="h-28 flex items-center justify-center border border-dashed border-slate-200/50 dark:border-slate-850 rounded-2xl">
                  <span className="text-[10px] text-slate-455 italic">Log grades to view progression charts.</span>
                </div>
              ) : (
                <div className="relative w-full h-28">
                  <svg viewBox="0 0 400 120" className="w-full h-full">
                    {/* SVG connecting path line */}
                    <path
                      d={chartSVG.path}
                      fill="none"
                      className="stroke-primary-500"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />

                    {/* Circular nodes */}
                    {chartSVG.points.map((pt, idx) => (
                      <g key={idx} className="group cursor-pointer">
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          className="fill-white stroke-indigo-650"
                          strokeWidth="2"
                        />
                        {/* Hover text label */}
                        <text
                          x={pt.x}
                          y={pt.y - 8}
                          textAnchor="middle"
                          className="fill-slate-800 dark:fill-slate-100 text-[8px] font-extrabold"
                        >
                          {pt.val.toFixed(2)}
                        </text>
                        {/* Semester label at bottom */}
                        <text
                          x={pt.x}
                          y="115"
                          textAnchor="middle"
                          className="fill-slate-400 text-[7px] font-bold"
                        >
                          Sem {pt.sem}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* Grouped report cards semester list */}
          <div className="space-y-4">
            <h2 className="text-base font-bold flex items-center space-x-2">
              <BookOpen className="h-5 w-5 text-indigo-500" />
              <span>Academic Transcript Logs</span>
            </h2>

            {loading ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm animate-pulse">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-4 text-slate-550 text-sm">Opening transcript files...</p>
              </div>
            ) : Object.keys(groupedMarks).length === 0 ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm space-y-4">
                <Award className="h-10 w-10 text-slate-300 dark:text-slate-750 mx-auto" />
                <div>
                  <p className="font-bold text-slate-755 dark:text-slate-350">Academic ledger is blank</p>
                  <p className="text-slate-550 dark:text-slate-450 text-xs mt-0.5">Input course grades to calculate GPAs.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6 max-h-[350px] overflow-y-auto pr-1">
                {Object.keys(groupedMarks).sort().map((semStr) => {
                  const sem = parseInt(semStr);
                  const subjects = groupedMarks[sem];
                  
                  // Calculate semester stats
                  const semGPAObj = semestersGPA.find((s) => s.semester === sem);
                  const semGPA = semGPAObj ? semGPAObj.gpa : 0.0;
                  const semCredits = semGPAObj ? semGPAObj.credits : 0;

                  return (
                    <div key={sem} className="space-y-3">
                      <div className="flex justify-between items-center border-b border-slate-105/10 dark:border-slate-800 pb-1.5">
                        <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-550">
                          Semester {sem} <span className="text-[10px] text-slate-500 font-semibold">({semCredits} total credits)</span>
                        </h3>
                        <span className="text-xs font-extrabold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/20 px-2.5 py-0.5 rounded-lg">
                          GPA: {semGPA.toFixed(2)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {subjects.map((item) => {
                          const { point, letter, color } = getGradeDetails(item.marks);
                          return (
                            <div
                              key={item._id}
                              className="p-4 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm flex items-center justify-between group hover:border-slate-355 dark:hover:border-slate-700 transition-all duration-300"
                            >
                              <div className="space-y-1">
                                <h4 className="font-bold text-xs text-slate-855 dark:text-slate-100 line-clamp-1">
                                  {item.subject}
                                </h4>
                                <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold">
                                  Credits: {item.credits} &bull; Score: {item.marks}%
                                </p>
                              </div>

                              <div className="flex items-center space-x-3 shrink-0">
                                <div className="text-right">
                                  <span className={`text-sm font-extrabold block ${color}`}>{letter}</span>
                                  <span className="text-[9px] text-slate-400 font-bold block">{point.toFixed(1)} GP</span>
                                </div>

                                <button
                                  onClick={() => handleDeleteEntry(item._id)}
                                  className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-955/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity border-0 bg-transparent cursor-pointer"
                                  title="Delete Grade entry"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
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

export default MarksGpaCalculator;
