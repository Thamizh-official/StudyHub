import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import {
  FileText, Plus, Search, Tag, Folder, BookOpen, Bold, Italic, Underline,
  Heading1, Heading2, List, Code, AlignLeft, AlignCenter, AlignRight,
  Save, Trash2, Edit2, ChevronRight, X, AlertCircle, Sparkles
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/notes';

const NotesManager = () => {
  const { token } = useAuth();
  const editorRef = useRef(null);

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Active note state
  const [activeNote, setActiveNote] = useState(null);

  // Editor states (binds to active note)
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [folder, setFolder] = useState('General');
  const [tagsInput, setTagsInput] = useState('');
  const [editorContent, setEditorContent] = useState('');

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('All');
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedTag, setSelectedTag] = useState('All');

  // Load Notes
  const fetchNotes = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to retrieve notes');
      const json = await res.json();
      setNotes(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Loading cached notes from localStorage.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-notes');
      if (stored) {
        setNotes(JSON.parse(stored));
      } else {
        const initialMock = [
          {
            _id: 'mock-n1',
            title: 'React Hooks Reference Guide',
            subject: 'Frontend Development',
            folder: 'Guides',
            tags: ['React', 'JavaScript', 'WebDev'],
            content: '<h2>React Hooks Cheatsheet</h2><p>Here are core hooks explained:</p><ul><li><b>useState</b>: Manages local component state values.</li><li><b>useEffect</b>: Synchronizes side-effects (e.g. data fetching, timeouts).</li><li><b>useRef</b>: Directly targets DOM references without re-renders.</li></ul>',
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'mock-n2',
            title: 'Mongoose Validation Rules',
            subject: 'Database Management',
            folder: 'Database Notes',
            tags: ['MongoDB', 'Mongoose', 'Backend'],
            content: '<h3>Mongoose Validation</h3><p>Adding validations prevents junk entries in collections:</p><pre><code>name: {\n  type: String,\n  required: [true, "Name is mandatory"]\n}</code></pre>',
            createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
          },
        ];
        setNotes(initialMock);
        localStorage.setItem('studyhub-mock-notes', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading local notebook.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotes();
    }
  }, [token]);

  // Set active note in editor
  const handleSelectNote = (note) => {
    setActiveNote(note);
    setTitle(note.title);
    setSubject(note.subject);
    setFolder(note.folder);
    setTagsInput(note.tags.join(', '));
    setEditorContent(note.content);
    if (editorRef.current) {
      editorRef.current.innerHTML = note.content;
    }
  };

  // Create new blank note template
  const handleCreateNewNote = () => {
    const blankNote = {
      _id: `temp-${Date.now()}`,
      title: 'Untitled Note',
      subject: 'General Studies',
      folder: 'General',
      tags: [],
      content: '<p>Start typing here...</p>',
      createdAt: new Date().toISOString(),
    };
    handleSelectNote(blankNote);
  };

  // Trigger Rich Text Format Command
  const formatDoc = (cmd, val = null) => {
    document.execCommand(cmd, false, val);
    if (editorRef.current) {
      setEditorContent(editorRef.current.innerHTML);
    }
  };

  // Handle Save Note
  const handleSaveNote = async () => {
    if (!title.trim()) {
      toast.error('Please provide a note title');
      return;
    }

    const tagsArr = tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const htmlContent = editorRef.current ? editorRef.current.innerHTML : editorContent;

    const payload = {
      title: title.trim(),
      subject: subject.trim() || 'General Studies',
      folder: folder.trim() || 'General',
      tags: tagsArr,
      content: htmlContent,
    };

    if (isOfflineMode || (activeNote && activeNote._id.startsWith('temp-')) || (activeNote && activeNote._id.startsWith('mock-'))) {
      // Local offline saving
      let updated;
      const isNew = !activeNote || activeNote._id.startsWith('temp-');
      
      if (isNew) {
        const newNote = {
          ...payload,
          _id: `mock-n-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        updated = [newNote, ...notes];
        setActiveNote(newNote);
      } else {
        updated = notes.map((n) =>
          n._id === activeNote._id ? { ...n, ...payload } : n
        );
      }
      
      setNotes(updated);
      localStorage.setItem('studyhub-mock-notes', JSON.stringify(updated));
      toast.success('Note saved to local cache!');
    } else {
      // API call
      try {
        let res, json;
        if (activeNote && !activeNote._id.startsWith('temp-')) {
          // Update
          res = await fetch(`${API_URL}/${activeNote._id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
          });
          json = await res.json();
          if (json.success) {
            setNotes(notes.map(n => n._id === activeNote._id ? json.data : n));
            toast.success('Note updated successfully!');
          }
        } else {
          // Create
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
            setNotes([json.data, ...notes]);
            setActiveNote(json.data);
            toast.success('Note saved successfully!');
          }
        }
      } catch (err) {
        toast.error('Connection error. Failed to save Note.');
      }
    }
  };

  // Handle Delete Note
  const handleDeleteNote = async (id) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;

    if (isOfflineMode || id.startsWith('temp-') || id.startsWith('mock-')) {
      const updated = notes.filter(n => n._id !== id);
      setNotes(updated);
      localStorage.setItem('studyhub-mock-notes', JSON.stringify(updated));
      if (activeNote && activeNote._id === id) {
        setActiveNote(null);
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
          setNotes(notes.filter(n => n._id !== id));
          if (activeNote && activeNote._id === id) {
            setActiveNote(null);
          }
          toast.success('Note deleted.');
        }
      } catch (err) {
        toast.error('Failed to delete note. Try again.');
      }
    }
  };

  // Compile Filters list dynamically from notes
  const folders = ['All', ...new Set(notes.map((n) => n.folder))];
  const subjects = ['All', ...new Set(notes.map((n) => n.subject))];
  
  // Extract all unique tags
  const tagsList = ['All'];
  notes.forEach((n) => {
    n.tags.forEach((tag) => {
      if (!tagsList.includes(tag)) {
        tagsList.push(tag);
      }
    });
  });

  // Filter notes
  const filteredNotes = notes.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFolder = selectedFolder === 'All' || n.folder === selectedFolder;
    const matchesSubject = selectedSubject === 'All' || n.subject === selectedSubject;
    const matchesTag = selectedTag === 'All' || n.tags.includes(selectedTag);

    return matchesSearch && matchesFolder && matchesSubject && matchesTag;
  });

  return (
    <div className="space-y-6 py-2">
      {/* Title Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <FileText className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Notes Manager</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Write formatted study logs, categorize by subjects, and filter tags.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleCreateNewNote}
            className="px-5 py-2.5 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold rounded-2xl text-xs flex items-center space-x-1 cursor-pointer shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>New Note</span>
          </button>
          {isOfflineMode && (
            <span className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-xs font-bold">
              Local Fallback
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start h-[calc(100vh-190px)] min-h-[500px]">
        {/* Panel 1: Filter Sidebar (Folders/Subjects/Tags) */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-4 h-full flex flex-col overflow-y-auto space-y-6 shadow-sm">
          {/* Folders */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest flex items-center space-x-1">
              <Folder className="h-3.5 w-3.5" />
              <span>Folders</span>
            </h3>
            <div className="space-y-0.5">
              {folders.map((f) => (
                <button
                  key={f}
                  onClick={() => setSelectedFolder(f)}
                  className={`w-full flex items-center justify-between text-left text-xs px-3 py-2 rounded-xl transition-all cursor-pointer font-semibold ${
                    selectedFolder === f
                      ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-400'
                      : 'text-slate-650 hover:bg-slate-100/50 dark:text-slate-350 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <span className="truncate">{f}</span>
                  <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-bold">
                    {f === 'All' ? notes.length : notes.filter(n => n.folder === f).length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Subjects */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest flex items-center space-x-1">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Subjects</span>
            </h3>
            <div className="space-y-0.5">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSelectedSubject(sub)}
                  className={`w-full flex items-center justify-between text-left text-xs px-3 py-2 rounded-xl transition-all cursor-pointer font-semibold ${
                    selectedSubject === sub
                      ? 'bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-400'
                      : 'text-slate-650 hover:bg-slate-100/50 dark:text-slate-350 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <span className="truncate">{sub}</span>
                  <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-bold">
                    {sub === 'All' ? notes.length : notes.filter(n => n.subject === sub).length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest flex items-center space-x-1">
              <Tag className="h-3.5 w-3.5" />
              <span>Tags Filter</span>
            </h3>
            <div className="flex flex-wrap gap-1.5 p-1">
              {tagsList.map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedTag(t)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                    selectedTag === t
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-750'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Panel 2: Notes list / Search (Grid list) */}
        <div className="lg:col-span-1.5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-4 h-full flex flex-col lg:col-span-1.5 shadow-sm">
          {/* Search bar */}
          <div className="relative mb-4">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
              <Search className="h-4.5 w-4.5" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or content..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-primary-500"
            />
          </div>

          {/* Cards List container */}
          <div className="flex-grow overflow-y-auto space-y-3 pr-1 scrollbar-thin">
            {filteredNotes.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-xs italic">
                No notes found.
              </div>
            ) : (
              filteredNotes.map((note) => (
                <div
                  key={note._id}
                  onClick={() => handleSelectNote(note)}
                  className={`p-4 rounded-2xl border text-xs cursor-pointer transition-all duration-200 shadow-sm relative group ${
                    activeNote && activeNote._id === note._id
                      ? 'border-primary-500 bg-primary-50/10 dark:bg-primary-950/20'
                      : 'border-slate-200/50 dark:border-slate-800/50 hover:border-slate-350 dark:hover:border-slate-700 bg-slate-50/30 dark:bg-slate-950/20'
                  }`}
                >
                  <div className="space-y-1.5 pr-6">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 rounded-full font-bold text-[9px]">
                        {note.subject}
                      </span>
                      <span className="text-[9px] text-slate-450 dark:text-slate-500">
                        {note.folder}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-slate-850 dark:text-slate-100 text-sm truncate">
                      {note.title}
                    </h4>

                    {/* Strip HTML tags for preview snippet */}
                    <p className="text-[10px] text-slate-450 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {note.content.replace(/<[^>]*>/g, '')}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {note.tags.map((t) => (
                        <span key={t} className="text-[8px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-850 dark:text-slate-400 px-1.5 py-0.5 rounded">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Delete trigger card icon */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteNote(note._id);
                    }}
                    className="absolute top-4 right-4 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity border-0 bg-transparent cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Panel 3: Rich-Text Editor Pane */}
        <div className="lg:col-span-1.5 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-5 h-full flex flex-col lg:col-span-1.5 shadow-sm relative">
          {activeNote ? (
            <div className="flex flex-col h-full space-y-4">
              
              {/* Note Metadata Details */}
              <div className="space-y-3 border-b border-slate-100 dark:border-slate-800/50 pb-4">
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter Note Title..."
                    className="font-extrabold text-base bg-transparent border-0 focus:outline-none w-full text-slate-850 dark:text-slate-50 focus:ring-0 focus:border-transparent"
                  />
                  
                  <button
                    onClick={handleSaveNote}
                    className="py-2 px-4 bg-gradient-to-r from-primary-650 to-indigo-650 hover:from-primary-700 hover:to-indigo-750 text-white font-bold rounded-xl text-xs flex items-center space-x-1 cursor-pointer shadow-sm"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Subject</span>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Web Development"
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200/30 dark:border-slate-850 rounded-lg focus:outline-none text-[10px]"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Folder</span>
                    <input
                      type="text"
                      value={folder}
                      onChange={(e) => setFolder(e.target.value)}
                      placeholder="e.g. Reference"
                      className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200/30 dark:border-slate-850 rounded-lg focus:outline-none text-[10px]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Tags (comma separated)</span>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400 pointer-events-none">
                      <Tag className="h-3 w-3" />
                    </span>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="e.g. React, JavaScript, Frontend"
                      className="w-full pl-7 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200/30 dark:border-slate-850 rounded-lg focus:outline-none text-[10px]"
                    />
                  </div>
                </div>
              </div>

              {/* Rich-Text Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-50 dark:bg-slate-950 border border-slate-200/20 dark:border-slate-800 rounded-xl shrink-0">
                <button
                  onClick={() => formatDoc('bold')}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-850 rounded-lg text-slate-600 dark:text-slate-350 cursor-pointer"
                  title="Bold"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => formatDoc('italic')}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-850 rounded-lg text-slate-600 dark:text-slate-350 cursor-pointer"
                  title="Italic"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => formatDoc('underline')}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-850 rounded-lg text-slate-600 dark:text-slate-350 cursor-pointer"
                  title="Underline"
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
                <button
                  onClick={() => formatDoc('formatBlock', 'H2')}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-850 rounded-lg text-slate-600 dark:text-slate-350 cursor-pointer font-extrabold text-xs"
                  title="Heading 1"
                >
                  H1
                </button>
                <button
                  onClick={() => formatDoc('formatBlock', 'H3')}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-850 rounded-lg text-slate-600 dark:text-slate-350 cursor-pointer font-extrabold text-[10px]"
                  title="Heading 2"
                >
                  H2
                </button>
                <button
                  onClick={() => formatDoc('insertUnorderedList')}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-850 rounded-lg text-slate-600 dark:text-slate-350 cursor-pointer"
                  title="Bullet List"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => formatDoc('formatBlock', 'PRE')}
                  className="p-2 hover:bg-slate-200 dark:hover:bg-slate-850 rounded-lg text-slate-600 dark:text-slate-350 cursor-pointer"
                  title="Code Block"
                >
                  <Code className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Rich-Text contenteditable Textbox */}
              <div
                ref={editorRef}
                contentEditable
                onBlur={() => {
                  if (editorRef.current) {
                    setEditorContent(editorRef.current.innerHTML);
                  }
                }}
                className="flex-grow border border-slate-200/20 dark:border-slate-800/40 rounded-2xl p-4 overflow-y-auto text-xs focus:outline-none focus:ring-1 focus:ring-primary-500/20 prose dark:prose-invert max-w-none bg-slate-50/20 dark:bg-slate-950/20 leading-relaxed"
                style={{ minHeight: '150px' }}
                dangerouslySetInnerHTML={{ __html: editorContent }}
              />

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 p-8">
              <FileText className="h-12 w-12 text-slate-300 dark:text-slate-750 animate-bounce" />
              <div>
                <h3 className="font-bold text-slate-750 dark:text-slate-200">No Active Note Selected</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs leading-relaxed">
                  Choose a note from the cards list to modify or create a new blank note workspace.
                </p>
              </div>
              <button
                onClick={handleCreateNewNote}
                className="px-5 py-2 bg-gradient-to-r from-primary-600 to-indigo-650 text-white font-bold rounded-xl text-xs cursor-pointer shadow-sm"
              >
                Create New Notebook Note
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotesManager;
