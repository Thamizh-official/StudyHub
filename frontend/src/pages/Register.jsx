import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User as UserIcon, Mail, Lock, AlertCircle, Sparkles } from 'lucide-react';

const Register = () => {
  const { register, error, setError, user } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('avatar-1.png');
  const [formValidation, setFormValidation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const avatars = [
    { id: 'avatar-1.png', label: '🎓' },
    { id: 'avatar-2.png', label: '💻' },
    { id: 'avatar-3.png', label: '🚀' },
    { id: 'avatar-4.png', label: '🎨' },
    { id: 'avatar-5.png', label: '⚡' },
  ];

  // Redirect if logged in
  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    }
    setError(null);
  }, [user, navigate, setError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormValidation('');
    setError(null);

    if (!name || !email || !password) {
      setFormValidation('All fields are required.');
      return;
    }

    if (password.length < 6) {
      setFormValidation('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const success = await register(name, email, password, selectedAvatar);
    setSubmitting(false);

    if (success) {
      navigate('/dashboard', { replace: true });
    }
  };

  return (
    <div className="max-w-md w-full mx-auto py-12 px-4 sm:px-6">
      <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Create Account
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Join StudyHub and level up your discipline
          </p>
        </div>

        {/* Display validation or auth error */}
        {(formValidation || error) && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{formValidation || error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Your Name
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <UserIcon className="h-4.5 w-4.5" />
              </span>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Mail className="h-4.5 w-4.5" />
              </span>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Lock className="h-4.5 w-4.5" />
              </span>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••• (min 6 characters)"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
            </div>
          </div>

          {/* Avatar Selection */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              Choose Avatar Profile Icon
            </span>
            <div className="flex items-center justify-between gap-2.5 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
              {avatars.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setSelectedAvatar(av.id)}
                  className={`w-11 h-11 rounded-xl text-xl flex items-center justify-center border transition-all duration-200 hover:scale-105 cursor-pointer ${
                    selectedAvatar === av.id
                      ? 'border-primary-500 bg-primary-500/10 scale-105 shadow-sm'
                      : 'border-transparent bg-white dark:bg-slate-900 text-slate-400'
                  }`}
                >
                  {av.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-50"
          >
            {submitting ? (
              <div className="animate-spin rounded-full h-4.5 w-4.5 border-b-2 border-white"></div>
            ) : (
              <>
                <Sparkles className="h-4.5 w-4.5" />
                <span>Get Started</span>
              </>
            )}
          </button>
        </form>

        <div className="pt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          <span>Already have an account? </span>
          <Link to="/login" className="font-semibold text-primary-600 dark:text-primary-400 hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
