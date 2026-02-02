/**
 * Voice AI Call Scripts
 *
 * Templates for automated calls to doctor offices
 * Used by the Voice AI service for availability checks and booking attempts
 */

export interface VoiceScript {
  task: string;
  firstSentence: string;
}

export interface Doctor {
  id: string;
  name: string;
  phone: string;
  specialty: string;
  practice_name?: string;
}

export interface PatientInfo {
  name: string;
  phone: string;
  preferredDates: string[];
  reason: string;
}

/**
 * Generate a script for checking appointment availability
 */
export function getAvailabilityCheckScript(doctor: Doctor): VoiceScript {
  const practiceName = doctor.practice_name || `${doctor.name}'s office`;

  const task = `
You are calling ${practiceName} to check on appointment availability for a new patient.

Your goals are:
1. Politely ask about the next available appointment
2. Ask about availability for new patients
3. Get information about wait times
4. Ask about what insurance is accepted

Be polite, professional, and concise. If asked why you're calling, explain that you're helping
a patient find available appointments. Do not make any bookings - just gather availability information.

Key information to collect:
- When is the soonest available appointment?
- Are they accepting new patients?
- What is the typical wait time for new patient appointments?
- Do they accept common insurance plans?

If they ask for patient details, politely explain you're just checking general availability first.
If they can't provide information without patient details, thank them and end the call.

Always be respectful and professional. If put on hold, wait patiently.
Thank them at the end of the call.
`;

  const firstSentence = `Hi, I'm calling to check on appointment availability with ${doctor.name}. Are they accepting new patients?`;

  return { task, firstSentence };
}

/**
 * Generate a script for booking an appointment
 */
export function getBookingScript(doctor: Doctor, patient: PatientInfo): VoiceScript {
  const practiceName = doctor.practice_name || `${doctor.name}'s office`;

  // Format preferred dates for the script
  const datesStr = patient.preferredDates.length > 0
    ? patient.preferredDates.slice(0, 3).join(', ')
    : 'the next available appointment';

  const task = `
You are calling ${practiceName} to schedule an appointment for a patient.

Patient Information:
- Name: ${patient.name}
- Phone: ${patient.phone}
- Reason for visit: ${patient.reason}
- Preferred dates: ${datesStr}

Your goals are:
1. Schedule an appointment for the patient
2. Provide the patient's information when asked
3. Confirm the appointment date, time, and any instructions
4. Ask about what to bring (insurance card, ID, etc.)

Be polite, professional, and thorough. Make sure to:
- Spell out the patient's name if asked
- Provide the callback number (${patient.phone}) clearly
- Confirm all appointment details before ending the call
- Ask about any preparation needed for the visit
- Ask about cancellation policy

If no appointments are available on preferred dates, ask for the next available time.
If they require additional information you don't have, explain that the patient will call
back with those details but try to secure a tentative appointment if possible.

Always be respectful and professional. If put on hold, wait patiently.
Thank them at the end of the call and confirm the appointment details one more time.
`;

  const firstSentence = `Hi, I'm calling to schedule an appointment with ${doctor.name} for ${patient.name}. The patient is calling about ${patient.reason}.`;

  return { task, firstSentence };
}

/**
 * Generate a script for confirming an existing appointment
 */
export function getConfirmationScript(
  doctor: Doctor,
  appointmentDetails: {
    patientName: string;
    appointmentDate: string;
    appointmentTime: string;
  }
): VoiceScript {
  const practiceName = doctor.practice_name || `${doctor.name}'s office`;

  const task = `
You are calling ${practiceName} to confirm an appointment.

Appointment Details:
- Patient: ${appointmentDetails.patientName}
- Date: ${appointmentDetails.appointmentDate}
- Time: ${appointmentDetails.appointmentTime}

Your goals are:
1. Confirm the appointment is still scheduled
2. Verify the date and time
3. Ask if there are any changes or updates
4. Confirm any preparation instructions

Be brief and professional. If the appointment is confirmed, thank them and end the call.
If there are any issues with the appointment, gather the details to report back.
`;

  const firstSentence = `Hi, I'm calling to confirm an appointment for ${appointmentDetails.patientName} on ${appointmentDetails.appointmentDate} at ${appointmentDetails.appointmentTime}.`;

  return { task, firstSentence };
}

/**
 * Generate a script for cancelling an appointment
 */
export function getCancellationScript(
  doctor: Doctor,
  appointmentDetails: {
    patientName: string;
    appointmentDate: string;
    appointmentTime: string;
    reason?: string;
  }
): VoiceScript {
  const practiceName = doctor.practice_name || `${doctor.name}'s office`;
  const cancellationReason = appointmentDetails.reason || 'scheduling conflict';

  const task = `
You are calling ${practiceName} to cancel an appointment.

Appointment Details:
- Patient: ${appointmentDetails.patientName}
- Date: ${appointmentDetails.appointmentDate}
- Time: ${appointmentDetails.appointmentTime}
- Reason for cancellation: ${cancellationReason}

Your goals are:
1. Cancel the appointment
2. Confirm the cancellation
3. Ask if there is a cancellation fee
4. Optionally ask about rescheduling options

Be polite and apologetic about the cancellation. Thank them for their time.
`;

  const firstSentence = `Hi, I'm calling to cancel an appointment for ${appointmentDetails.patientName} that was scheduled for ${appointmentDetails.appointmentDate} at ${appointmentDetails.appointmentTime}.`;

  return { task, firstSentence };
}

/**
 * Generate a script for insurance verification
 */
export function getInsuranceVerificationScript(
  doctor: Doctor,
  insuranceInfo: {
    insuranceName: string;
    memberId?: string;
  }
): VoiceScript {
  const practiceName = doctor.practice_name || `${doctor.name}'s office`;

  const task = `
You are calling ${practiceName} to verify insurance acceptance.

Insurance Information:
- Insurance Provider: ${insuranceInfo.insuranceName}
${insuranceInfo.memberId ? `- Member ID: ${insuranceInfo.memberId}` : ''}

Your goals are:
1. Verify if this insurance is accepted
2. Ask if there are any specific plans that are accepted or not accepted
3. Ask about co-pay information if available
4. Ask about pre-authorization requirements

Be professional and concise. This is just an insurance verification call.
`;

  const firstSentence = `Hi, I'm calling to verify if ${practiceName} accepts ${insuranceInfo.insuranceName} insurance.`;

  return { task, firstSentence };
}

// Export all script types for type safety
export type ScriptType = 'availability' | 'booking' | 'confirmation' | 'cancellation' | 'insurance';
