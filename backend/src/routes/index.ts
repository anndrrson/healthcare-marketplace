import { Router } from 'express';
import doctorRoutes from './doctorRoutes.js';
import availabilityRoutes from './availabilityRoutes.js';
import bookingRoutes from './bookingRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import countriesRoutes from './countries.js';
import crowdsourceRoutes from './crowdsourceRoutes.js';
import symptomRoutes from './symptomRoutes.js';
import urgentRequestRoutes from './urgentRequestRoutes.js';
import invoiceRoutes from './invoiceRoutes.js';
import factoringRoutes from './factoringRoutes.js';
import cronRoutes from './cronRoutes.js';
import { healthCheck as dbHealthCheck } from '../config/database.js';
import { redisHealthCheck } from '../config/redis.js';

const router = Router();

// Health check endpoint
router.get('/health', async (_req, res) => {
  const [dbHealthy, redisHealthy] = await Promise.all([
    dbHealthCheck(),
    redisHealthCheck(),
  ]);

  const status = dbHealthy && redisHealthy ? 'healthy' : 'unhealthy';
  const statusCode = status === 'healthy' ? 200 : 503;

  res.status(statusCode).json({
    status,
    timestamp: new Date().toISOString(),
    services: {
      database: dbHealthy ? 'healthy' : 'unhealthy',
      redis: redisHealthy ? 'healthy' : 'unhealthy',
    },
  });
});

// API routes
router.use('/doctors', doctorRoutes);
router.use('/availability', availabilityRoutes);
router.use('/bookings', bookingRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/countries', countriesRoutes);
router.use('/crowdsource', crowdsourceRoutes);
router.use('/symptoms', symptomRoutes);
router.use('/urgent', urgentRequestRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/factoring', factoringRoutes);
router.use('/cron', cronRoutes);

export default router;
