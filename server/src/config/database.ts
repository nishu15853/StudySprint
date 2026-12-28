import mongoose from 'mongoose';

export type DatabaseStatusLabel = 'connected' | 'connecting' | 'disconnecting' | 'disconnected';

const READY_STATE_LABELS: Record<number, DatabaseStatusLabel> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export interface DatabaseHealth {
  status: DatabaseStatusLabel;
  readyState: number;
}

export function getDatabaseHealth(): DatabaseHealth {
  const readyState = mongoose.connection.readyState;
  return {
    status: READY_STATE_LABELS[readyState] ?? 'disconnected',
    readyState,
  };
}

export async function connectDatabase(mongoUri: string): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', () => {
    console.error('[StudySprint DB] MongoDB connection error occurred.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[StudySprint DB] MongoDB disconnected.');
  });

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
    autoIndex: true,
  });

  console.log('[StudySprint DB] MongoDB connection established.');
  return conn;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[StudySprint DB] MongoDB connection closed cleanly.');
  }
}
