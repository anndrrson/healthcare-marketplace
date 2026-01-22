/**
 * Country Service
 * Provides country-specific data including insurance providers and credential systems
 */

import { query } from '../config/database.js';
import {
  Country,
  CredentialSystem,
  InsuranceProvider,
  CountryPreferences,
  DistanceUnit,
} from '../types/index.js';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

// In-memory cache for country data (rarely changes)
let countriesCache: Country[] | null = null;
let credentialSystemsCache: Map<string, CredentialSystem[]> | null = null;
let insuranceProvidersCache: Map<string, InsuranceProvider[]> | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
let cacheTimestamp = 0;

export class CountryService {
  /**
   * Get all supported countries
   */
  async getCountries(): Promise<Country[]> {
    if (countriesCache && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
      return countriesCache;
    }

    try {
      const result = await query<Country>(
        `SELECT code, name, phone_code, distance_unit, locale
         FROM countries
         ORDER BY name`
      );
      countriesCache = result.rows;
      cacheTimestamp = Date.now();
      return result.rows;
    } catch (error) {
      logger.error({ err: error }, 'Failed to fetch countries');
      // Return fallback data
      return this.getFallbackCountries();
    }
  }

  /**
   * Get a single country by code
   */
  async getCountryByCode(code: string): Promise<Country> {
    const countries = await this.getCountries();
    const country = countries.find(c => c.code.toUpperCase() === code.toUpperCase());

    if (!country) {
      throw new NotFoundError('Country');
    }

    return country;
  }

  /**
   * Get credential systems for a country
   */
  async getCredentialSystems(countryCode: string): Promise<CredentialSystem[]> {
    const cacheKey = countryCode.toUpperCase();

    if (credentialSystemsCache && credentialSystemsCache.has(cacheKey)) {
      return credentialSystemsCache.get(cacheKey)!;
    }

    try {
      const result = await query<CredentialSystem>(
        `SELECT id, country_code, system_name, system_code, id_format, description
         FROM healthcare_credential_systems
         WHERE country_code = $1
         ORDER BY system_name`,
        [cacheKey]
      );

      if (!credentialSystemsCache) {
        credentialSystemsCache = new Map();
      }
      credentialSystemsCache.set(cacheKey, result.rows);

      return result.rows;
    } catch (error) {
      logger.error({ err: error, countryCode }, 'Failed to fetch credential systems');
      return this.getFallbackCredentialSystems(cacheKey);
    }
  }

  /**
   * Get insurance providers for a country
   */
  async getInsuranceProviders(countryCode: string): Promise<InsuranceProvider[]> {
    const cacheKey = countryCode.toUpperCase();

    if (insuranceProvidersCache && insuranceProvidersCache.has(cacheKey)) {
      return insuranceProvidersCache.get(cacheKey)!;
    }

    try {
      const result = await query<InsuranceProvider>(
        `SELECT id, name, country_code, common_names, is_public_health
         FROM insurance_providers
         WHERE country_code = $1
         ORDER BY is_public_health DESC, name`,
        [cacheKey]
      );

      if (!insuranceProvidersCache) {
        insuranceProvidersCache = new Map();
      }
      insuranceProvidersCache.set(cacheKey, result.rows);

      return result.rows;
    } catch (error) {
      logger.error({ err: error, countryCode }, 'Failed to fetch insurance providers');
      return this.getFallbackInsuranceProviders(cacheKey);
    }
  }

  /**
   * Get full country preferences including credential systems and insurance
   */
  async getCountryPreferences(countryCode: string): Promise<CountryPreferences> {
    const [country, credentialSystems, insuranceProviders] = await Promise.all([
      this.getCountryByCode(countryCode),
      this.getCredentialSystems(countryCode),
      this.getInsuranceProviders(countryCode),
    ]);

    return {
      code: country.code,
      name: country.name,
      distance_unit: country.distance_unit as DistanceUnit,
      locale: country.locale || 'en',
      phone_code: country.phone_code || '',
      credential_systems: credentialSystems,
      insurance_providers: insuranceProviders,
    };
  }

