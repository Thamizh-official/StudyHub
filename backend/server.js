require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const connectDB = async () => {
  const conn = require('./config/db');
  await conn();
};

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(helmet());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Configure CORS
const corsOptions = {
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// HTTP Request Logger
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

const { protect } = require('./middleware/auth');

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/study-sessions', protect, require('./routes/studySessions'));
app.use('/api/assignments', protect, require('./routes/assignments'));
app.use('/api/timetable', protect, require('./routes/timetable'));
app.use('/api/notes', protect, require('./routes/notes'));
app.use('/api/pdf', protect, require('./routes/pdf'));
app.use('/api/goals', protect, require('./routes/goals'));
app.use('/api/pomodoro', protect, require('./routes/pomodoro'));
app.use('/api/exams', protect, require('./routes/exams'));
app.use('/api/attendance', protect, require('./routes/attendance'));
app.use('/api/marks', protect, require('./routes/marks'));
app.use('/api/subject-progress', protect, require('./routes/subjectProgress'));
app.use('/api/ai', protect, require('./routes/ai'));
app.use('/api/quizzes', protect, require('./routes/quizzes'));
app.use('/api/flashcards', protect, require('./routes/flashcards'));
app.use('/api/notifications', protect, require('./routes/notifications'));
app.use('/api/streak', protect, require('./routes/streaks'));
app.use('/api/groups', protect, require('./routes/groups'));
app.use('/api/careers', protect, require('./routes/careers'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'StudyHub Backend API is running smoothly',
    timestamp: new Date(),
  });
});

// 404 Route handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: 'Resource Not Found',
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Configure Socket.io server connection relay
const socketio = require('socket.io');
const io = socketio(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  socket.on('joinGroup', ({ groupId }) => {
    socket.join(groupId);
  });

  socket.on('sendMessage', ({ groupId, sender, message, createdAt }) => {
    socket.to(groupId).emit('message', {
      groupId,
      sender,
      message,
      createdAt,
    });
  });
});

// Configure background scheduled node-cron checks for notifications
const cron = require('node-cron');
const User = require('./models/User');
const { checkNotificationsForUser } = require('./controllers/notificationController');

cron.schedule('*/10 * * * *', async () => {
  try {
    console.log('Running background study notification alerts sync...');
    const users = await User.find({});
    for (const u of users) {
      await checkNotificationsForUser(u._id);
    }
  } catch (err) {
    console.error('Error in scheduled notifications cron:', err);
  }
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
