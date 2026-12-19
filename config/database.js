import mongoose from 'mongoose';
let connecting;
export function validateUri(uri) {
  if (!uri || !/^mongodb(?:\+srv)?:\/\/[^\s]+$/.test(uri)) throw new Error('Set MONGODB_URI in .env or your hosting environment to a valid MongoDB connection string.');
  return uri;
}
export async function connectDatabase(uri) {
  validateUri(uri);
  if (mongoose.connection.readyState === 1) return;
  connecting ??= mongoose.connect(uri, {serverSelectionTimeoutMS: 5000, maxPoolSize: 10}).catch(() => {
    throw new Error('MongoDB connection failed. Check MONGODB_URI, database user permissions and network access.');
  }).finally(() => { connecting = undefined; });
  await connecting;
}
export const databaseReady = () => mongoose.connection.readyState === 1;
export const disconnectDatabase = () => mongoose.disconnect();
mongoose.connection.on('disconnected', () => console.warn('Kaisha Letter: MongoDB disconnected.'));
mongoose.connection.on('error', () => console.warn('Kaisha Letter: MongoDB connection error.'));
