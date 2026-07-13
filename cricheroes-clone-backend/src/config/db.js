const mongoose = require('mongoose');

/**
 * Establishes the Mongoose connection to MongoDB.
 * Retries are left to the process manager (PM2 / nodemon) on hard failure,
 * but we log clearly so the failure is obvious in development.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('[db] MONGODB_URI is not set in the environment.');
    process.exit(1);
  }

  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(uri, {
      // Mongoose 8 no longer needs useNewUrlParser/useUnifiedTopology,
      // they are the default behavior.
    });
    console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error(`[db] MongoDB connection error: ${err.message}`);
    process.exit(1);
  }

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[db] MongoDB runtime error: ${err.message}`);
  });
};

module.exports = connectDB;
