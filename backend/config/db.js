import mongoose from 'mongoose';

const PLACEHOLDER_TOKENS = ['<db_password>', '<password>', 'your_mongodb_uri'];
let listenersAttached = false;

export const getDatabaseStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI?.trim();

  if (!listenersAttached) {
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected.');
    });
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB runtime error:', err.message);
    });
    listenersAttached = true;
  }

  if (!uri) {
    console.warn('MongoDB URI not set. Starting server without database connection.');
    return false;
  }

  if (PLACEHOLDER_TOKENS.some((token) => uri.includes(token))) {
    console.warn(
      'MongoDB URI contains a placeholder password. Update backend/.env locally to enable database connection.'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    return false;
  }
};