  /**
   * Get the default distance unit for a country
   */
  async getDistanceUnit(countryCode: string): Promise<DistanceUnit> {
    try {
      const country = await this.getCountryByCode(countryCode);
      return (country.distance_unit as DistanceUnit) || 'km';
    } catch {
      // Default to km for unknown countries, mi for US/GB
      const milesCountries = ['US', 'GB', 'LR', 'MM'];
      return milesCountries.includes(countryCode.toUpperCase()) ? 'mi' : 'km';
    }
  }

  /**
   * Clear the cache
   */
  clearCache(): void {
    countriesCache = null;
    credentialSystemsCache = null;
    insuranceProvidersCache = null;
    cacheTimestamp = 0;
  }

  // Fallback data when database is unavailable
  private getFallbackCountries(): Country[] {
    return [
      { code: 'US', name: 'United States', phone_code: '+1', distance_unit: 'mi' as DistanceUnit, locale: 'en-US' },
      { code: 'GB', name: 'United Kingdom', phone_code: '+44', distance_unit: 'mi' as DistanceUnit, locale: 'en-GB' },
      { code: 'CA', name: 'Canada', phone_code: '+1', distance_unit: 'km' as DistanceUnit, locale: 'en-CA' },
      { code: 'AU', name: 'Australia', phone_code: '+61', distance_unit: 'km' as DistanceUnit, locale: 'en-AU' },
      { code: 'DE', name: 'Germany', phone_code: '+49', distance_unit: 'km' as DistanceUnit, locale: 'de-DE' },
      { code: 'FR', name: 'France', phone_code: '+33', distance_unit: 'km' as DistanceUnit, locale: 'fr-FR' },
      { code: 'JP', name: 'Japan', phone_code: '+81', distance_unit: 'km' as DistanceUnit, locale: 'ja-JP' },
      { code: 'IN', name: 'India', phone_code: '+91', distance_unit: 'km' as DistanceUnit, locale: 'en-IN' },
      { code: 'BR', name: 'Brazil', phone_code: '+55', distance_unit: 'km' as DistanceUnit, locale: 'pt-BR' },
      { code: 'MX', name: 'Mexico', phone_code: '+52', distance_unit: 'km' as DistanceUnit, locale: 'es-MX' },
    ];
  }

  private getFallbackCredentialSystems(countryCode: string): CredentialSystem[] {
    const systems: Record<string, CredentialSystem[]> = {
      US: [
        { id: 1, country_code: 'US', system_name: 'National Provider Identifier', system_code: 'NPI', id_format: '^\\d{10}$', description: 'US healthcare provider ID' },
      ],
      GB: [
        { id: 2, country_code: 'GB', system_name: 'General Medical Council', system_code: 'GMC', id_format: '^\\d{7}$', description: 'UK doctor registration' },
      ],
      CA: [
        { id: 3, country_code: 'CA', system_name: 'College of Physicians Ontario', system_code: 'CPSO', id_format: '^\\d{5,6}$', description: 'Ontario physician license' },
      ],
      AU: [
        { id: 4, country_code: 'AU', system_name: 'AHPRA', system_code: 'AHPRA', id_format: '^[A-Z]{3}\\d{10}$', description: 'Australian healthcare provider' },
      ],
    };
    return systems[countryCode] || [];
  }

  private getFallbackInsuranceProviders(countryCode: string): InsuranceProvider[] {
    const providers: Record<string, InsuranceProvider[]> = {
      US: [
        { id: 1, name: 'Aetna', country_code: 'US', common_names: ['Aetna Health'], is_public_health: false },
        { id: 2, name: 'Blue Cross Blue Shield', country_code: 'US', common_names: ['BCBS'], is_public_health: false },
        { id: 3, name: 'Medicare', country_code: 'US', common_names: [], is_public_health: true },
      ],
      GB: [
        { id: 10, name: 'NHS', country_code: 'GB', common_names: ['National Health Service'], is_public_health: true },
        { id: 11, name: 'BUPA', country_code: 'GB', common_names: [], is_public_health: false },
      ],
      CA: [
        { id: 20, name: 'Provincial Health Insurance', country_code: 'CA', common_names: ['OHIP', 'MSP'], is_public_health: true },
      ],
      AU: [
        { id: 30, name: 'Medicare Australia', country_code: 'AU', common_names: ['Medicare'], is_public_health: true },
      ],
    };
    return providers[countryCode] || [];
  }
}

export const countryService = new CountryService();
