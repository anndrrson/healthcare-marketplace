/**
 * Symptom Routes
 * API endpoints for symptom-to-specialty matching
 */

import { Router, Request, Response } from 'express';
import { getSpecialtyRecommendations, symptomMappings } from '../data/symptomMappings.js';

const router = Router();

/**
 * POST /api/symptoms/check
 * Get specialty recommendations based on symptoms
 */
router.post('/check', (req: Request, res: Response) => {
  const { symptoms } = req.body;

  if (!symptoms || typeof symptoms !== 'string') {
    res.status(400).json({
      error: {
        message: 'Please provide symptoms as a string',
        code: 'VALIDATION_ERROR',
      },
    });
    return;
  }

  const recommendations = getSpecialtyRecommendations(symptoms);

  // Format response
  const response = {
    query: symptoms,
    urgency: recommendations.urgencyLevel,
    disclaimer: recommendations.disclaimer,
    recommendedSpecialties: recommendations.primarySpecialties,
    matches: recommendations.matches.slice(0, 3).map(m => ({
      id: m.id,
      symptoms: m.symptoms,
      primarySpecialty: m.primarySpecialty,
      secondarySpecialties: m.secondarySpecialties,
      urgency: m.urgency,
      description: m.description,
      redFlags: m.redFlags,
      selfCareAdvice: m.selfCareAdvice || null,
      commonCauses: m.commonCauses,
    })),
    emergencyWarning: recommendations.urgencyLevel === 'emergency'
      ? 'If you are experiencing a medical emergency, call 911 immediately.'
      : null,
  };

  res.json(response);
});

/**
 * GET /api/symptoms/list
 * Get all symptom categories
 */
router.get('/list', (_req: Request, res: Response) => {
  const categories = symptomMappings.map(m => ({
    id: m.id,
    symptoms: m.symptoms,
    primarySpecialty: m.primarySpecialty,
    urgency: m.urgency,
  }));

  res.json({ categories });
});

/**
 * GET /api/symptoms/:id
 * Get detailed information about a specific symptom category
 */
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;

  const mapping = symptomMappings.find(m => m.id === id);

  if (!mapping) {
    res.status(404).json({
      error: {
        message: 'Symptom category not found',
        code: 'NOT_FOUND',
      },
    });
    return;
  }

  res.json({
    id: mapping.id,
    symptoms: mapping.symptoms,
    primarySpecialty: mapping.primarySpecialty,
    secondarySpecialties: mapping.secondarySpecialties,
    urgency: mapping.urgency,
    description: mapping.description,
    redFlags: mapping.redFlags,
    selfCareAdvice: mapping.selfCareAdvice || null,
    commonCauses: mapping.commonCauses,
    disclaimer: 'This is for informational purposes only and not medical advice. Always consult a healthcare professional.',
  });
});

export default router;
