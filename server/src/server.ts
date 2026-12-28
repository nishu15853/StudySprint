import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { getEnv } from './config/env.js';

async function bootstrap(): Promise<void> {
  let env;
  try {
    env = getEnv();
  } catch (err) {
    console.error(err instanceof Error ? err.message : 'Failed to load environment configuration.');
    process.exit(1);
  }

  try {
    await connectDatabase(env.MONGODB_URI);
  } catch {
    console.error(
      '[StudySprint DB] Could not connect to MongoDB. Check that MongoDB is running or verify MONGODB_URI in server/.env.',
    );
    process.exit(1);
  }

  const app = createApp({ env, mongoUri: env.MONGODB_URI });

  const HOST = '0.0.0.0';
  const server = app.listen(env.PORT, HOST, () => {
    console.log(
      `[StudySprint API] Listening on http://${HOST}:${env.PORT} (${env.NODE_ENV}) — allowing origin ${env.CLIENT_URL}`,
    );
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[StudySprint API] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await disconnectDatabase();
        process.exit(0);
      } catch {
        console.error('[StudySprint API] Error during shutdown.');
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void bootstrap();
