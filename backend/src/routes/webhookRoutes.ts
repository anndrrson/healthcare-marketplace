/**
 * Webhook Routes
 *
 * Handles incoming webhooks from external services:
 * - Voice AI callbacks (Bland AI, Vapi)
 * - Payment notifications
 * - Other third-party integrations
 */

import { Router, Request, Response } from 'express';
import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { crowdsourceService } from '../services/crowdsourceService.js';
import crypto from 'crypto';

const router = Router();

// Generic webhook secret - used by verifyWebhookSignature when BLAND_AI_WEBHOOK_SECRET is not set
const GENERIC_WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'your-webhook-secret';

// Export for use in other webhook handlers
export { GENERIC_WEBHOOK_SECRET };

/**
 * Verify webhook signature
 */
function verifyWebhookSignature(
  payload: string,
  signature: string | undefined,
  secret: string
): boolean {
  if (!signature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

/**
 * Bland AI Webhook Handler
 * Receives call completion events from Bland AI
 */
router.post('/bland-ai', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-bland-signature'] as string;
    const blandSecret = process.env.BLAND_AI_WEBHOOK_SECRET;

    // Verify signature if secret is configured
    if (blandSecret && !verifyWebhookSignature(JSON.stringify(req.body), signature, blandSecret)) {
      logger.warn('Invalid Bland AI webhook signature');
      res.status(401).json({ error: 'Invalid signature' });
      return;
    }

    const {
      call_id,
      status,
      transcript,
      analysis,
      metadata,
      call_length,
      recording_url,
    } = req.body;

    logger.info({ call_id, status, type: metadata?.type }, 'Bland AI webhook received');

    // Store call result
    await query(
      `INSERT INTO voice_ai_calls (
        call_id, provider, status, call_type, doctor_id,
        transcript, analysis, call_length, recording_url, metadata, completed_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
      ON CONFLICT (call_id) DO UPDATE SET
        status = EXCLUDED.status,
        transcript = EXCLUDED.transcript,
        analysis = EXCLUDED.analysis,
        call_length = EXCLUDED.call_length,
        recording_url = EXCLUDED.recording_url,
        completed_at = NOW()`,
      [
        call_id,
        'bland',
        status,
        metadata?.type || 'unknown',
        metadata?.doctorId || null,
        transcript,
        JSON.stringify(analysis),
        call_length,
        recording_url,
        JSON.stringify(metadata),
      ]
    );

    // Process based on call type
    if (status === 'completed' && metadata?.type) {
      await processCompletedCall(metadata.type, metadata, analysis);
    }

    res.json({ success: true, received: call_id });
  } catch (error) {
    logger.error({ error }, 'Error processing Bland AI webhook');
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Vapi Webhook Handler
 * Receives call completion events from Vapi
 */
router.post('/vapi', async (req: Request, res: Response) => {
  try {
    const {
      message,
      call,
    } = req.body;

    // Vapi sends different message types
    const messageType = message?.type;

    logger.info({ callId: call?.id, messageType }, 'Vapi webhook received');

    if (messageType === 'end-of-call-report') {
      const { metadata, transcript, summary, analysis } = message;

      // Store call result
      await query(
        `INSERT INTO voice_ai_calls (
          call_id, provider, status, call_type, doctor_id,
          transcript, analysis, call_length, metadata, completed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        ON CONFLICT (call_id) DO UPDATE SET
          status = EXCLUDED.status,
          transcript = EXCLUDED.transcript,
          analysis = EXCLUDED.analysis,
          completed_at = NOW()`,
        [
          call?.id,
          'vapi',
          'completed',
          metadata?.type || 'unknown',
          metadata?.doctorId || null,
          transcript,
          JSON.stringify({ summary, ...analysis }),
          call?.duration,
          JSON.stringify(metadata),
        ]
      );

      // Process based on call type
      if (metadata?.type) {
        await processCompletedCall(metadata.type, metadata, analysis);
      }
    }

    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Error processing Vapi webhook');
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Process a completed voice AI call
 */
async function processCompletedCall(
  callType: string,
  metadata: Record<string, unknown>,
  analysis: Record<string, unknown> | null
): Promise<void> {
  try {
    switch (callType) {
      case 'availability_check':
        await processAvailabilityCheck(metadata, analysis);
        break;

      case 'booking_attempt':
        await processBookingAttempt(metadata, analysis);
        break;

      default:
        logger.info({ callType }, 'Unknown call type in webhook');
    }
  } catch (error) {
    logger.error({ error, callType }, 'Error processing completed call');
  }
}

/**
 * Process an availability check call result
 */
async function processAvailabilityCheck(
  metadata: Record<string, unknown>,
  analysis: Record<string, unknown> | null
): Promise<void> {
  const doctorId = metadata.doctorId as string;
  if (!doctorId) return;

  // Extract availability information from analysis
  const nextAvailable = (analysis?.next_available_date as string) || null;
  const acceptingPatients = (analysis?.accepting_new_patients as boolean) ?? true;
  const waitDays = (analysis?.estimated_wait_days as number) || null;

  logger.info(
    { doctorId, nextAvailable, acceptingPatients, waitDays },
    'Processing availability check result'
  );

  // Update doctor's accepting new patients status if we got that info
  if (acceptingPatients !== null) {
    await query(
      `UPDATE doctors SET accepts_new_patients = $1 WHERE id = $2`,
      [acceptingPatients, doctorId]
    );
  }

  // Create an availability report from the AI call
  if (nextAvailable) {
    await crowdsourceService.submitReport(
      {
        doctorId,
        reportType: 'got_appointment',
        appointmentDate: nextAvailable,
        waitDays: waitDays || undefined,
        reporterId: 'voice-ai-system',
      },
      undefined,
      'voice-ai-service'
    );
  }

  // Update availability slot if we got specific date
  if (nextAvailable) {
    await query(
      `INSERT INTO availability_slots (doctor_id, available_date, available_time, slot_type, verification_method)
       VALUES ($1, $2, '09:00', 'new_patient', 'voice_ai')
       ON CONFLICT (doctor_id, available_date, available_time)
       DO UPDATE SET last_verified = NOW(), verification_method = 'voice_ai'`,
      [doctorId, nextAvailable]
    );
  }
}

/**
 * Process a booking attempt call result
 */
async function processBookingAttempt(
  metadata: Record<string, unknown>,
  analysis: Record<string, unknown> | null
): Promise<void> {
  const doctorId = metadata.doctorId as string;
  const patientName = metadata.patientName as string;
  const patientPhone = metadata.patientPhone as string;

  logger.info(
    { doctorId, patientName, confirmed: analysis?.booking_confirmed },
    'Processing booking attempt result'
  );

  // Check if booking was confirmed
  const confirmed = (analysis?.booking_confirmed as boolean) ?? false;
  const appointmentTime = analysis?.appointment_time as string;

  if (confirmed && appointmentTime) {
    // Store the confirmed booking
    await query(
      `INSERT INTO voice_ai_bookings (
        doctor_id, patient_name, patient_phone, appointment_time,
        status, confirmed_at, metadata
      ) VALUES ($1, $2, $3, $4, 'confirmed', NOW(), $5)`,
      [
        doctorId,
        patientName,
        patientPhone,
        appointmentTime,
        JSON.stringify(metadata),
      ]
    );

    // Update availability slot as booked
    const appointmentDate = appointmentTime.split('T')[0];
    await query(
      `UPDATE availability_slots SET is_booked = true
       WHERE doctor_id = $1 AND available_date = $2`,
      [doctorId, appointmentDate]
    );

    logger.info(
      { doctorId, patientName, appointmentTime },
      'Booking confirmed via voice AI'
    );
  }
}

/**
 * Get voice AI call history
 */
router.get('/calls', async (req: Request, res: Response) => {
  try {
    const { doctor_id, type, status, limit = 50 } = req.query;

    let queryText = 'SELECT * FROM voice_ai_calls WHERE 1=1';
    const params: unknown[] = [];
    let paramIndex = 1;

    if (doctor_id) {
      queryText += ` AND doctor_id = $${paramIndex++}`;
      params.push(doctor_id);
    }
    if (type) {
      queryText += ` AND call_type = $${paramIndex++}`;
      params.push(type);
    }
    if (status) {
      queryText += ` AND status = $${paramIndex++}`;
      params.push(status);
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${paramIndex}`;
    params.push(limit);

    const result = await query(queryText, params);
    res.json({ calls: result.rows });
  } catch (error) {
    logger.error({ error }, 'Error fetching voice AI calls');
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Get voice AI bookings
 */
router.get('/bookings', async (req: Request, res: Response) => {
  try {
    const { doctor_id, status, limit = 50 } = req.query;

    let queryText = 'SELECT * FROM voice_ai_bookings WHERE 1=1';
    const params: unknown[] = [];
    let paramIndex = 1;

    if (doctor_id) {
      queryText += ` AND doctor_id = $${paramIndex++}`;
      params.push(doctor_id);
    }
    if (status) {
      queryText += ` AND status = $${paramIndex++}`;
      params.push(status);
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${paramIndex}`;
    params.push(limit);

    const result = await query(queryText, params);
    res.json({ bookings: result.rows });
  } catch (error) {
    logger.error({ error }, 'Error fetching voice AI bookings');
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
