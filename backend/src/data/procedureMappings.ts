/**
 * Procedure to Specialty Mappings
 * Maps common medical procedures to the specialties that perform them
 *
 * Used by the urgent request auto-matching system to find
 * appropriate doctors from our database when a patient searches
 * for a specific procedure.
 */

export interface ProcedureMapping {
  procedure: string;
  specialties: string[];
  keywords: string[];  // Alternative search terms
}

/**
 * Core procedure to specialty mappings
 * Keys are lowercase for case-insensitive matching
 */
export const procedureMappings: Record<string, string[]> = {
  // Imaging / Radiology
  'mri': ['Radiology', 'Diagnostic Radiology'],
  'ct scan': ['Radiology', 'Diagnostic Radiology'],
  'cat scan': ['Radiology', 'Diagnostic Radiology'],
  'x-ray': ['Radiology', 'Diagnostic Radiology'],
  'xray': ['Radiology', 'Diagnostic Radiology'],
  'ultrasound': ['Radiology', 'Diagnostic Radiology', 'OB/GYN', 'Obstetrics & Gynecology'],
  'mammogram': ['Radiology', 'Diagnostic Radiology', 'Breast Imaging'],
  'mammography': ['Radiology', 'Diagnostic Radiology', 'Breast Imaging'],
  'pet scan': ['Radiology', 'Nuclear Medicine', 'Oncology'],
  'bone scan': ['Radiology', 'Nuclear Medicine'],
  'dexa scan': ['Radiology', 'Endocrinology'],
  'bone density': ['Radiology', 'Endocrinology'],

  // Gastrointestinal / GI
  'endoscopy': ['Gastroenterology'],
  'upper endoscopy': ['Gastroenterology'],
  'egd': ['Gastroenterology'],
  'colonoscopy': ['Gastroenterology'],
  'upper gi': ['Gastroenterology'],
  'lower gi': ['Gastroenterology'],
  'capsule endoscopy': ['Gastroenterology'],
  'ercp': ['Gastroenterology'],
  'sigmoidoscopy': ['Gastroenterology'],

  // Cardiac / Heart
  'echocardiogram': ['Cardiology'],
  'echo': ['Cardiology'],
  'stress test': ['Cardiology', 'Internal Medicine'],
  'cardiac stress test': ['Cardiology'],
  'ekg': ['Cardiology', 'Internal Medicine', 'Family Medicine'],
  'ecg': ['Cardiology', 'Internal Medicine', 'Family Medicine'],
  'electrocardiogram': ['Cardiology', 'Internal Medicine'],
  'holter monitor': ['Cardiology'],
  'cardiac catheterization': ['Cardiology', 'Interventional Cardiology'],
  'heart cath': ['Cardiology', 'Interventional Cardiology'],
  'angiogram': ['Cardiology', 'Interventional Cardiology', 'Vascular Surgery'],
  'angioplasty': ['Cardiology', 'Interventional Cardiology'],

  // Pulmonary / Lung
  'pulmonary function test': ['Pulmonology', 'Pulmonary Medicine'],
  'pft': ['Pulmonology', 'Pulmonary Medicine'],
  'spirometry': ['Pulmonology', 'Pulmonary Medicine', 'Allergy & Immunology'],
  'bronchoscopy': ['Pulmonology', 'Pulmonary Medicine'],
  'sleep study': ['Pulmonology', 'Sleep Medicine', 'Neurology'],
  'polysomnography': ['Pulmonology', 'Sleep Medicine'],

  // Neurology
  'eeg': ['Neurology'],
  'electroencephalogram': ['Neurology'],
  'emg': ['Neurology', 'Physical Medicine & Rehabilitation'],
  'nerve conduction study': ['Neurology', 'Physical Medicine & Rehabilitation'],
  'lumbar puncture': ['Neurology'],
  'spinal tap': ['Neurology'],

  // Orthopedic
  'joint injection': ['Orthopedics', 'Orthopedic Surgery', 'Sports Medicine', 'Pain Medicine'],
  'cortisone shot': ['Orthopedics', 'Orthopedic Surgery', 'Sports Medicine', 'Pain Medicine'],
  'arthroscopy': ['Orthopedics', 'Orthopedic Surgery', 'Sports Medicine'],
  'knee surgery': ['Orthopedics', 'Orthopedic Surgery'],
  'hip replacement': ['Orthopedics', 'Orthopedic Surgery'],
  'knee replacement': ['Orthopedics', 'Orthopedic Surgery'],
  'rotator cuff': ['Orthopedics', 'Orthopedic Surgery', 'Sports Medicine'],
  'carpal tunnel': ['Orthopedics', 'Orthopedic Surgery', 'Hand Surgery'],

  // Dermatology
  'skin biopsy': ['Dermatology'],
  'mole removal': ['Dermatology'],
  'skin cancer screening': ['Dermatology'],
  'cryotherapy': ['Dermatology'],
  'skin check': ['Dermatology'],

  // Eye / Ophthalmology
  'cataract surgery': ['Ophthalmology'],
  'lasik': ['Ophthalmology'],
  'eye exam': ['Ophthalmology', 'Optometry'],
  'retinal exam': ['Ophthalmology'],
  'glaucoma screening': ['Ophthalmology'],

  // ENT / Ear Nose Throat
  'hearing test': ['Otolaryngology', 'ENT', 'Audiology'],
  'audiogram': ['Otolaryngology', 'ENT', 'Audiology'],
  'sinus surgery': ['Otolaryngology', 'ENT'],
  'tonsillectomy': ['Otolaryngology', 'ENT'],

  // Urology
  'cystoscopy': ['Urology'],
  'vasectomy': ['Urology'],
  'prostate exam': ['Urology'],
  'prostate biopsy': ['Urology'],
  'kidney stone': ['Urology'],
  'lithotripsy': ['Urology'],

  // OB/GYN
  'pap smear': ['OB/GYN', 'Obstetrics & Gynecology', 'Family Medicine'],
  'pelvic exam': ['OB/GYN', 'Obstetrics & Gynecology', 'Family Medicine'],
  'colposcopy': ['OB/GYN', 'Obstetrics & Gynecology'],
  'hysteroscopy': ['OB/GYN', 'Obstetrics & Gynecology'],
  'prenatal care': ['OB/GYN', 'Obstetrics & Gynecology'],

  // General / Primary Care
  'physical exam': ['Family Medicine', 'Internal Medicine', 'Primary Care'],
  'annual physical': ['Family Medicine', 'Internal Medicine', 'Primary Care'],
  'well visit': ['Family Medicine', 'Internal Medicine', 'Primary Care'],
  'blood work': ['Family Medicine', 'Internal Medicine', 'Primary Care'],
  'lab work': ['Family Medicine', 'Internal Medicine', 'Primary Care'],

  // Mental Health
  'psychiatric evaluation': ['Psychiatry'],
  'mental health assessment': ['Psychiatry', 'Psychology'],
  'therapy': ['Psychiatry', 'Psychology'],
  'counseling': ['Psychiatry', 'Psychology'],

  // Pain Management
  'epidural': ['Pain Medicine', 'Anesthesiology'],
  'nerve block': ['Pain Medicine', 'Anesthesiology'],
  'spinal injection': ['Pain Medicine', 'Anesthesiology', 'Physical Medicine & Rehabilitation'],

  // Allergy
  'allergy testing': ['Allergy & Immunology'],
  'allergy shots': ['Allergy & Immunology'],
  'immunotherapy': ['Allergy & Immunology', 'Oncology'],

  // Oncology
  'chemotherapy': ['Oncology', 'Medical Oncology'],
  'radiation therapy': ['Radiation Oncology'],
  'cancer screening': ['Oncology', 'Internal Medicine'],
  'biopsy': ['Oncology', 'General Surgery', 'Pathology'],
};

