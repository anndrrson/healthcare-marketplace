/**
 * Voice AI Service Layer
 *
 * This service provides an abstracted interface for voice AI integrations.
 * Currently supports:
 * - Bland AI (https://bland.ai)
 * - Vapi (https://vapi.ai)
 *
 * The service can be used to:
 * - Automatically call doctor offices to check availability
 * - Book appointments on behalf of patients
 * - Handle follow-up calls for confirmations
 */

import { logger } from '../utils/logger.js';
import { getAvailabilityCheckScript, getBookingScript } from '../data/voiceScripts.js';

// Types
export interface VoiceAIConfig {
  provider: 'bland' | 'vapi';
  apiKey: string;
  webhookUrl?: string;
}

export interface Doctor {
  id: string;
  name: string;
  phone: string;
  specialty: string;
  practice_name?: string;
}

export interface AvailabilityCheckResult {
  success: boolean;
  callId: string;
  doctorId: string;
  nextAvailable?: Date;
  notes?: string;
  rawTranscript?: string;
  callDuration?: number;
  error?: string;
}

export interface BookingAttemptResult {
  success: boolean;
  callId: string;
  bookingId: string;
  confirmed: boolean;
  appointmentTime?: Date;
  notes?: string;
  rawTranscript?: string;
  error?: string;
}

export interface CallStatusResponse {
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  result?: AvailabilityCheckResult | BookingAttemptResult;
}

// Abstract interface for voice AI providers
export interface IVoiceAIProvider {
  checkAvailability(doctor: Doctor): Promise<AvailabilityCheckResult>;
  attemptBooking(
    doctor: Doctor,
    patientInfo: {
      name: string;
      phone: string;
      preferredDates: string[];
      reason: string;
    }
  ): Promise<BookingAttemptResult>;
  getCallStatus(callId: string): Promise<CallStatusResponse>;
}

// API Response types
interface BlandCallResponse {
  call_id: string;
  status?: string;
}

interface BlandCallStatusResponse {
  status: string;
  metadata?: {
    type?: string;
    doctorId?: string;
    [key: string]: unknown;
  };
  analysis?: {
    next_available_date?: string;
    summary?: string;
    booking_confirmed?: boolean;
    appointment_time?: string;
    [key: string]: unknown;
  };
  transcript?: string;
  call_length?: number;
}

interface VapiCallResponse {
  id: string;
  status?: string;
}

// Bland AI Implementation
class BlandAIProvider implements IVoiceAIProvider {
  private apiKey: string;
  private webhookUrl?: string;
  private baseUrl = 'https://api.bland.ai/v1';

  constructor(apiKey: string, webhookUrl?: string) {
    this.apiKey = apiKey;
    this.webhookUrl = webhookUrl;
  }

