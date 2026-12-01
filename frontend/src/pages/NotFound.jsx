import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="text-center py-20 max-w-md mx-auto space-y-6">
      <h1 className="text-7xl font-extrabold bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent">
        404
      </h1>
      <h2 className="text-2xl font-bold">Page Not Found</h2>
      <p className="text-slate-500 dark:text-slate-400">
        Oops! The page you are looking for doesn't exist or has been moved. Let's get you back on track.
      </p>
      <div className="pt-4">
        <Link
          to="/"
          className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-semibold rounded-2xl shadow-md transition-all duration-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
