import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import {
  Briefcase, GraduationCap, Award, Plus, Trash2, FileText,
  Download, ExternalLink, Calendar, Map, CheckCircle, Info, AlertCircle
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/careers';

const CareerHub = () => {
  const { token } = useAuth();

  // Resume builder states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [experience, setExperience] = useState([]);
  const [education, setEducation] = useState([]);

  // Job Listing states
  const [jobs, setJobs] = useState([]);

  // Roadmap states
  const [roadmapTab, setRoadmapTab] = useState('webdev'); // 'webdev' | 'datascience'
  const [completedRoadmapItems, setCompletedRoadmapItems] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Active Hub tab: 'resume' | 'placements' | 'roadmaps'
  const [activeTab, setActiveTab] = useState('resume');

  // Fetch Resume and Placement Jobs
  const fetchCareerData = async () => {
    try {
      setLoading(true);
      const [resResume, resJobs] = await Promise.all([
        fetch(`${API_URL}/resume`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/jobs`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resResume.ok) {
        const json = await resResume.json();
        const r = json.data;
        setName(r.name || '');
        setEmail(r.email || '');
        setSkills(r.skills || []);
        setExperience(r.experience || []);
        setEducation(r.education || []);
      }

      if (resJobs.ok) {
        const json = await resJobs.json();
        setJobs(json.data || []);
      }

      setIsOfflineMode(false);
      setError(null);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallbacks
      const cacheResume = localStorage.getItem('studyhub-mock-resume');
      if (cacheResume) {
        const r = JSON.parse(cacheResume);
        setName(r.name || '');
        setEmail(r.email || '');
        setSkills(r.skills || []);
        setExperience(r.experience || []);
        setEducation(r.education || []);
      } else {
        setName('Demo Student');
        setEmail('student@studyhub.com');
      }

      const cacheJobs = localStorage.getItem('studyhub-mock-jobs');
      if (cacheJobs) {
        setJobs(JSON.parse(cacheJobs));
      } else {
        const initialMockJobs = [
          {
            _id: 'job-1',
            title: 'Frontend Developer Intern',
            company: 'Google',
            link: 'https://careers.google.com',
            deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            _id: 'job-2',
            title: 'Data Science Intern',
            company: 'Meta',
            link: 'https://metacareers.com',
            deadline: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ];
        setJobs(initialMockJobs);
        localStorage.setItem('studyhub-mock-jobs', JSON.stringify(initialMockJobs));
      }

      setIsOfflineMode(true);
      setError('Database is offline. Loading cached placement feeds.');
    } finally {
      setLoading(false);
    }
  };

  // Load roadmap checklist states
  const loadRoadmapChecks = () => {
    const stored = localStorage.getItem('studyhub-roadmap-checks');
    if (stored) {
      setCompletedRoadmapItems(JSON.parse(stored));
    }
  };

  useEffect(() => {
    if (token) {
      fetchCareerData();
      loadRoadmapChecks();
    }
  }, [token]);

  // Handle Save Resume Details
  const handleSaveResume = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      name,
      email,
      skills,
      experience,
      education,
    };

    if (isOfflineMode) {
      localStorage.setItem('studyhub-mock-resume', JSON.stringify(payload));
      toast.success('Resume saved locally.');
      setSaving(false);
    } else {
      try {
        const res = await fetch(`${API_URL}/resume`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          toast.success('Resume saved successfully in database.');
        }
      } catch (err) {
        toast.error('Failed to save resume on server.');
      } finally {
        setSaving(false);
      }
    }
  };

  // Generate downloadable PDF using jsPDF
  const handleDownloadPDF = () => {
    if (!name.trim()) {
      toast.error('Please enter your name in the form before exporting.');
      return;
    }

    const doc = new jsPDF();
    
    // Header Section
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59); // Slate-800
    doc.text(name, 20, 25);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // Slate-500
    doc.text(email, 20, 32);

    // Decorative divider line
    doc.setDrawColor(226, 232, 240); // Slate-200
    doc.setLineWidth(0.5);
    doc.line(20, 36, 190, 36);

    let y = 46;

    // 1. Education
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229); // Indigo-600
    doc.text('Education', 20, y);
    y += 8;

    education.forEach((edu) => {
      if (y > 270) { doc.addPage(); y = 20; }
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text(`${edu.degree} - ${edu.school}`, 20, y);
      
      doc.setFont('Helvetica', 'italic');
      doc.setTextColor(148, 163, 184); // Slate-400
      doc.text(edu.year, 190, y, { align: 'right' });
      y += 8;
    });

    if (education.length === 0) {
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      doc.text('No education history entered.', 20, y);
      y += 8;
    }

    y += 4;

    // 2. Experience
    if (y > 270) { doc.addPage(); y = 20; }
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229);
    doc.text('Work Experience', 20, y);
    y += 8;

    experience.forEach((exp) => {
      if (y > 250) { doc.addPage(); y = 20; }
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text(`${exp.role} at ${exp.company}`, 20, y);
      
      doc.setFont('Helvetica', 'italic');
      doc.setTextColor(148, 163, 184);
      doc.text(exp.duration, 190, y, { align: 'right' });
      y += 5;
      
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(71, 85, 105); // Slate-600
      doc.text(exp.description || '', 20, y, { maxWidth: 170 });
      y += 12;
    });

    if (experience.length === 0) {
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      doc.text('No experience history entered.', 20, y);
      y += 8;
    }

    y += 4;

    // 3. Skills
    if (y > 270) { doc.addPage(); y = 20; }
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229);
    doc.text('Skills & Expertise', 20, y);
    y += 8;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(skills.join('  |  '), 20, y, { maxWidth: 170 });

    doc.save(`${name.replace(/\s+/g, '_')}_Resume.pdf`);
  };

  // Add Item arrays
  const handleAddExp = () => {
    setExperience([...experience, { company: '', role: '', duration: '', description: '' }]);
  };

  const handleRemoveExp = (index) => {
    setExperience(experience.filter((_, idx) => idx !== index));
  };

  const handleUpdateExp = (index, field, value) => {
    const updated = experience.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    setExperience(updated);
  };

  const handleAddEdu = () => {
    setEducation([...education, { school: '', degree: '', year: '' }]);
  };

  const handleRemoveEdu = (index) => {
    setEducation(education.filter((_, idx) => idx !== index));
  };

  const handleUpdateEdu = (index, field, value) => {
    const updated = education.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    setEducation(updated);
  };

  // Skills tag builder
  const handleAddSkill = (e) => {
    e.preventDefault();
    if (!skillInput.trim()) return;
    if (!skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()]);
    }
    setSkillInput('');
  };

  const handleRemoveSkill = (skill) => {
    setSkills(skills.filter((s) => s !== skill));
  };

  // Toggle Roadmap Checklist
  const handleToggleRoadmapCheck = (track, itemId) => {
    const key = `${track}-${itemId}`;
    const updated = {
      ...completedRoadmapItems,
      [key]: !completedRoadmapItems[key],
    };
    setCompletedRoadmapItems(updated);
    localStorage.setItem('studyhub-roadmap-checks', JSON.stringify(updated));
  };

  // Skill Roadmaps static data
  const roadmaps = {
    webdev: [
      { id: 'wd-1', name: 'HTML5 & CSS3 structures' },
      { id: 'wd-2', name: 'Flexbox / Grid layouts' },
      { id: 'wd-3', name: 'JavaScript ES6 core functions' },
      { id: 'wd-4', name: 'React component hooks' },
      { id: 'wd-5', name: 'Node.js Express REST APIs' },
      { id: 'wd-6', name: 'MongoDB / Mongoose connections' },
    ],
    datascience: [
      { id: 'ds-1', name: 'Python core datatypes' },
      { id: 'ds-2', name: 'Pandas & Numpy matrices' },
      { id: 'ds-3', name: 'Data Visualizations (Matplotlib)' },
      { id: 'ds-4', name: 'Linear regression ML models' },
      { id: 'ds-5', name: 'Supervised/Unsupervised logic' },
      { id: 'ds-6', name: 'SQL queries optimization' },
    ],
  };

  return (
    <div className="space-y-6 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Briefcase className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Career & Placement Hub</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Build professional PDF portfolios, browse internship listings, and track skill milestones.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      {/* Tabs switches */}
      <div className="flex items-center space-x-1.5 bg-slate-100/70 dark:bg-slate-900 border border-slate-250/20 dark:border-slate-800/50 p-1.5 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('resume')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'resume'
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-105 shadow-sm'
              : 'text-slate-455 hover:text-slate-750'
          }`}
        >
          Resume Builder
        </button>
        <button
          onClick={() => setActiveTab('placements')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'placements'
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-105 shadow-sm'
              : 'text-slate-455 hover:text-slate-750'
          }`}
        >
          Internships Feed
        </button>
        <button
          onClick={() => setActiveTab('roadmaps')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'roadmaps'
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-105 shadow-sm'
              : 'text-slate-455 hover:text-slate-750'
          }`}
        >
          Career Roadmaps
        </button>
      </div>

      {/* Tab Panel 1: Resume Builder */}
      {activeTab === 'resume' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-805 pb-3">
            <h2 className="text-base font-bold flex items-center space-x-2">
              <FileText className="h-5 w-5 text-indigo-500" />
              <span>Resume Builder Workspace</span>
            </h2>

            <button
              onClick={handleDownloadPDF}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1 shadow-sm cursor-pointer border-0"
              title="Download formatted PDF Resume"
            >
              <Download className="h-4 w-4" />
              <span>Export PDF</span>
            </button>
          </div>

          <form onSubmit={handleSaveResume} className="space-y-6">
            
            {/* Header Contact fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="johndoe@email.com"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl text-xs focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Skills tagger */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-805">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block">Skills & Expertise</label>
              
              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  placeholder="e.g. React.js"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  className="flex-grow px-3 py-2 bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-xs font-bold rounded-xl transition-colors cursor-pointer border border-transparent"
                >
                  Add
                </button>
              </div>

              {/* Renders skills tags */}
              <div className="flex flex-wrap gap-2 pt-1">
                {skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="flex items-center space-x-1 px-2.5 py-1 bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 rounded-xl text-[10px] font-bold border border-primary-500/10"
                  >
                    <span>{s}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(s)}
                      className="text-slate-400 hover:text-red-500 p-0 bg-transparent border-0 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Education array list */}
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-805">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Education Details</h3>
                <button
                  type="button"
                  onClick={handleAddEdu}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 rounded-xl text-[10px] font-bold transition-all flex items-center space-x-1 border-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add School</span>
                </button>
              </div>

              <div className="space-y-4">
                {education.map((edu, idx) => (
                  <div key={idx} className="p-4 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/50 dark:border-slate-805 rounded-2.5xl space-y-3 relative">
                    <button
                      type="button"
                      onClick={() => handleRemoveEdu(idx)}
                      className="absolute top-4 right-4 text-slate-400 hover:text-red-500 border-0 bg-transparent cursor-pointer"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">School/University</label>
                        <input
                          type="text"
                          value={edu.school}
                          onChange={(e) => handleUpdateEdu(idx, 'school', e.target.value)}
                          placeholder="e.g. Stanford University"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none font-bold"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Degree/Major</label>
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={(e) => handleUpdateEdu(idx, 'degree', e.target.value)}
                          placeholder="e.g. B.S. Computer Science"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none font-bold"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Graduation Year</label>
                        <input
                          type="text"
                          value={edu.year}
                          onChange={(e) => handleUpdateEdu(idx, 'year', e.target.value)}
                          placeholder="e.g. 2026"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none font-bold"
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Experience array list */}
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-805">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Professional Experience</h3>
                <button
                  type="button"
                  onClick={handleAddExp}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 rounded-xl text-[10px] font-bold transition-all flex items-center space-x-1 border-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Work</span>
                </button>
              </div>

              <div className="space-y-4">
                {experience.map((exp, idx) => (
                  <div key={idx} className="p-4 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/50 dark:border-slate-805 rounded-2.5xl space-y-3 relative">
                    <button
                      type="button"
                      onClick={() => handleRemoveExp(idx)}
                      className="absolute top-4 right-4 text-slate-400 hover:text-red-500 border-0 bg-transparent cursor-pointer"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Company</label>
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => handleUpdateExp(idx, 'company', e.target.value)}
                          placeholder="e.g. Google"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none font-bold"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Role/Title</label>
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) => handleUpdateExp(idx, 'role', e.target.value)}
                          placeholder="e.g. Frontend Intern"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none font-bold"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Duration</label>
                        <input
                          type="text"
                          value={exp.duration}
                          onChange={(e) => handleUpdateExp(idx, 'duration', e.target.value)}
                          placeholder="e.g. Jun 2025 - Aug 2025"
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none font-bold"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Description</label>
                      <textarea
                        value={exp.description}
                        onChange={(e) => handleUpdateExp(idx, 'description', e.target.value)}
                        placeholder="Detail your responsibilities and impact..."
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none h-16"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-650 hover:from-primary-700 hover:to-indigo-755 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer disabled:opacity-50"
            >
              <span>{saving ? 'Saving portfolio...' : 'Save Resume Details'}</span>
            </button>

          </form>
        </div>
      )}

      {/* Tab Panel 2: Placements Job Feed */}
      {activeTab === 'placements' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-base font-bold flex items-center space-x-2">
            <Briefcase className="h-5 w-5 text-indigo-505" />
            <span>Internship & Job Listings Feed</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
            {jobs.map((job) => {
              const deadlineDate = new Date(job.deadline);
              const daysLeft = Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24));
              
              return (
                <div
                  key={job._id}
                  className="p-5 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-250/20 dark:border-slate-805 rounded-2.5xl flex flex-col justify-between hover:border-slate-350 dark:hover:border-slate-700 transition-all space-y-4"
                >
                  <div className="space-y-2">
                    <span className="px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-650 dark:text-indigo-400 rounded-lg font-bold text-[8px] uppercase tracking-wider">
                      Internship Open
                    </span>

                    <h4 className="font-extrabold text-sm sm:text-base text-slate-855 dark:text-slate-105 leading-snug">
                      {job.title}
                    </h4>

                    <p className="text-xs text-slate-500 dark:text-slate-450 font-bold">{job.company}</p>
                  </div>

                  <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-900 pt-3 gap-3">
                    <div className="flex items-center space-x-1.5 text-[10px] font-bold text-slate-400">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {daysLeft > 0 ? `${daysLeft} days left` : 'Closed'} ({deadlineDate.toLocaleDateString()})
                      </span>
                    </div>

                    <a
                      href={job.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-primary-600 hover:bg-primary-750 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1 shadow-sm shrink-0"
                    >
                      <span>Apply</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}

            {jobs.length === 0 && (
              <p className="text-xs text-slate-450 italic text-center py-8 col-span-2">No active internship feeds listed.</p>
            )}
          </div>
        </div>
      )}

      {/* Tab Panel 3: Career Roadmaps */}
      {activeTab === 'roadmaps' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Tracker select side panel Column 1 */}
          <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
            <h2 className="text-base font-extrabold flex items-center space-x-2">
              <Map className="h-5 w-5 text-indigo-500" />
              <span>Career Roadmap Tracks</span>
            </h2>

            <p className="text-xs text-slate-550 leading-relaxed">
              Track your learning roadmap status. Mark off steps as you complete study projects.
            </p>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => setRoadmapTab('webdev')}
                className={`w-full py-3 rounded-2xl text-xs font-bold transition-all border text-center cursor-pointer ${
                  roadmapTab === 'webdev'
                    ? 'border-primary-505 bg-primary-50/5 text-primary-650 dark:text-primary-400'
                    : 'border-slate-100 dark:border-slate-850 hover:border-slate-200 dark:hover:border-slate-800 text-slate-655'
                }`}
              >
                Web Development Track
              </button>

              <button
                onClick={() => setRoadmapTab('datascience')}
                className={`w-full py-3 rounded-2xl text-xs font-bold transition-all border text-center cursor-pointer ${
                  roadmapTab === 'datascience'
                    ? 'border-primary-505 bg-primary-50/5 text-primary-650 dark:text-primary-400'
                    : 'border-slate-100 dark:border-slate-850 hover:border-slate-200 dark:hover:border-slate-800 text-slate-655'
                }`}
              >
                Data Science Track
              </button>
            </div>
          </div>

          {/* Checklist Board Column 2 */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-805 pb-3">
              <h3 className="font-extrabold text-slate-850 dark:text-slate-100 text-sm uppercase tracking-wider">
                {roadmapTab === 'webdev' ? 'Web Developer Roadmap' : 'Data Scientist Roadmap'}
              </h3>
              
              <span className="text-[10px] font-bold text-slate-455 bg-slate-100 dark:bg-slate-850 px-2 py-0.5 rounded-lg">
                Checklist progress
              </span>
            </div>

            <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
              {roadmaps[roadmapTab].map((item) => {
                const key = `${roadmapTab}-${item.id}`;
                const isChecked = !!completedRoadmapItems[key];
                
                return (
                  <div
                    key={item.id}
                    onClick={() => handleToggleRoadmapCheck(roadmapTab, item.id)}
                    className="p-4 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-250/20 rounded-2.5xl flex items-center justify-between cursor-pointer select-none transition-all duration-200 hover:border-slate-350 dark:hover:border-slate-800"
                  >
                    <span className={`text-xs font-semibold ${
                      isChecked ? 'line-through text-slate-400 font-medium' : 'text-slate-700 dark:text-slate-250'
                    }`}>
                      {item.name}
                    </span>

                    <span className="shrink-0">
                      {isChecked ? (
                        <CheckCircle className="h-5 w-5 text-emerald-500 fill-emerald-500/10" />
                      ) : (
                        <div className="h-5 w-5 rounded-full border-2 border-slate-300 dark:border-slate-700 hover:border-primary-500 transition-colors" />
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CareerHub;
