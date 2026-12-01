import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-hot-toast';
import io from 'socket.io-client';
import {
  Users, Plus, LogIn, Send, FileText, ChevronRight, X,
  UserPlus, UserCheck, Share2, MessageSquare, AlertCircle
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/groups';
const NOTES_URL = 'http://localhost:5000/api/notes';

const GroupStudy = () => {
  const { token, user } = useAuth();
  
  const socketRef = useRef(null);
  const chatEndRef = useRef(null);

  // Group listings
  const [groups, setGroups] = useState([]);
  const [activeGroup, setActiveGroup] = useState(null);
  const [activeDetails, setActiveDetails] = useState(null);
  const [messages, setMessages] = useState([]);

  // Notes to share
  const [myNotes, setMyNotes] = useState([]);
  const [selectedNoteId, setSelectedNoteId] = useState('');

  // Form Inputs
  const [createName, setCreateName] = useState('');
  const [joinName, setJoinName] = useState('');
  const [chatInput, setChatInput] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Connect socket client
  useEffect(() => {
    socketRef.current = io('http://localhost:5000');

    socketRef.current.on('message', (newMsg) => {
      setMessages((prev) => {
        // Prevent duplicate append
        if (prev.some((m) => m._id === newMsg._id || (m.createdAt === newMsg.createdAt && m.message === newMsg.message))) {
          return prev;
        }
        return [...prev, newMsg];
      });
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // Fetch groups list
  const fetchGroupsList = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to retrieve study groups');
      const json = await res.json();
      setGroups(json.data || []);
      setError(null);
      setIsOfflineMode(false);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const stored = localStorage.getItem('studyhub-mock-groups');
      if (stored) {
        setGroups(JSON.parse(stored));
      } else {
        const initialMock = [
          { _id: 'mock-gp1', name: 'Software Engineers 2026' },
          { _id: 'mock-gp2', name: 'Exam Prep Math II' },
        ];
        setGroups(initialMock);
        localStorage.setItem('studyhub-mock-groups', JSON.stringify(initialMock));
      }
      setIsOfflineMode(true);
      setError('Database is offline. Loading cached study groups.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch notebooks
  const fetchMyNotes = async () => {
    try {
      const res = await fetch(NOTES_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setMyNotes(json.data || []);
      }
    } catch (err) {
      const stored = localStorage.getItem('studyhub-mock-notes');
      if (stored) setMyNotes(JSON.parse(stored));
    }
  };

  useEffect(() => {
    if (token) {
      fetchGroupsList();
      fetchMyNotes();
    }
  }, [token]);

  // Load Active Group Details & Messages
  const handleSelectGroup = async (g) => {
    setActiveGroup(g);
    setMessages([]);
    setActiveDetails(null);

    // Join room in socket
    if (socketRef.current) {
      socketRef.current.emit('joinGroup', { groupId: g._id });
    }

    if (isOfflineMode || g._id.startsWith('mock-')) {
      // Offline fallback mock details
      const mockMembers = [
        { _id: user?.id || 'u-1', name: user?.name || 'tamil', avatar: user?.avatar || 'avatar-3.png' },
        { _id: 'u-2', name: 'Sarah Connor', avatar: 'avatar-1.png' },
        { _id: 'u-3', name: 'John Doe', avatar: 'avatar-2.png' },
      ];
      const mockSharedNotes = [
        { _id: 'sn-1', title: 'React Hooks Intro', subject: 'Frontend Dev', content: 'useState/useEffect summary details.' },
      ];
      setActiveDetails({
        ...g,
        members: mockMembers,
        sharedNotes: mockSharedNotes,
      });

      const mockMessages = [
        {
          _id: 'mmsg-1',
          sender: { name: 'Sarah Connor', avatar: 'avatar-1.png' },
          message: 'Hey everyone! Welcome to our study room.',
          createdAt: new Date(Date.now() - 60000 * 5).toISOString(),
        },
        {
          _id: 'mmsg-2',
          sender: { name: 'John Doe', avatar: 'avatar-2.png' },
          message: 'What concepts are we reviewing today?',
          createdAt: new Date(Date.now() - 60000 * 2).toISOString(),
        },
      ];
      setMessages(mockMessages);
    } else {
      try {
        // Fetch details
        const resDetails = await fetch(`${API_URL}/${g._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resDetails.ok) {
          const jsonDetails = await resDetails.json();
          setActiveDetails(jsonDetails.data);
        }

        // Fetch messages
        const resMsg = await fetch(`${API_URL}/${g._id}/messages`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resMsg.ok) {
          const jsonMsg = await resMsg.json();
          setMessages(jsonMsg.data || []);
        }
      } catch (err) {
        console.error('Failed to load group detail logs', err);
      }
    }
  };

  // Auto-scroll chat view to the bottom
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Create Group
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!createName.trim()) return;

    if (isOfflineMode) {
      const newGroup = {
        _id: `mock-gp-${Date.now()}`,
        name: createName.trim(),
      };
      const updated = [newGroup, ...groups];
      setGroups(updated);
      localStorage.setItem('studyhub-mock-groups', JSON.stringify(updated));
      setCreateName('');
      handleSelectGroup(newGroup);
    } else {
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ name: createName }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setGroups([json.data, ...groups]);
          setCreateName('');
          handleSelectGroup(json.data);
        } else {
          toast.error(json.error || 'Failed to create group');
        }
      } catch (err) {
        toast.error('Server unreachable. Failed to create.');
      }
    }
  };

  // Join Group
  const handleJoinGroup = async (e) => {
    e.preventDefault();
    if (!joinName.trim()) return;

    if (isOfflineMode) {
      const newGroup = {
        _id: `mock-gp-${Date.now()}`,
        name: joinName.trim(),
      };
      const updated = [newGroup, ...groups];
      setGroups(updated);
      localStorage.setItem('studyhub-mock-groups', JSON.stringify(updated));
      setJoinName('');
      handleSelectGroup(newGroup);
    } else {
      try {
        const res = await fetch(`${API_URL}/join`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ name: joinName }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setGroups([json.data, ...groups]);
          setJoinName('');
          handleSelectGroup(json.data);
        } else {
          toast.error(json.error || 'Failed to join group');
        }
      } catch (err) {
        toast.error('Server unreachable. Failed to join.');
      }
    }
  };

  // Send Group Message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeGroup) return;

    const messageText = chatInput.trim();
    setChatInput('');

    const tempMsg = {
      _id: `temp-${Date.now()}`,
      groupId: activeGroup._id,
      sender: { _id: user?.id, name: user?.name, avatar: user?.avatar },
      message: messageText,
      createdAt: new Date().toISOString(),
    };

    if (isOfflineMode || activeGroup._id.startsWith('mock-')) {
      // Local socket emulation
      const finalMsg = { ...tempMsg, _id: `mock-msg-${Date.now()}` };
      setMessages((prev) => [...prev, finalMsg]);
    } else {
      try {
        // Post message to DB
        const res = await fetch(`${API_URL}/${activeGroup._id}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message: messageText }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          // Append and broadcast
          setMessages((prev) => [...prev, json.data]);
          if (socketRef.current) {
            socketRef.current.emit('sendMessage', {
              groupId: activeGroup._id,
              sender: { _id: user?.id, name: user?.name, avatar: user?.avatar },
              message: messageText,
              createdAt: json.data.createdAt,
            });
          }
        }
      } catch (err) {
        console.error('Failed to post message', err);
      }
    }
  };

  // Share note context
  const handleShareNote = async () => {
    if (!selectedNoteId || !activeGroup) return;

    if (isOfflineMode || activeGroup._id.startsWith('mock-')) {
      const targetNote = myNotes.find((n) => n._id === selectedNoteId);
      if (targetNote && activeDetails) {
        const updatedNotes = [...(activeDetails.sharedNotes || []), targetNote];
        setActiveDetails({ ...activeDetails, sharedNotes: updatedNotes });
        setSelectedNoteId('');
      }
    } else {
      try {
        const res = await fetch(`${API_URL}/${activeGroup._id}/share-note`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ noteId: selectedNoteId }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          // Reload details
          const resDetails = await fetch(`${API_URL}/${activeGroup._id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (resDetails.ok) {
            const jsonDetails = await resDetails.json();
            setActiveDetails(jsonDetails.data);
          }
          setSelectedNoteId('');
        }
      } catch (err) {
        console.error('Failed to share note context', err);
      }
    }
  };

  const getAvatarEmoji = (av) => {
    switch (av) {
      case 'avatar-1.png': return '🎓';
      case 'avatar-2.png': return '💻';
      case 'avatar-3.png': return '🚀';
      case 'avatar-4.png': return '🎨';
      case 'avatar-5.png': return '⚡';
      default: return '👤';
    }
  };

  return (
    <div className="space-y-6 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Users className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Group Study</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Collaborate in real-time study rooms, share notebook summaries, and chat with peers.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-190px)] min-h-[500px]">
        {/* Left column: Groups sidebar (1/4 width) */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-5 shadow-sm space-y-6 overflow-y-auto flex flex-col justify-between">
          <div className="space-y-5">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">My Study Rooms</h3>

            {/* List Groups */}
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {groups.map((g) => {
                const isActive = activeGroup?._id === g._id;
                return (
                  <button
                    key={g._id}
                    onClick={() => handleSelectGroup(g)}
                    className={`w-full p-3 rounded-2xl flex items-center justify-between text-xs font-bold transition-all border text-left cursor-pointer ${
                      isActive
                        ? 'border-primary-500 bg-primary-50/5 text-primary-650 dark:text-primary-400'
                        : 'border-slate-100 dark:border-slate-850 hover:border-slate-200 dark:hover:border-slate-800 text-slate-655'
                    }`}
                  >
                    <span className="truncate">{g.name}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                );
              })}
              {groups.length === 0 && !loading && (
                <p className="text-[10px] text-slate-400 italic">No groups. Create or join one below.</p>
              )}
            </div>
          </div>

          {/* Join/Create Forms block */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-805">
            <form onSubmit={handleCreateGroup} className="space-y-2">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Create Room</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. CS 101 Group"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  className="flex-grow px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-850 rounded-xl text-xs focus:outline-none"
                  required
                />
                <button type="submit" className="p-2 bg-primary-600 text-white rounded-xl cursor-pointer">
                  <Plus className="h-4.5 w-4.5" />
                </button>
              </div>
            </form>

            <form onSubmit={handleJoinGroup} className="space-y-2">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Join by Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. CS 101 Group"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  className="flex-grow px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-850 rounded-xl text-xs focus:outline-none"
                  required
                />
                <button type="submit" className="p-2 bg-indigo-650 text-white rounded-xl cursor-pointer">
                  <LogIn className="h-4.5 w-4.5" />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right workspace: Group view Chat & Share dashboard (3/4 width) */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex flex-col h-full overflow-hidden">
          {!activeGroup ? (
            <div className="m-auto text-center p-6 space-y-4">
              <Users className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto" />
              <div>
                <p className="font-bold text-slate-700 dark:text-slate-350">No study room selected</p>
                <p className="text-slate-500 dark:text-slate-450 text-xs mt-0.5">Select, join, or create a study group on the left to begin.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 h-full overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-805">
              
              {/* Left 2/3 column: Chat Box */}
              <div className="md:col-span-2 flex flex-col h-full overflow-hidden justify-between">
                {/* Chat header */}
                <div className="p-4 border-b border-slate-100 dark:border-slate-805 bg-slate-50/20 dark:bg-slate-950/10 flex items-center justify-between">
                  <h3 className="font-extrabold text-xs sm:text-sm text-slate-855 dark:text-slate-100 truncate">{activeGroup.name} Chat</h3>
                  <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full">
                    Live Room
                  </span>
                </div>

                {/* Messages list */}
                <div className="flex-grow p-4 overflow-y-auto space-y-4">
                  {messages.map((msg, idx) => {
                    const isMe = msg.sender?._id === user?.id || msg.sender?.name === user?.name;
                    return (
                      <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className="flex items-start space-x-2.5 max-w-[80%]">
                          {!isMe && (
                            <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center text-xs shadow-sm shrink-0">
                              {msg.sender?.avatar ? getAvatarEmoji(msg.sender.avatar) : '👤'}
                            </div>
                          )}

                          <div className={`p-3 rounded-2xl text-xs leading-relaxed space-y-0.5 ${
                            isMe
                              ? 'bg-primary-600 text-white rounded-tr-none shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-850 text-slate-855 rounded-tl-none font-medium'
                          }`}>
                            {!isMe && (
                              <span className="block text-[8px] font-extrabold uppercase text-slate-455 tracking-wider pb-0.5">
                                {msg.sender?.name}
                              </span>
                            )}
                            <p>{msg.message}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                {/* Message input */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-100 dark:border-slate-805 bg-slate-50/50 dark:bg-slate-950/25 flex gap-2">
                  <input
                    type="text"
                    placeholder="Type study message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-grow px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
                    required
                  />
                  <button type="submit" className="p-3 bg-primary-600 hover:bg-primary-750 text-white rounded-2xl cursor-pointer">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {/* Right 1/3 column: Members & Shared Notes details */}
              <div className="md:col-span-1 p-4 overflow-y-auto space-y-5 h-full">
                
                {/* Members list */}
                <div className="space-y-2.5">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Members</h4>
                  <div className="space-y-1.5">
                    {activeDetails?.members?.map((m) => (
                      <div key={m._id} className="flex items-center space-x-2.5 p-2 bg-slate-50/50 dark:bg-slate-950/40 rounded-xl">
                        <div className="w-7 h-7 bg-white dark:bg-slate-850 rounded-lg flex items-center justify-center text-xs shadow-sm">
                          {getAvatarEmoji(m.avatar)}
                        </div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{m.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Shared Notes dashboard */}
                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-805">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center space-x-1">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Shared Notebook</span>
                  </h4>

                  {/* Share note form trigger */}
                  <div className="space-y-2">
                    <select
                      value={selectedNoteId}
                      onChange={(e) => setSelectedNoteId(e.target.value)}
                      className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] focus:outline-none font-bold"
                    >
                      <option value="">-- Choose note to share --</option>
                      {myNotes.map((note) => (
                        <option key={note._id} value={note._id}>{note.title}</option>
                      ))}
                    </select>

                    <button
                      onClick={handleShareNote}
                      disabled={!selectedNoteId}
                      className="w-full py-2 bg-primary-600 hover:bg-primary-750 text-white font-bold rounded-xl text-[10px] transition-colors flex items-center justify-center space-x-1 cursor-pointer disabled:opacity-50"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share in Group</span>
                    </button>
                  </div>

                  {/* List shared notes cards */}
                  <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                    {activeDetails?.sharedNotes?.map((note) => (
                      <div key={note._id} className="p-3 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/50 dark:border-slate-805 rounded-xl">
                        <h5 className="font-extrabold text-[11px] text-slate-855 dark:text-slate-105 truncate">{note.title}</h5>
                        <p className="text-[8px] text-slate-400 font-bold uppercase">{note.subject}</p>
                      </div>
                    ))}
                    {(!activeDetails?.sharedNotes || activeDetails.sharedNotes.length === 0) && (
                      <p className="text-[9px] text-slate-400 italic text-center py-2">No notes shared yet.</p>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupStudy;
