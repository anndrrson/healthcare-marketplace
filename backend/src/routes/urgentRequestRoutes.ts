/**
 * Urgent Request Routes
 * API endpoints for the urgent care request marketplace
 */

import { Router, Request, Response } from 'express';
import { urgentRequestService } from '../services/urgentRequestService.js';
import { z } from 'zod';

const router = Router();

// Validation schemas
const CreateRequestSchema = z.object({
  patient_name: z.string().min(2).max(255),
  patient_email: z.string().email().max(255),
  patient_phone: z.string().max(30).optional(),
  procedure_needed: z.string().min(2).max(255),
  procedure_category: z.string().max(100).optional(),
  specialty_needed: z.string().max(100).optional(),
  description: z.string().max(2000).optional(),
  postal_code: z.string().min(3).max(20),
  city: z.string().max(100).optional(),
  region: z.string().max(100).optional(),
  country_code: z.string().length(2).optional(),
  max_distance_miles: z.number().min(5).max(500).optional(),
  needed_within_days: z.number().min(1).max(90),
  flexible_on_location: z.boolean().optional(),
  flexible_on_provider: z.boolean().optional(),
  insurance_provider: z.string().max(255).optional(),
  willing_to_pay_cash: z.boolean().optional(),
  max_cash_price: z.number().positive().optional(),
});

const CreateProviderSchema = z.object({
  provider_name: z.string().min(2).max(255),
  provider_email: z.string().email().max(255),
  provider_phone: z.string().max(30).optional(),
  practice_name: z.string().max(255).optional(),
  practice_type: z.enum(['private_practice', 'hospital', 'imaging_center', 'surgery_center', 'clinic', 'other']).optional(),
  address_line1: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  region: z.string().max(100).optional(),
  postal_code: z.string().max(20).optional(),
  country_code: z.string().length(2).optional(),
  credential_type: z.string().max(50).optional(),
  credential_number: z.string().max(50).optional(),
  procedures: z.array(z.object({
    procedure_name: z.string().min(2).max(255),
    procedure_category: z.string().max(100).optional(),
    typical_wait_days: z.number().min(0).max(365).optional(),
    can_expedite: z.boolean().optional(),
    cash_price: z.number().positive().optional(),
  })).min(1).max(50),
});

const CreateResponseSchema = z.object({
  request_id: z.string().uuid(),
  available_date: z.string().optional(),
  available_time: z.string().optional(),
  available_within_days: z.number().min(0).max(90).optional(),
  message: z.string().max(1000).optional(),
  accepts_patient_insurance: z.boolean().optional(),
  cash_price_offered: z.number().positive().optional(),
});

// ============ PUBLIC ENDPOINTS ============

/**
 * GET /api/urgent/match
 * Auto-match doctors from existing database for a procedure
 * Enables immediate value without provider signup
 */
router.get('/match', async (req: Request, res: Response) => {
  const { procedure, postal_code, radius, needed_within_days, country_code, page, limit } = req.query;

  if (!procedure || typeof procedure !== 'string') {
    res.status(400).json({
      error: { message: 'procedure query parameter is required', code: 'MISSING_PROCEDURE' },
    });
    return;
  }

  if (!postal_code || typeof postal_code !== 'string') {
    res.status(400).json({
      error: { message: 'postal_code query parameter is required', code: 'MISSING_POSTAL_CODE' },
    });
    return;
  }

  try {
    const result = await urgentRequestService.matchDoctors({
      procedure,
      postal_code,
      radius: radius ? parseInt(radius as string, 10) : undefined,
      needed_within_days: needed_within_days ? parseInt(needed_within_days as string, 10) : undefined,
      country_code: country_code as string | undefined,
      page: page ? parseInt(page as string, 10) : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined,
    });

    res.json(result);
  } catch (error) {
    res.status(400).json({
      error: { message: error instanceof Error ? error.message : 'Failed to match doctors', code: 'MATCH_FAILED' },
    });
  }
});

/**
 * GET /api/urgent/categories
 * Get procedure categories for dropdowns
 */
router.get('/categories', async (_req: Request, res: Response) => {
  const categories = await urgentRequestService.getProcedureCategories();
  res.json({ categories });
});

/**
 * GET /api/urgent/stats
 * Get marketplace stats
 */
router.get('/stats', async (_req: Request, res: Response) => {
  const stats = await urgentRequestService.getStats();
  res.json(stats);
});

// ============ PATIENT ENDPOINTS ============

/**
 * POST /api/urgent/request
 * Create a new urgent request
 */
router.post('/request', async (req: Request, res: Response) => {
  const validation = CreateRequestSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      },
    });
    return;
  }

  const { request, token } = await urgentRequestService.createRequest(validation.data);

  res.status(201).json({
    message: 'Request created successfully',
    request: {
      id: request.id,
      procedure_needed: request.procedure_needed,
      status: request.status,
      expires_at: request.expires_at,
    },
    token, // Patient uses this to access their request
    dashboard_url: `/urgent/patient/${token}`,
  });
});

