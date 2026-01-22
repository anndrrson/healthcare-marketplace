/**
 * Country Routes
 * API endpoints for international country data
 */

import { Router } from 'express';
import { countryService } from '../services/countryService.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * GET /api/countries
 * Get all supported countries
 */
router.get('/', async (_req, res) => {
  try {
    const countries = await countryService.getCountries();
    res.json(countries);
  } catch (error) {
    logger.error({ err: error }, 'Failed to fetch countries');
    res.status(500).json({ error: 'Failed to fetch countries' });
  }
});

/**
 * GET /api/countries/:code
 * Get a specific country by code
 */
router.get('/:code', async (req, res) => {
  try {
    const country = await countryService.getCountryByCode(req.params.code);
    res.json(country);
  } catch (error: unknown) {
    if ((error as Error).message?.includes('not found')) {
      res.status(404).json({ error: 'Country not found' });
    } else {
      logger.error({ err: error, code: req.params.code }, 'Failed to fetch country');
      res.status(500).json({ error: 'Failed to fetch country' });
    }
  }
});

/**
 * GET /api/countries/:code/preferences
 * Get full country preferences including credential systems and insurance
 */
router.get('/:code/preferences', async (req, res) => {
  try {
    const preferences = await countryService.getCountryPreferences(req.params.code);
    res.json(preferences);
  } catch (error: unknown) {
    if ((error as Error).message?.includes('not found')) {
      res.status(404).json({ error: 'Country not found' });
    } else {
      logger.error({ err: error, code: req.params.code }, 'Failed to fetch country preferences');
      res.status(500).json({ error: 'Failed to fetch country preferences' });
    }
  }
});

/**
 * GET /api/countries/:code/credential-systems
 * Get credential systems for a country
 */
router.get('/:code/credential-systems', async (req, res) => {
  try {
    const systems = await countryService.getCredentialSystems(req.params.code);
    res.json(systems);
  } catch (error) {
    logger.error({ err: error, code: req.params.code }, 'Failed to fetch credential systems');
    res.status(500).json({ error: 'Failed to fetch credential systems' });
  }
});

/**
 * GET /api/countries/:code/insurance-providers
 * Get insurance providers for a country
 */
router.get('/:code/insurance-providers', async (req, res) => {
  try {
    const providers = await countryService.getInsuranceProviders(req.params.code);
    res.json(providers);
  } catch (error) {
    logger.error({ err: error, code: req.params.code }, 'Failed to fetch insurance providers');
    res.status(500).json({ error: 'Failed to fetch insurance providers' });
  }
});

export default router;
