import nodemailer from 'nodemailer';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

interface BookingConfirmationData {
  to: string;
  patientName: string;
  doctorName: string;
  practiceName: string;
  preferredDates: string[];
  bookingId: string;
}

interface BookingStatusUpdateData {
  to: string;
  patientName: string;
  status: 'confirmed' | 'cancelled';
  appointmentTime?: string;
  bookingId: string;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  private getTransporter(): nodemailer.Transporter {
    if (this.transporter) {
      return this.transporter;
    }

    // Check if email is configured
    if (!config.email.host || !config.email.user) {
      logger.warn('Email not configured, using console transport');
      // Create a mock transporter that logs to console in development
      this.transporter = {
        sendMail: async (options: nodemailer.SendMailOptions) => {
          logger.info({ to: options.to, subject: options.subject }, 'Email would be sent');
          logger.debug({ html: options.html }, 'Email content');
          return { messageId: 'mock-id' };
        },
      } as unknown as nodemailer.Transporter;
      return this.transporter;
    }

    this.transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port || 587,
      secure: config.email.port === 465,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });

    return this.transporter;
  }

  async sendBookingConfirmation(data: BookingConfirmationData): Promise<void> {
    const transporter = this.getTransporter();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #0066cc; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background: #f9f9f9; }
    .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
    .booking-id { background: #e9e9e9; padding: 10px; border-radius: 4px; font-family: monospace; }
    .dates { background: white; padding: 10px; border-left: 3px solid #0066cc; margin: 10px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Appointment Request Received</h1>
    </div>
    <div class="content">
      <p>Dear ${data.patientName},</p>

      <p>Thank you for your appointment request with <strong>${data.doctorName}</strong> at <strong>${data.practiceName}</strong>.</p>

      <p><strong>Your preferred dates:</strong></p>
      <div class="dates">
        ${data.preferredDates.map((date) => `<div>• ${new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>`).join('')}
      </div>

      <p><strong>What happens next?</strong></p>
      <ol>
        <li>Our team will contact the doctor's office to check availability</li>
        <li>We'll confirm your appointment within 24-48 hours</li>
        <li>You'll receive an email with your confirmed appointment details</li>
      </ol>

      <p><strong>Your booking reference:</strong></p>
      <div class="booking-id">${data.bookingId}</div>

      <p>If you have any questions, please reply to this email or call us.</p>

      <p>Best regards,<br>Healthcare Marketplace Team</p>
    </div>
    <div class="footer">
      <p>This email was sent by Healthcare Marketplace. Please do not reply directly to this automated message.</p>
    </div>
  </div>
</body>
</html>
    `;

    await transporter.sendMail({
      from: config.email.from,
      to: data.to,
      subject: `Appointment Request Received - ${data.doctorName}`,
      html,
    });

    logger.info({ to: data.to, bookingId: data.bookingId }, 'Booking confirmation email sent');
  }

  async sendBookingStatusUpdate(data: BookingStatusUpdateData): Promise<void> {
    const transporter = this.getTransporter();

    const isConfirmed = data.status === 'confirmed';
    const subject = isConfirmed
      ? 'Your Appointment is Confirmed!'
      : 'Appointment Update';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: ${isConfirmed ? '#28a745' : '#dc3545'}; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; background: #f9f9f9; }
    .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
    .appointment-time { background: white; padding: 15px; border-left: 3px solid #28a745; margin: 10px 0; font-size: 18px; }
    .booking-id { background: #e9e9e9; padding: 10px; border-radius: 4px; font-family: monospace; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${isConfirmed ? '✓ Appointment Confirmed' : 'Appointment Update'}</h1>
    </div>
    <div class="content">
      <p>Dear ${data.patientName},</p>

      ${
        isConfirmed
          ? `
        <p>Great news! Your appointment has been confirmed.</p>

        ${
          data.appointmentTime
            ? `
          <p><strong>Appointment Date & Time:</strong></p>
          <div class="appointment-time">
            ${new Date(data.appointmentTime).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })} at ${new Date(data.appointmentTime).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              })}
          </div>
        `
            : ''
        }

        <p><strong>Please remember to bring:</strong></p>
        <ul>
          <li>Valid photo ID</li>
          <li>Insurance card</li>
          <li>List of current medications</li>
          <li>Any relevant medical records</li>
        </ul>
      `
          : `
        <p>Unfortunately, we were unable to book your requested appointment at this time.</p>
        <p>Please try searching for other available doctors or contact us for assistance.</p>
      `
      }

      <p><strong>Booking reference:</strong></p>
      <div class="booking-id">${data.bookingId}</div>

      <p>Best regards,<br>Healthcare Marketplace Team</p>
    </div>
    <div class="footer">
      <p>This email was sent by Healthcare Marketplace.</p>
    </div>
  </div>
</body>
</html>
    `;

    await transporter.sendMail({
      from: config.email.from,
      to: data.to,
      subject,
      html,
    });

    logger.info(
      { to: data.to, bookingId: data.bookingId, status: data.status },
      'Booking status update email sent'
    );
  }
}

export const emailService = new EmailService();
