# 🎓 StudyHub — Full-Stack Student Learning Management Platform

**StudyHub** is a full-stack **MERN + Socket.IO** academic workspace uniting 18 student productivity modules—from real-time group study rooms and PDF libraries to AI-assisted Q&A, exam countdowns, attendance tracking, and GPA analytics.

![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.19-000000?style=flat-square&logo=express)
![React](https://img.shields.io/badge/React-19_+_Vite_8-61DAFB?style=flat-square&logo=react&logoColor=black)
![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO_4-010101?style=flat-square&logo=socket.io)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

---

## ✨ Platform Modules (`frontend/src/pages/modules/`)

- **AI & Study Acceleration:** `AiStudyAssistant` (note-context chat powered by Anthropic Claude API with local heuristic fallback), `AiFlashcards`, `AiQuizGenerator`
- **Academic Tracking:** `AttendanceTracker`, `MarksGpaCalculator`, `ExamCountdown`, `AssignmentReminder`, `SubjectProgress`, `StudyTimetable`, `SmartCalendar`
- **Content & Focus:** `NotesManager`, `PdfLibrary` (with `multer` file uploads under `backend/uploads/` and `jspdf` export), `PomodoroTimer`, `StudyGoals`, `StudyStreak`
- **Collaboration & Career:** `GroupStudy` (live group rooms via Socket.IO `joinGroup` / `sendMessage`), `SmartNotifications` (10-minute `node-cron` background checks), `CareerHub`

---

## 🗂️ Monorepo Structure

```text
StudyHub/
├── backend/
│   ├── config/db.js            # Mongoose MongoDB connection
│   ├── controllers/            # 19 Express route controllers
│   ├── middleware/auth.js      # JWT `protect` route guard
│   ├── models/                 # 21 Mongoose schemas (User, Note, Pdf, Group, Quiz, etc.)
│   ├── routes/                 # 19 protected REST API route modules + /api/health
│   ├── uploads/                # Uploaded PDFs and study assets
│   ├── .env.example            # Environment variable template
│   ├── package.json            # Backend scripts (`start`, `dev`)
│   └── server.js               # Express, Helmet, CORS, Socket.IO & node-cron server
├── frontend/
│   ├── public/                 # PWA icons & static assets
│   ├── src/
│   │   ├── components/         # Layout, Navbar, Sidebar, ProtectedRoute, ThemeToggler
│   │   ├── context/            # AuthContext & ThemeContext
│   │   ├── pages/              # Auth pages, Dashboard, Home & 18 feature modules
│   │   └── App.jsx             # Router & shell
│   ├── vite.config.js          # Vite + Tailwind + vite-plugin-pwa config
│   └── package.json            # Frontend scripts (`dev`, `build`, `lint`, `preview`)
├── setup_and_run.bat           # Full Windows auto-installer, shortcut creator & launcher
└── start_studyhub.bat / run.bat
```

---

## 🔐 Environment Variables

Copy `backend/.env.example` to `backend/.env` before starting the backend:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/studyhub
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_SECRET=yoursecretkeyhere
JWT_EXPIRE=30d
```

- **Optional AI Key:** Set `ANTHROPIC_API_KEY` in `backend/.env` to enable live Claude (`claude-3-5-sonnet-20241022`) responses in `aiController.js`. When unset or offline, the backend seamlessly falls back to its built-in study advisor responses.

---

## 🚀 Setup & Running

### Prerequisites
- **Node.js** (v18+ / v20+)
- **MongoDB** running locally (`mongodb://localhost:27017/studyhub`) or a remote MongoDB Atlas URI

### Manual Setup (Backend + Frontend)

**1. Start the Backend (`http://localhost:5000`):**

```bash
cd backend
npm install
# Create .env from .env.example and set JWT_SECRET
npm run dev       # Development with nodemon (or `npm start` for production)
```

**2. Start the Frontend (`http://localhost:5173`):**

```bash
cd frontend
npm install
npm run dev
```

Frontend utility scripts in `frontend/package.json`:

```bash
npm run build     # Build production PWA bundle
npm run lint      # Lint with oxlint
npm run preview   # Preview production build
```

### Windows One-Click Setup & Launch

Double-click **`setup_and_run.bat`**. It starts the `MongoDB` service (if available), verifies/installs `node_modules` in both `backend/` and `frontend/`, launches both dev servers, and opens `http://localhost:5173`.
