import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ArrowRight, CheckCircle, Target, Users, BookOpen } from 'lucide-react';

const Home = () => {
  const features = [
    {
      icon: <Target className="h-6 w-6 text-primary-500" />,
      title: 'Session Tracker',
      description: 'Log and monitor your study sessions, subjects, and study duration to keep track of your focus time.'
    },
    {
      icon: <Users className="h-6 w-6 text-indigo-500" />,
      title: 'Group Challenges',
      description: 'Join study rooms with classmates or peers to keep each other motivated in real-time sessions.'
    },
    {
      icon: <BookOpen className="h-6 w-6 text-purple-500" />,
      title: 'Smart Analytics',
      description: 'Visualize your weekly study hours and subject distribution to optimize your academic productivity.'
    }
  ];

  return (
    <div className="space-y-16 py-4">
      {/* Hero Section */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-primary-900/10 via-indigo-900/5 to-slate-900/0 dark:from-primary-950/40 dark:via-indigo-950/20 dark:to-slate-950/0 border border-slate-200/50 dark:border-slate-800/40 p-8 sm:p-12 md:p-16 text-center max-w-5xl mx-auto shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary-500/10 via-transparent to-transparent opacity-50 dark:opacity-30 pointer-events-none" />
        
        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <span className="inline-flex items-center space-x-2 bg-primary-100/60 dark:bg-primary-950/50 border border-primary-200/30 dark:border-primary-800/30 text-primary-700 dark:text-primary-300 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
            <GraduationCap className="h-4 w-4" />
            <span>Empowering Student Success</span>
          </span>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-tight">
            Elevate Your Study Routine with{' '}
            <span className="bg-gradient-to-r from-primary-600 via-indigo-500 to-violet-600 bg-clip-text text-transparent">
              StudyHub
            </span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-slate-600 dark:text-slate-350 max-w-2xl mx-auto leading-relaxed">
            Organize study sessions, collaborate with friends, and measure your academic growth with our fully optimized tracker.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-semibold flex items-center justify-center space-x-2 shadow-lg shadow-primary-500/20 hover:shadow-primary-500/30 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Get Started Free</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-semibold flex items-center justify-center transition-all duration-300"
            >
              Learn More
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="space-y-12 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold tracking-tight">Everything You Need to Excel</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Powerful features built to fit your academic lifecycle and improve daily discipline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, idx) => (
            <div
              key={idx}
              className="p-6 md:p-8 rounded-3xl bg-white dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/50 hover:border-primary-500/30 dark:hover:border-primary-500/30 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
            >
              <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-2xl w-fit group-hover:scale-110 transition-transform duration-300 border border-slate-100 dark:border-slate-800">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold mt-6 mb-3 group-hover:text-primary-500 transition-colors duration-200">
                {feature.title}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive CTA Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-primary-600 to-indigo-600 text-white p-8 sm:p-12 relative overflow-hidden max-w-5xl mx-auto shadow-lg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-white/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 text-center md:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold">Ready to boost your study efficiency?</h2>
            <p className="text-primary-100 max-w-lg">
              Create an account or start tracking your hours offline. Supports service workers for complete functionality offline.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="w-full md:w-auto px-8 py-4 bg-white text-primary-700 hover:bg-slate-50 font-bold rounded-2xl text-center shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
          >
            Go to App Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
