/**
 * Crowdsource Routes
 * Public endpoints for user-reported availability data
 */

import { Router } from 'express';
import { crowdsourceController } from '../controllers/crowdsourceController.js';

const router = Router();

// Public routes - no auth required
// Users can report availability after calling a doctor
router.post('/report', (req, res, next) => {
  crowdsourceController.submitReport(req, res).catch(next);
});

// Get freshness/confidence data for a doctor
router.get('/doctor/:doctorId/freshness', (req, res, next) => {
  crowdsourceController.getDoctorFreshness(req, res).catch(next);
});

// Get recent reports and stats for a doctor
router.get('/doctor/:doctorId/reports', (req, res, next) => {
  crowdsourceController.getDoctorReports(req, res).catch(next);
});

// Leaderboard of top contributors
router.get('/leaderboard', (req, res, next) => {
  crowdsourceController.getLeaderboard(req, res).catch(next);
});

export default router;
