import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';

// Public Layout & Pages
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';

// Protected Route Guard & Layout
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import Dashboard from './pages/Dashboard';

// Module Pages
import AssignmentReminder from './pages/modules/AssignmentReminder';
import StudyTimetable from './pages/modules/StudyTimetable';
import NotesManager from './pages/modules/NotesManager';
import PdfLibrary from './pages/modules/PdfLibrary';
import StudyGoals from './pages/modules/StudyGoals';
import PomodoroTimer from './pages/modules/PomodoroTimer';
import ExamCountdown from './pages/modules/ExamCountdown';
import AttendanceTracker from './pages/modules/AttendanceTracker';
import MarksGpaCalculator from './pages/modules/MarksGpaCalculator';
import SubjectProgress from './pages/modules/SubjectProgress';
import AiStudyAssistant from './pages/modules/AiStudyAssistant';
import AiQuizGenerator from './pages/modules/AiQuizGenerator';
import AiFlashcards from './pages/modules/AiFlashcards';
import SmartNotifications from './pages/modules/SmartNotifications';
import SmartCalendar from './pages/modules/SmartCalendar';
import StudyStreak from './pages/modules/StudyStreak';
import GroupStudy from './pages/modules/GroupStudy';
import CareerHub from './pages/modules/CareerHub';

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Toaster position="top-right" reverseOrder={false} />
        <Router>
          <Routes>
            {/* Public Layout Routes */}
            <Route
              path="/"
              element={
                <Layout>
                  <Home />
                </Layout>
              }
            />
            <Route
              path="/login"
              element={
                <Layout>
                  <Login />
                </Layout>
              }
            />
            <Route
              path="/register"
              element={
                <Layout>
                  <Register />
                </Layout>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <Layout>
                  <ForgotPassword />
                </Layout>
              }
            />
            <Route
              path="/reset-password"
              element={
                <Layout>
                  <ResetPassword />
                </Layout>
              }
            />

            {/* Authenticated Workspace Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="assignments" element={<AssignmentReminder />} />
              <Route path="timetable" element={<StudyTimetable />} />
              <Route path="notes" element={<NotesManager />} />
              <Route path="pdf-library" element={<PdfLibrary />} />
              <Route path="goals" element={<StudyGoals />} />
              <Route path="pomodoro" element={<PomodoroTimer />} />
              <Route path="countdown" element={<ExamCountdown />} />
              <Route path="attendance" element={<AttendanceTracker />} />
              <Route path="gpa" element={<MarksGpaCalculator />} />
              <Route path="progress" element={<SubjectProgress />} />
              <Route path="ai-assistant" element={<AiStudyAssistant />} />
              <Route path="ai-quizzes" element={<AiQuizGenerator />} />
              <Route path="ai-flashcards" element={<AiFlashcards />} />
              <Route path="notifications" element={<SmartNotifications />} />
              <Route path="calendar" element={<SmartCalendar />} />
              <Route path="streak" element={<StudyStreak />} />
              <Route path="group-study" element={<GroupStudy />} />
              <Route path="career-hub" element={<CareerHub />} />
            </Route>

            {/* Fallback Public layout */}
            <Route
              path="*"
              element={
                <Layout>
                  <NotFound />
                </Layout>
              }
            />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
