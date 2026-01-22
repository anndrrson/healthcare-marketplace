/**
 * Geographic Utilities
 * International support for coordinates, distance, and phone formatting
 */

import { parsePhoneNumberFromString, CountryCode } from 'libphonenumber-js';
import {
  geocodingService,
  haversineDistance as haversineDistanceImpl,
  getBoundingBox as getBoundingBoxImpl,
  isValidCoordinates as isValidCoordinatesImpl,
  convertDistance as convertDistanceImpl,
  DistanceUnit,
  BoundingBox,
  GeocodingResult,
} from '../services/geocoding/index.js';

// Re-export from geocoding service
export { DistanceUnit, BoundingBox, GeocodingResult };
export const haversineDistance = haversineDistanceImpl;
export const getBoundingBox = getBoundingBoxImpl;
export const isValidCoordinates = isValidCoordinatesImpl;
export const convertDistance = convertDistanceImpl;

/**
 * Get coordinates for a postal code (international)
 * @param postalCode The postal code to look up
 * @param countryCode ISO 3166-1 alpha-2 country code (default: 'US')
 */
export async function getCoordinatesForPostalCode(
  postalCode: string,
  countryCode: string = 'US'
): Promise<{ lat: number; lon: number } | null> {
  const result = await geocodingService.getCoordinatesForPostalCode(postalCode, countryCode);
  if (result) {
    return { lat: result.latitude, lon: result.longitude };
  }
  return null;
}

/**
 * Legacy function for backward compatibility
 * @deprecated Use getCoordinatesForPostalCode instead
 */
export function getCoordinatesForZip(zip: string): { lat: number; lon: number } | null {
  // Synchronous fallback using hardcoded US ZIP codes
  const result = getCoordinatesForZipSync(zip);
  return result;
}

// Hardcoded US ZIP codes for synchronous lookup (subset for common areas)
const US_ZIP_COORDINATES: Record<string, { lat: number; lon: number }> = {
  // New York
  '10001': { lat: 40.7484, lon: -73.9967 },
  '10002': { lat: 40.7157, lon: -73.9863 },
  '10003': { lat: 40.7317, lon: -73.9892 },
  '10010': { lat: 40.7390, lon: -73.9826 },
  '10016': { lat: 40.7459, lon: -73.9783 },
  '10019': { lat: 40.7654, lon: -73.9857 },
  '10021': { lat: 40.7690, lon: -73.9590 },
  '10022': { lat: 40.7587, lon: -73.9672 },
  '10024': { lat: 40.7870, lon: -73.9754 },
  '10025': { lat: 40.7991, lon: -73.9668 },
  '11201': { lat: 40.6936, lon: -73.9897 },
  '11215': { lat: 40.6688, lon: -73.9865 },
  // Los Angeles
  '90001': { lat: 33.9425, lon: -118.2551 },
  '90024': { lat: 34.0663, lon: -118.4296 },
  '90028': { lat: 34.1016, lon: -118.3267 },
  '90210': { lat: 34.0901, lon: -118.4065 },
  '90291': { lat: 33.9925, lon: -118.4658 },
  '90401': { lat: 34.0116, lon: -118.4967 },
  // San Francisco
  '94102': { lat: 37.7813, lon: -122.4167 },
  '94103': { lat: 37.7725, lon: -122.4110 },
  '94109': { lat: 37.7917, lon: -122.4218 },
  '94110': { lat: 37.7502, lon: -122.4154 },
  '94114': { lat: 37.7585, lon: -122.4352 },
  '94117': { lat: 37.7699, lon: -122.4425 },
  '94122': { lat: 37.7582, lon: -122.4840 },
  '94143': { lat: 37.7631, lon: -122.4586 },
  // Chicago
  '60601': { lat: 41.8819, lon: -87.6278 },
  '60602': { lat: 41.8833, lon: -87.6290 },
  '60610': { lat: 41.9027, lon: -87.6350 },
  '60611': { lat: 41.8924, lon: -87.6192 },
  '60614': { lat: 41.9214, lon: -87.6514 },
  '60657': { lat: 41.9397, lon: -87.6528 },
  // Houston
  '77001': { lat: 29.7604, lon: -95.3698 },
  '77002': { lat: 29.7561, lon: -95.3686 },
  '77019': { lat: 29.7572, lon: -95.4231 },
  '77030': { lat: 29.7066, lon: -95.4007 },
  // Phoenix
  '85001': { lat: 33.4484, lon: -112.0740 },
  '85004': { lat: 33.4513, lon: -112.0674 },
  '85006': { lat: 33.4672, lon: -112.0486 },
  '85016': { lat: 33.5109, lon: -112.0371 },
  // Boston
  '02101': { lat: 42.3601, lon: -71.0589 },
  '02108': { lat: 42.3573, lon: -71.0653 },
  '02114': { lat: 42.3619, lon: -71.0689 },
  '02115': { lat: 42.3425, lon: -71.0881 },
  '02116': { lat: 42.3489, lon: -71.0765 },
  '02199': { lat: 42.3471, lon: -71.0818 },
  '02215': { lat: 42.3474, lon: -71.1030 },
  // Seattle
  '98101': { lat: 47.6062, lon: -122.3321 },
  '98102': { lat: 47.6366, lon: -122.3220 },
  '98103': { lat: 47.6710, lon: -122.3430 },
  '98105': { lat: 47.6627, lon: -122.2871 },
  '98109': { lat: 47.6398, lon: -122.3470 },
  '98122': { lat: 47.6098, lon: -122.3010 },
  '98195': { lat: 47.6550, lon: -122.3060 },
  // Denver
  '80202': { lat: 39.7541, lon: -104.9960 },
  '80203': { lat: 39.7312, lon: -104.9740 },
  '80205': { lat: 39.7619, lon: -104.9644 },
  '80206': { lat: 39.7422, lon: -104.9452 },
  '80218': { lat: 39.7340, lon: -104.9612 },
  // Atlanta
  '30303': { lat: 33.7518, lon: -84.3911 },
  '30305': { lat: 33.8379, lon: -84.3850 },
  '30306': { lat: 33.7870, lon: -84.3550 },
  '30309': { lat: 33.7925, lon: -84.3855 },
  '30322': { lat: 33.7949, lon: -84.3232 },
  // Miami
  '33101': { lat: 25.7617, lon: -80.1918 },
  '33131': { lat: 25.7663, lon: -80.1886 },
  '33132': { lat: 25.7806, lon: -80.1800 },
  '33139': { lat: 25.7863, lon: -80.1341 },
  '33140': { lat: 25.8182, lon: -80.1358 },
  // Philadelphia
  '19102': { lat: 39.9524, lon: -75.1651 },
  '19103': { lat: 39.9527, lon: -75.1729 },
  '19104': { lat: 39.9567, lon: -75.1987 },
  '19106': { lat: 39.9479, lon: -75.1451 },
  // Dallas
  '75201': { lat: 32.7767, lon: -96.7970 },
  '75204': { lat: 32.8043, lon: -96.7877 },
  '75205': { lat: 32.8331, lon: -96.7984 },
  '75219': { lat: 32.8118, lon: -96.8136 },
  // Washington DC
  '20001': { lat: 38.9101, lon: -77.0180 },
  '20003': { lat: 38.8851, lon: -76.9964 },
  '20005': { lat: 38.9029, lon: -77.0309 },
  '20037': { lat: 38.9021, lon: -77.0490 },
  // Rhode Island - Providence area
  '02903': { lat: 41.8240, lon: -71.4128 },
  '02904': { lat: 41.8510, lon: -71.4367 },
  '02905': { lat: 41.8045, lon: -71.4211 },
  '02906': { lat: 41.8297, lon: -71.3956 },
  '02908': { lat: 41.8389, lon: -71.4365 },
  '02910': { lat: 41.7798, lon: -71.4547 },
  '02919': { lat: 41.8318, lon: -71.5198 },
};

