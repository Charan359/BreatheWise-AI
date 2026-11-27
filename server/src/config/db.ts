import mongoose from 'mongoose';
import dns from 'dns';

/**
 * Use Google Public DNS resolver to bypass ISP DNS that may block
 * MongoDB Atlas SRV / TXT record lookups.
 */
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

/**
 * Connects to MongoDB if MONGODB_URI is provided.
 * The application gracefully operates in demonstration mode
 * without requiring a live MongoDB instance.
 */
export const connectDatabase = async (): Promise<void> => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    console.info('[DB] MONGODB_URI not configured. Running in demonstration mode (in-memory).');
    return;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
    });
    console.info('[DB] Connected to MongoDB Atlas successfully.');
  } catch (error) {
    console.warn('[DB] MongoDB connection unavailable. Continuing in demonstration mode (in-memory).', error);
  }
};
