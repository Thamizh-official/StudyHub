import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Flame, Award, Trophy, Zap, AlertCircle, Shield,
  Lock, CheckCircle2, Star, User
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api/streak';

const StudyStreak = () => {
  const { token, user } = useAuth();

  const [streakData, setStreakData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Fetch Streak and Leaderboard details
  const fetchStreakAndLeaderboard = async () => {
    try {
      setLoading(true);
      const [resStreak, resLeaderboard] = await Promise.all([
        fetch(API_URL, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/leaderboard`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (resStreak.ok) {
        const json = await resStreak.ok ? await resStreak.json() : {};
        setStreakData(json.data);
      }
      if (resLeaderboard.ok) {
        const json = await resLeaderboard.json();
        setLeaderboard(json.data || []);
      }

      setIsOfflineMode(false);
      setError(null);
    } catch (err) {
      console.warn('API is unreachable. Checking local storage cache.', err);
      // Fallback
      const storedStreak = localStorage.getItem('studyhub-mock-streak');
      const storedLeader = localStorage.getItem('studyhub-mock-leaderboard');

      if (storedStreak) {
        setStreakData(JSON.parse(storedStreak));
      } else {
        const initialMock = {
          currentStreak: 8,
          longestStreak: 12,
          points: 120,
          badges: ['welcome-badge', '7-day-streak', 'century-club'],
        };
        setStreakData(initialMock);
        localStorage.setItem('studyhub-mock-streak', JSON.stringify(initialMock));
      }

      if (storedLeader) {
        setLeaderboard(JSON.parse(storedLeader));
      } else {
        const initialMockLeader = [
          {
            user: { name: 'Sarah Connor', avatar: 'avatar-1.png' },
            points: 240,
            currentStreak: 15,
          },
          {
            user: { name: 'tamil', avatar: 'avatar-3.png' },
            points: 120,
            currentStreak: 8,
          },
          {
            user: { name: 'John Doe', avatar: 'avatar-2.png' },
            points: 90,
            currentStreak: 6,
          },
        ];
        setLeaderboard(initialMockLeader);
        localStorage.setItem('studyhub-mock-leaderboard', JSON.stringify(initialMockLeader));
      }

      setIsOfflineMode(true);
      setError('Database is offline. Loading cached study leaderboards.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStreakAndLeaderboard();
    }
  }, [token]);

  const allBadges = [
    {
      id: 'welcome-badge',
      title: 'First Step',
      description: 'Log into StudyHub and kick off your study ledger.',
      color: 'from-blue-500 to-teal-500 text-blue-500',
      icon: <Award className="h-8 w-8" />,
    },
    {
      id: '7-day-streak',
      title: '7-Day Warrior',
      description: 'Maintain a consecutive study streak for 7 days.',
      color: 'from-orange-500 to-amber-500 text-orange-500',
      icon: <Flame className="h-8 w-8" />,
    },
    {
      id: '30-day-streak',
      title: '30-Day Legend',
      description: 'Maintain a consecutive study streak for 30 days.',
      color: 'from-indigo-650 to-purple-650 text-indigo-600',
      icon: <Trophy className="h-8 w-8" />,
    },
    {
      id: 'century-club',
      title: 'Century Club',
      description: 'Earn 100 study points inside your account.',
      color: 'from-rose-500 to-pink-500 text-rose-500',
      icon: <Zap className="h-8 w-8" />,
    },
  ];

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
    <div className="space-y-8 py-2">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-primary-600/10 to-indigo-650/5 p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/50 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-primary-600 dark:bg-primary-500 rounded-2xl text-white">
            <Trophy className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Study Streak & Rewards</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Gamify your learning! Review daily, accumulate study points, and win milestone badges.</p>
          </div>
        </div>

        {isOfflineMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 rounded-full text-xs font-bold text-center self-start sm:self-center">
            Local Fallback Active
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm animate-pulse">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
          <p className="mt-4 text-slate-550 text-sm">Compiling streak leaderboards...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Flame Counter Details Column 1 & 2 */}
          <div className="lg:col-span-2 space-y-6">
            {/* Flame counter card */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-sm flex flex-col sm:flex-row items-center justify-around gap-6">
              
              {/* Pulsing flame animation */}
              <div className="relative flex items-center justify-center w-28 h-28 bg-orange-500/10 rounded-full border border-orange-500/20 shadow-inner">
                <Flame className="h-16 w-16 text-orange-500 fill-current animate-bounce" style={{ animationDuration: '2s' }} />
                <span className="absolute bottom-1 bg-orange-500 text-white font-extrabold text-[9px] px-2 py-0.5 rounded-full shadow-sm animate-pulse">
                  ACTIVE
                </span>
              </div>

              {/* Streak parameters */}
              <div className="text-center sm:text-left space-y-4">
                <div className="space-y-1">
                  <h3 className="text-2xl font-extrabold text-slate-850 dark:text-slate-105">
                    {streakData?.currentStreak || 0} Day Streak
                  </h3>
                  <p className="text-xs text-slate-450 dark:text-slate-500 font-semibold">
                    Longest Streak: {streakData?.longestStreak || 0} days &bull; Points: {streakData?.points || 0} pts
                  </p>
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-3">
                  <div className="px-3.5 py-1.5 bg-primary-50 dark:bg-primary-950/20 border border-primary-500/10 rounded-xl text-xs font-bold text-primary-600 dark:text-primary-400 flex items-center space-x-1">
                    <Zap className="h-4 w-4 text-amber-500 fill-current" />
                    <span>+10 Points Daily</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Badges showcase grid */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-6 rounded-3xl shadow-sm space-y-5">
              <h2 className="text-base font-bold flex items-center space-x-2">
                <Award className="h-5 w-5 text-indigo-500" />
                <span>Rewards Showcase Deck</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {allBadges.map((badge) => {
                  const isEarned = streakData?.badges?.includes(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`p-4 border rounded-2.5xl flex items-start gap-4 transition-all duration-300 ${
                        isEarned
                          ? 'bg-gradient-to-br from-white to-slate-50/20 dark:from-slate-900 dark:to-slate-950 border-slate-250/20 hover:border-slate-350 dark:hover:border-slate-700 shadow-sm'
                          : 'bg-slate-50/40 dark:bg-slate-950/10 border-slate-200/30 opacity-60 select-none'
                      }`}
                    >
                      {/* Badge icon container */}
                      <div className={`p-3 rounded-2xl shrink-0 ${
                        isEarned
                          ? `bg-gradient-to-br ${badge.color.split(' ')[0]} ${badge.color.split(' ')[1]} text-white shadow-md`
                          : 'bg-slate-200 dark:bg-slate-850 text-slate-400'
                      }`}>
                        {badge.icon}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-1.5">
                          <h4 className="font-extrabold text-xs text-slate-855 dark:text-slate-100">
                            {badge.title}
                          </h4>
                          {isEarned ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500/10 shrink-0" />
                          ) : (
                            <Lock className="h-3 w-3 text-slate-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-455 leading-relaxed">
                          {badge.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Scoreboard Leaderboard Column 3 */}
          <div className="lg:col-span-1 p-6 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-md space-y-5">
            <h2 className="text-base font-bold flex items-center space-x-2">
              <Shield className="h-5 w-5 text-primary-500" />
              <span>Leaderboard Scoreboard</span>
            </h2>

            {leaderboard.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-6">No leaderboard logs calculated.</p>
            ) : (
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                {leaderboard.map((item, idx) => {
                  const rank = idx + 1;
                  const isCurrentUser = item.user?._id === user?.id || item.user?.name === user?.name;
                  
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl flex items-center justify-between border transition-all ${
                        isCurrentUser
                          ? 'border-primary-500 bg-primary-50/5'
                          : 'border-slate-100 dark:border-slate-850 hover:border-slate-200 dark:hover:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center space-x-3.5">
                        {/* Rank placement */}
                        <span className={`text-xs font-extrabold w-6 h-6 flex items-center justify-center rounded-full shrink-0 ${
                          rank === 1
                            ? 'bg-amber-500 text-white shadow-sm'
                            : rank === 2
                            ? 'bg-slate-300 text-slate-800 shadow-sm'
                            : rank === 3
                            ? 'bg-orange-400 text-white shadow-sm'
                            : 'text-slate-400'
                        }`}>
                          {rank}
                        </span>

                        <div className="w-8 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center text-base shadow-sm shrink-0">
                          {item.user?.avatar ? getAvatarEmoji(item.user.avatar) : '👤'}
                        </div>

                        <div>
                          <h4 className="font-extrabold text-xs text-slate-855 dark:text-slate-150 max-w-[100px] truncate leading-tight">
                            {item.user?.name || 'Anonymous'}
                          </h4>
                          <p className="text-[8px] text-slate-400 font-bold mt-0.5">
                            Streak: {item.currentStreak || 0}d
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-extrabold text-primary-600 dark:text-primary-400">
                          {item.points || 0} <span className="text-[8px] text-slate-400 font-bold uppercase">pts</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

export default StudyStreak;