  async checkAvailability(doctor: Doctor): Promise<AvailabilityCheckResult> {
    logger.info({ doctorId: doctor.id, provider: 'bland' }, 'Starting Bland AI availability check');

    try {
      const script = getAvailabilityCheckScript(doctor);

      const response = await fetch(`${this.baseUrl}/calls`, {
        method: 'POST',
        headers: {
          'Authorization': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone_number: doctor.phone,
          task: script.task,
          first_sentence: script.firstSentence,
          voice: 'maya',
          max_duration: 180, // 3 minutes max
          wait_for_greeting: true,
          record: true,
          webhook: this.webhookUrl,
          metadata: {
            doctorId: doctor.id,
            type: 'availability_check',
            doctorName: doctor.name,
            specialty: doctor.specialty,
          },
          analysis_preset: 'healthcare_availability',
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error({ error, status: response.status }, 'Bland AI call initiation failed');
        return {
          success: false,
          callId: '',
          doctorId: doctor.id,
          error: `API error: ${response.status} - ${error}`,
        };
      }

      const data = await response.json() as BlandCallResponse;

      logger.info({ callId: data.call_id, doctorId: doctor.id }, 'Bland AI call initiated');

      return {
        success: true,
        callId: data.call_id,
        doctorId: doctor.id,
        notes: 'Call initiated - awaiting completion',
      };
    } catch (error) {
      logger.error({ error, doctorId: doctor.id }, 'Bland AI availability check error');
      return {
        success: false,
        callId: '',
        doctorId: doctor.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async attemptBooking(
    doctor: Doctor,
    patientInfo: {
      name: string;
      phone: string;
      preferredDates: string[];
      reason: string;
    }
  ): Promise<BookingAttemptResult> {
    logger.info({ doctorId: doctor.id, patientName: patientInfo.name }, 'Starting Bland AI booking attempt');

    try {
      const script = getBookingScript(doctor, patientInfo);

      const response = await fetch(`${this.baseUrl}/calls`, {
        method: 'POST',
        headers: {
          'Authorization': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone_number: doctor.phone,
          task: script.task,
          first_sentence: script.firstSentence,
          voice: 'maya',
          max_duration: 300, // 5 minutes max for booking
          wait_for_greeting: true,
          record: true,
          webhook: this.webhookUrl,
          metadata: {
            doctorId: doctor.id,
            type: 'booking_attempt',
            patientName: patientInfo.name,
            patientPhone: patientInfo.phone,
            reason: patientInfo.reason,
          },
          analysis_preset: 'healthcare_booking',
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error({ error, status: response.status }, 'Bland AI booking call failed');
        return {
          success: false,
          callId: '',
          bookingId: '',
          confirmed: false,
          error: `API error: ${response.status} - ${error}`,
        };
      }

      const data = await response.json() as BlandCallResponse;

      logger.info({ callId: data.call_id, doctorId: doctor.id }, 'Bland AI booking call initiated');

      return {
        success: true,
        callId: data.call_id,
        bookingId: `BK-${data.call_id}`,
        confirmed: false,
        notes: 'Booking call initiated - awaiting confirmation',
      };
    } catch (error) {
      logger.error({ error, doctorId: doctor.id }, 'Bland AI booking error');
      return {
        success: false,
        callId: '',
        bookingId: '',
        confirmed: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getCallStatus(callId: string): Promise<CallStatusResponse> {
    logger.info({ callId }, 'Checking Bland AI call status');

    try {
      const response = await fetch(`${this.baseUrl}/calls/${callId}`, {
        headers: {
          'Authorization': this.apiKey,
        },
      });

      if (!response.ok) {
        return { status: 'failed' };
      }

      const data = await response.json() as BlandCallStatusResponse;

      // Map Bland AI status to our status
      let status: 'pending' | 'in_progress' | 'completed' | 'failed';
      switch (data.status) {
        case 'queued':
        case 'ringing':
          status = 'pending';
          break;
        case 'in-progress':
          status = 'in_progress';
          break;
        case 'completed':
          status = 'completed';
          break;
        default:
          status = 'failed';
      }

      // Parse results if call is completed
      if (status === 'completed') {
        const metadata = data.metadata || {};
        const analysis = data.analysis || {};

        if (metadata.type === 'availability_check') {
          return {
            status,
            result: {
              success: true,
              callId,
              doctorId: metadata.doctorId || '',
              nextAvailable: analysis.next_available_date ? new Date(analysis.next_available_date) : undefined,
              notes: analysis.summary,
              rawTranscript: data.transcript,
              callDuration: data.call_length,
            },
          };
        } else if (metadata.type === 'booking_attempt') {
          return {
            status,
            result: {
              success: true,
              callId,
              bookingId: `BK-${callId}`,
              confirmed: analysis.booking_confirmed === true,
              appointmentTime: analysis.appointment_time ? new Date(analysis.appointment_time) : undefined,
              notes: analysis.summary,
              rawTranscript: data.transcript,
            },
          };
        }
      }

      return { status };
    } catch (error) {
      logger.error({ error, callId }, 'Error checking Bland AI call status');
      return { status: 'failed' };
    }
  }
}

// Vapi Implementation
class VapiProvider implements IVoiceAIProvider {
  private apiKey: string;
  private webhookUrl?: string;
  private baseUrl = 'https://api.vapi.ai';

  constructor(apiKey: string, webhookUrl?: string) {
    this.apiKey = apiKey;
    this.webhookUrl = webhookUrl;
  }

  async checkAvailability(doctor: Doctor): Promise<AvailabilityCheckResult> {
    logger.info({ doctorId: doctor.id, provider: 'vapi' }, 'Starting Vapi availability check');

    try {
      const script = getAvailabilityCheckScript(doctor);

      const response = await fetch(`${this.baseUrl}/call/phone`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID,
          customer: {
            number: doctor.phone,
          },
          assistant: {
            firstMessage: script.firstSentence,
            model: {
              provider: 'openai',
              model: 'gpt-4',
              systemPrompt: script.task,
            },
            voice: {
              provider: '11labs',
              voiceId: 'rachel',
            },
          },
          metadata: {
            doctorId: doctor.id,
            type: 'availability_check',
          },
          serverUrl: this.webhookUrl,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        return {
          success: false,
          callId: '',
          doctorId: doctor.id,
          error: `API error: ${response.status} - ${error}`,
        };
      }

      const data = await response.json() as VapiCallResponse;

      return {
        success: true,
        callId: data.id,
        doctorId: doctor.id,
        notes: 'Call initiated via Vapi',
      };
    } catch (error) {
      logger.error({ error }, 'Vapi availability check error');
      return {
        success: false,
        callId: '',
        doctorId: doctor.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async attemptBooking(
    doctor: Doctor,
    patientInfo: {
      name: string;
      phone: string;
      preferredDates: string[];
      reason: string;
    }
  ): Promise<BookingAttemptResult> {
    logger.info({ doctorId: doctor.id }, 'Starting Vapi booking attempt');

    try {
      const script = getBookingScript(doctor, patientInfo);

      const response = await fetch(`${this.baseUrl}/call/phone`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID,
          customer: {
            number: doctor.phone,
          },
          assistant: {
            firstMessage: script.firstSentence,
            model: {
              provider: 'openai',
              model: 'gpt-4',
              systemPrompt: script.task,
            },
            voice: {
              provider: '11labs',
              voiceId: 'rachel',
            },
          },
          metadata: {
            doctorId: doctor.id,
            type: 'booking_attempt',
            patientInfo,
          },
          serverUrl: this.webhookUrl,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        return {
          success: false,
          callId: '',
          bookingId: '',
          confirmed: false,
          error: `API error: ${response.status} - ${error}`,
        };
      }

      const data = await response.json() as VapiCallResponse;

      return {
        success: true,
        callId: data.id,
        bookingId: `VBK-${data.id}`,
        confirmed: false,
        notes: 'Booking call initiated via Vapi',
      };
    } catch (error) {
      logger.error({ error }, 'Vapi booking error');
      return {
        success: false,
        callId: '',
        bookingId: '',
        confirmed: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getCallStatus(callId: string): Promise<CallStatusResponse> {
    logger.info({ callId }, 'Checking Vapi call status');

    try {
      const response = await fetch(`${this.baseUrl}/call/${callId}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        return { status: 'failed' };
      }

      const data = await response.json() as VapiCallResponse;

      let status: 'pending' | 'in_progress' | 'completed' | 'failed';
      switch (data.status) {
        case 'queued':
          status = 'pending';
          break;
        case 'ringing':
        case 'in-progress':
          status = 'in_progress';
          break;
        case 'ended':
          status = 'completed';
          break;
        default:
          status = 'failed';
      }

      return { status };
    } catch (error) {
      logger.error({ error, callId }, 'Error checking Vapi call status');
      return { status: 'failed' };
    }
  }
}

// Voice AI Service Factory
export class VoiceAIService {
  private provider: IVoiceAIProvider | null = null;
  private config: VoiceAIConfig | null = null;

  constructor(config?: VoiceAIConfig) {
    if (config) {
      this.initialize(config);
    }
  }

  initialize(config: VoiceAIConfig) {
    this.config = config;
    switch (config.provider) {
      case 'bland':
        this.provider = new BlandAIProvider(config.apiKey, config.webhookUrl);
        logger.info('Voice AI initialized with Bland AI provider');
        break;
      case 'vapi':
        this.provider = new VapiProvider(config.apiKey, config.webhookUrl);
        logger.info('Voice AI initialized with Vapi provider');
        break;
      default:
        throw new Error(`Unknown voice AI provider: ${config.provider}`);
    }
  }

  isConfigured(): boolean {
    return this.provider !== null;
  }

  getConfig(): VoiceAIConfig | null {
    return this.config;
  }

  async checkAvailability(doctor: Doctor): Promise<AvailabilityCheckResult> {
    if (!this.provider) {
      return {
        success: false,
        callId: '',
        doctorId: doctor.id,
        error: 'Voice AI service not configured',
      };
    }

    return this.provider.checkAvailability(doctor);
  }

  async attemptBooking(
    doctor: Doctor,
    patientInfo: {
      name: string;
      phone: string;
      preferredDates: string[];
      reason: string;
    }
  ): Promise<BookingAttemptResult> {
    if (!this.provider) {
      return {
        success: false,
        callId: '',
        bookingId: '',
        confirmed: false,
        error: 'Voice AI service not configured',
      };
    }

    return this.provider.attemptBooking(doctor, patientInfo);
  }

  async getCallStatus(callId: string): Promise<CallStatusResponse> {
    if (!this.provider) {
      return { status: 'failed' };
    }

    return this.provider.getCallStatus(callId);
  }
}

// Singleton instance
let voiceAIServiceInstance: VoiceAIService | null = null;

export function getVoiceAIService(): VoiceAIService {
  if (!voiceAIServiceInstance) {
    voiceAIServiceInstance = new VoiceAIService();

    // Auto-initialize if environment variables are set
    const blandApiKey = process.env.BLAND_AI_API_KEY;
    const vapiApiKey = process.env.VAPI_API_KEY;
    const webhookUrl = process.env.VOICE_AI_WEBHOOK_URL;

    if (blandApiKey) {
      voiceAIServiceInstance.initialize({
        provider: 'bland',
        apiKey: blandApiKey,
        webhookUrl,
      });
    } else if (vapiApiKey) {
      voiceAIServiceInstance.initialize({
        provider: 'vapi',
        apiKey: vapiApiKey,
        webhookUrl,
      });
    }
  }

  return voiceAIServiceInstance;
}

export { voiceAIServiceInstance };
