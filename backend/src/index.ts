import app from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { closePool } from './config/database.js';

const PORT = config.port;

async function startServer() {
  try {
    // Connect to Redis
    await connectRedis();
    logger.info('Connected to Redis');

    // Start HTTP server
    const server = app.listen(PORT, () => {
      logger.info({ port: PORT, env: config.env }, 'Server started');
      console.log(`
╔══════════════════════════════════════════════════════╗
║                                                      ║
║   🏥 Healthcare Marketplace API                      ║
║                                                      ║
║   Running at: http://localhost:${PORT}                 ║
║   Environment: ${config.env.padEnd(12)}                       ║
║                                                      ║
║   Endpoints:                                         ║
║   • GET  /api/health         - Health check          ║
║   • GET  /api/doctors/search - Search doctors        ║
║   • GET  /api/doctors/:id    - Get doctor profile    ║
║   • POST /api/bookings       - Create booking        ║
║   • GET  /api/analytics/dashboard - Admin dashboard  ║
║                                                      ║
╚══════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info({ signal }, 'Received shutdown signal');

      server.close(async () => {
        logger.info('HTTP server closed');

        try {
          await disconnectRedis();
          await closePool();
          logger.info('All connections closed');
          process.exit(0);
        } catch (error) {
          logger.error({ err: error }, 'Error during shutdown');
          process.exit(1);
        }
      });

      // Force shutdown after 30 seconds
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
}

startServer();