/**
 * Synchronous ZIP code lookup (US only, for backward compatibility)
 */
function getCoordinatesForZipSync(zip: string): { lat: number; lon: number } | null {
  const normalizedZip = zip.trim().substring(0, 5);
  return US_ZIP_COORDINATES[normalizedZip] || null;
}

/**
 * Format phone number for international display
 * @param phone The phone number to format
 * @param countryCode ISO 3166-1 alpha-2 country code (default: 'US')
 */
export function formatPhoneNumber(
  phone: string | null | undefined,
  countryCode: string = 'US'
): string | null {
  if (!phone) return null;

  try {
    const phoneNumber = parsePhoneNumberFromString(phone, countryCode as CountryCode);
    if (phoneNumber && phoneNumber.isValid()) {
      // Return national format for same country, international for different
      return phoneNumber.formatNational();
    }
  } catch {
    // Fall back to basic formatting
  }

  // Fallback to basic US formatting if libphonenumber fails
  const digits = phone.replace(/\D/g, '');

  if (countryCode === 'US' || countryCode === 'CA') {
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    } else if (digits.length === 11 && digits.startsWith('1')) {
      return `(${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
    }
  }

  return phone;
}

/**
 * Format phone number for international display with country code
 */
export function formatPhoneNumberInternational(
  phone: string | null | undefined,
  countryCode: string = 'US'
): string | null {
  if (!phone) return null;

  try {
    const phoneNumber = parsePhoneNumberFromString(phone, countryCode as CountryCode);
    if (phoneNumber && phoneNumber.isValid()) {
      return phoneNumber.formatInternational();
    }
  } catch {
    // Fall back to raw phone number
  }

  return phone;
}

/**
 * Get the country's default distance unit
 */
export function getDefaultDistanceUnit(countryCode: string): DistanceUnit {
  // Countries that use miles
  const milesCountries = ['US', 'GB', 'LR', 'MM'];
  return milesCountries.includes(countryCode.toUpperCase()) ? 'mi' : 'km';
}

/**
 * Format distance with appropriate unit
 */
export function formatDistanceWithUnit(distance: number, unit: DistanceUnit): string {
  if (unit === 'mi') {
    if (distance < 0.1) {
      return `${Math.round(distance * 5280)} ft`;
    }
    return `${distance.toFixed(1)} mi`;
  } else {
    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`;
    }
    return `${distance.toFixed(1)} km`;
  }
}

// Country code to phone code mapping
export const COUNTRY_PHONE_CODES: Record<string, string> = {
  US: '+1',
  CA: '+1',
  GB: '+44',
  AU: '+61',
  DE: '+49',
  FR: '+33',
  JP: '+81',
  IN: '+91',
  BR: '+55',
  MX: '+52',
  ES: '+34',
  IT: '+39',
  NL: '+31',
  SG: '+65',
  NZ: '+64',
};

/**
 * Get phone code for a country
 */
export function getPhoneCodeForCountry(countryCode: string): string {
  return COUNTRY_PHONE_CODES[countryCode.toUpperCase()] || '';
}