/**
 * Keyword aliases that map to procedure names
 */
export const procedureKeywords: Record<string, string> = {
  'scan': 'ct scan',
  'stomach scope': 'endoscopy',
  'colon check': 'colonoscopy',
  'heart test': 'echocardiogram',
  'heart scan': 'echocardiogram',
  'brain scan': 'mri',
  'back scan': 'mri',
  'spine scan': 'mri',
  'breathing test': 'pulmonary function test',
  'lung test': 'pulmonary function test',
};

/**
 * Get specialties that can perform a given procedure
 * @param procedure The procedure name to look up
 * @returns Array of specialty names, or empty array if not found
 */
export function getSpecialtiesForProcedure(procedure: string): string[] {
  const normalizedProcedure = procedure.toLowerCase().trim();

  // Direct match
  if (procedureMappings[normalizedProcedure]) {
    return procedureMappings[normalizedProcedure];
  }

  // Check keyword aliases
  const aliasedProcedure = procedureKeywords[normalizedProcedure];
  if (aliasedProcedure && procedureMappings[aliasedProcedure]) {
    return procedureMappings[aliasedProcedure];
  }

  // Partial match - find procedures containing the search term
  for (const [proc, specialties] of Object.entries(procedureMappings)) {
    if (proc.includes(normalizedProcedure) || normalizedProcedure.includes(proc)) {
      return specialties;
    }
  }

  // No match found
  return [];
}

/**
 * Get all available procedure names
 */
export function getAllProcedures(): string[] {
  return Object.keys(procedureMappings);
}

/**
 * Search procedures by keyword
 * @param query Search query
 * @returns Array of matching procedure names
 */
export function searchProcedures(query: string): string[] {
  const normalizedQuery = query.toLowerCase().trim();
  const matches: string[] = [];

  for (const procedure of Object.keys(procedureMappings)) {
    if (procedure.includes(normalizedQuery)) {
      matches.push(procedure);
    }
  }

  return matches;
}
