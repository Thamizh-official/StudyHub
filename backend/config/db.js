const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/studyhub');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database Connection Error: ${error.message}`);
    console.warn(`[WARNING] MongoDB is not running on this PC. Please start MongoDB on port 27017! Server will continue running without database functionality.`);
  }
};

module.exports = connectDB;
