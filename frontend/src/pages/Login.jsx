import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, Eye, EyeOff, AlertCircle, LogIn } from 'lucide-react';

const Login = () => {
  const { login, error, setError, user } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formValidation, setFormValidation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // Redirect if already logged in
  const from = location.state?.from?.pathname || '/dashboard';
  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
    // Clear errors when entering page
    setError(null);
  }, [user, navigate, from, setError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormValidation('');
    setError(null);

    if (!email || !password) {
      setFormValidation('All fields are required.');
      return;
    }

    if (password.length < 6) {
      setFormValidation('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const success = await login(email, password);
    setSubmitting(false);

    if (success) {
      navigate(from, { replace: true });
    }
  };

  return (
    <div className="max-w-md w-full mx-auto py-12 px-4 sm:px-6">
      <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 to-indigo-600 dark:from-primary-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Welcome Back
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Sign in to track your learning journey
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
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
              >
                Forgot?
              </Link>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                <Lock className="h-4.5 w-4.5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 rounded-xl transition-all duration-300 text-sm focus:outline-none text-slate-800 dark:text-slate-100"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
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
                <LogIn className="h-4.5 w-4.5" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        <div className="pt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          <span>Don't have an account? </span>
          <Link to="/register" className="font-semibold text-primary-600 dark:text-primary-400 hover:underline">
            Sign Up
          </Link>
        </div>

        {/* Tip for testing offline prototype */}
        <div className="mt-4 p-3 bg-slate-100 dark:bg-slate-950 rounded-xl text-[11px] text-slate-500 dark:text-slate-450 border border-slate-200/55 dark:border-slate-850/50">
          <p className="font-semibold text-slate-700 dark:text-slate-350">💡 Sandbox/Offline Test Credentials:</p>
          <ul className="list-disc pl-4 mt-1 space-y-0.5">
            <li>Email: <code className="bg-slate-200/60 dark:bg-slate-800 px-1 rounded">demo@studyhub.com</code></li>
            <li>Password: <code className="bg-slate-200/60 dark:bg-slate-800 px-1 rounded">password</code></li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Login;