/**
 * GET /api/urgent/request/:token
 * Get request details by patient token
 */
router.get('/request/:token', async (req: Request, res: Response) => {
  const { token } = req.params;

  const request = await urgentRequestService.getRequestByToken(token);
  if (!request) {
    res.status(404).json({
      error: { message: 'Request not found', code: 'NOT_FOUND' },
    });
    return;
  }

  res.json({ request });
});

/**
 * GET /api/urgent/request/:token/responses
 * Get all responses for a request
 */
router.get('/request/:token/responses', async (req: Request, res: Response) => {
  const { token } = req.params;

  const request = await urgentRequestService.getRequestByToken(token);
  if (!request) {
    res.status(404).json({
      error: { message: 'Request not found', code: 'NOT_FOUND' },
    });
    return;
  }

  const responses = await urgentRequestService.getResponsesForRequest(request.id, token);

  res.json({ responses, request });
});

/**
 * POST /api/urgent/request/:token/select/:responseId
 * Patient selects a provider response
 */
router.post('/request/:token/select/:responseId', async (req: Request, res: Response) => {
  const { token, responseId } = req.params;

  try {
    await urgentRequestService.selectResponse(responseId, token);
    res.json({ message: 'Provider selected successfully' });
  } catch (error) {
    res.status(400).json({
      error: { message: error instanceof Error ? error.message : 'Failed to select provider', code: 'SELECT_FAILED' },
    });
  }
});

/**
 * POST /api/urgent/request/:token/cancel
 * Cancel a request
 */
router.post('/request/:token/cancel', async (req: Request, res: Response) => {
  const { token } = req.params;

  await urgentRequestService.cancelRequest(token);
  res.json({ message: 'Request cancelled' });
});

// ============ PROVIDER ENDPOINTS ============

/**
 * POST /api/urgent/provider/register
 * Register as a provider
 */
router.post('/provider/register', async (req: Request, res: Response) => {
  const validation = CreateProviderSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      },
    });
    return;
  }

  try {
    const { provider, token } = await urgentRequestService.registerProvider(validation.data);

    res.status(201).json({
      message: 'Provider registered successfully',
      provider: {
        id: provider.id,
        provider_name: provider.provider_name,
        status: provider.status,
      },
      token, // Provider uses this to access their dashboard
      dashboard_url: `/urgent/provider/${token}`,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('duplicate')) {
      res.status(409).json({
        error: { message: 'Email already registered', code: 'DUPLICATE_EMAIL' },
      });
      return;
    }
    throw error;
  }
});

/**
 * GET /api/urgent/provider/:token
 * Get provider profile
 */
router.get('/provider/:token', async (req: Request, res: Response) => {
  const { token } = req.params;

  const provider = await urgentRequestService.getProviderByToken(token);
  if (!provider) {
    res.status(404).json({
      error: { message: 'Provider not found', code: 'NOT_FOUND' },
    });
    return;
  }

  res.json({ provider });
});

/**
 * GET /api/urgent/provider/:token/requests
 * Get matching requests for provider
 */
router.get('/provider/:token/requests', async (req: Request, res: Response) => {
  const { token } = req.params;

  try {
    const requests = await urgentRequestService.getMatchingRequests(token);
    res.json({ requests });
  } catch (error) {
    res.status(404).json({
      error: { message: 'Provider not found', code: 'NOT_FOUND' },
    });
  }
});

/**
 * POST /api/urgent/provider/:token/respond
 * Provider responds to a request
 */
router.post('/provider/:token/respond', async (req: Request, res: Response) => {
  const { token } = req.params;

  const validation = CreateResponseSchema.safeParse(req.body);
  if (!validation.success) {
    res.status(400).json({
      error: {
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: validation.error.errors,
      },
    });
    return;
  }

  try {
    const response = await urgentRequestService.respondToRequest(token, validation.data);
    res.status(201).json({
      message: 'Response submitted successfully',
      response,
    });
  } catch (error) {
    res.status(400).json({
      error: { message: error instanceof Error ? error.message : 'Failed to respond', code: 'RESPOND_FAILED' },
    });
  }
});

/**
 * GET /api/urgent/provider/:token/responses
 * Get provider's past responses
 */
router.get('/provider/:token/responses', async (req: Request, res: Response) => {
  const { token } = req.params;

  try {
    const responses = await urgentRequestService.getProviderResponses(token);
    res.json({ responses });
  } catch (error) {
    res.status(404).json({
      error: { message: 'Provider not found', code: 'NOT_FOUND' },
    });
  }
});

export default router;
