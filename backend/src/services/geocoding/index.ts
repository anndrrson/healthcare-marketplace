/**
 * Geocoding Service
 * Provides international postal code to coordinates resolution with caching
 */

import { GeocodingResult, GeocodingProvider, isValidPostalCode, DistanceUnit, BoundingBox } from './types.js';
import { GoogleMapsProvider } from './googleMapsProvider.js';
import { logger } from '../../utils/logger.js';

// Free ZIP code lookup using Zippopotam.us API (no API key required)
async function freeZipLookup(postalCode: string, countryCode: string): Promise<GeocodingResult | null> {
  try {
    const normalizedZip = postalCode.replace(/\s/g, '').substring(0, 5);
    const url = `https://api.zippopotam.us/${countryCode.toLowerCase()}/${normalizedZip}`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    if (data && data.places && data.places.length > 0) {
      const place = data.places[0];
      return {
        latitude: parseFloat(place.latitude),
        longitude: parseFloat(place.longitude),
        city: place['place name'],
        region: place.state,
        countryCode: countryCode.toUpperCase(),
        postalCode: normalizedZip,
      };
    }
    return null;
  } catch (error) {
    logger.debug({ postalCode, countryCode, error }, 'Free ZIP lookup failed');
    return null;
  }
}

// In-memory cache for geocoding results
const geocodeCache = new Map<string, { result: GeocodingResult; timestamp: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Fallback coordinates for major cities (used when API is unavailable)
const FALLBACK_COORDINATES: Record<string, Record<string, { lat: number; lon: number; city: string }>> = {
  US: {
    '10001': { lat: 40.7484, lon: -73.9967, city: 'New York' },
    '90210': { lat: 34.0901, lon: -118.4065, city: 'Beverly Hills' },
    '60601': { lat: 41.8819, lon: -87.6278, city: 'Chicago' },
    '77001': { lat: 29.7604, lon: -95.3698, city: 'Houston' },
    '85001': { lat: 33.4484, lon: -112.0740, city: 'Phoenix' },
  },
  GB: {
    'SW1A1AA': { lat: 51.5014, lon: -0.1419, city: 'London' },
    'SW1A2AA': { lat: 51.5010, lon: -0.1246, city: 'London' },
    'M11AE': { lat: 53.4808, lon: -2.2426, city: 'Manchester' },
    'B11AA': { lat: 52.4862, lon: -1.8904, city: 'Birmingham' },
    'EH11YZ': { lat: 55.9533, lon: -3.1883, city: 'Edinburgh' },
  },
  CA: {
    'M5V3L9': { lat: 43.6426, lon: -79.3871, city: 'Toronto' },
    'V6B1A1': { lat: 49.2827, lon: -123.1207, city: 'Vancouver' },
    'H2Y1C6': { lat: 45.5017, lon: -73.5673, city: 'Montreal' },
    'T2P0A1': { lat: 51.0447, lon: -114.0719, city: 'Calgary' },
    'K1A0B1': { lat: 45.4215, lon: -75.6972, city: 'Ottawa' },
  },
  AU: {
    '2000': { lat: -33.8688, lon: 151.2093, city: 'Sydney' },
    '3000': { lat: -37.8136, lon: 144.9631, city: 'Melbourne' },
    '4000': { lat: -27.4698, lon: 153.0251, city: 'Brisbane' },
    '6000': { lat: -31.9505, lon: 115.8605, city: 'Perth' },
    '5000': { lat: -34.9285, lon: 138.6007, city: 'Adelaide' },
  },
  DE: {
    '10115': { lat: 52.5200, lon: 13.4050, city: 'Berlin' },
    '80331': { lat: 48.1351, lon: 11.5820, city: 'Munich' },
    '20095': { lat: 53.5511, lon: 9.9937, city: 'Hamburg' },
    '50667': { lat: 50.9375, lon: 6.9603, city: 'Cologne' },
    '60311': { lat: 50.1109, lon: 8.6821, city: 'Frankfurt' },
  },
  FR: {
    '75001': { lat: 48.8606, lon: 2.3376, city: 'Paris' },
    '69001': { lat: 45.7640, lon: 4.8357, city: 'Lyon' },
    '13001': { lat: 43.2965, lon: 5.3698, city: 'Marseille' },
    '31000': { lat: 43.6047, lon: 1.4442, city: 'Toulouse' },
    '33000': { lat: 44.8378, lon: -0.5792, city: 'Bordeaux' },
  },
  JP: {
    '100-0001': { lat: 35.6762, lon: 139.6503, city: 'Tokyo' },
    '530-0001': { lat: 34.6937, lon: 135.5023, city: 'Osaka' },
    '460-0001': { lat: 35.1815, lon: 136.9066, city: 'Nagoya' },
    '812-0011': { lat: 33.5904, lon: 130.4017, city: 'Fukuoka' },
    '060-0001': { lat: 43.0618, lon: 141.3545, city: 'Sapporo' },
  },
  IN: {
    '110001': { lat: 28.6139, lon: 77.2090, city: 'New Delhi' },
    '400001': { lat: 18.9388, lon: 72.8354, city: 'Mumbai' },
    '560001': { lat: 12.9716, lon: 77.5946, city: 'Bangalore' },
    '600001': { lat: 13.0827, lon: 80.2707, city: 'Chennai' },
    '700001': { lat: 22.5726, lon: 88.3639, city: 'Kolkata' },
  },
  BR: {
    '01310-100': { lat: -23.5505, lon: -46.6333, city: 'São Paulo' },
    '20040-020': { lat: -22.9068, lon: -43.1729, city: 'Rio de Janeiro' },
    '70040-010': { lat: -15.7942, lon: -47.8822, city: 'Brasília' },
    '40015-970': { lat: -12.9714, lon: -38.5014, city: 'Salvador' },
    '30130-000': { lat: -19.9167, lon: -43.9345, city: 'Belo Horizonte' },
  },
  MX: {
    '06600': { lat: 19.4284, lon: -99.1680, city: 'Mexico City' },
    '44100': { lat: 20.6597, lon: -103.3496, city: 'Guadalajara' },
    '64000': { lat: 25.6866, lon: -100.3161, city: 'Monterrey' },
    '72000': { lat: 19.0414, lon: -98.2063, city: 'Puebla' },
    '22000': { lat: 32.5149, lon: -117.0382, city: 'Tijuana' },
  },
};

class GeocodingService {
  private provider: GeocodingProvider;

  constructor() {
    this.provider = new GoogleMapsProvider();
  }

  /**
   * Get coordinates for a postal code in a specific country
   */
  async getCoordinatesForPostalCode(
    postalCode: string,
    countryCode: string = 'US'
  ): Promise<GeocodingResult | null> {
    const normalizedPostal = this.normalizePostalCode(postalCode, countryCode);
    const normalizedCountry = countryCode.toUpperCase();
    const cacheKey = `${normalizedCountry}:${normalizedPostal}`;

    // Check cache first
    const cached = geocodeCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return { ...cached.result, source: 'cache' };
    }

    // Validate postal code format
    if (!isValidPostalCode(normalizedPostal, normalizedCountry)) {
      logger.warn({ postalCode: normalizedPostal, countryCode: normalizedCountry }, 'Invalid postal code format');
    }

    // Try the API provider (Google Maps)
    const result = await this.provider.geocode(normalizedPostal, normalizedCountry);
    if (result) {
      geocodeCache.set(cacheKey, { result, timestamp: Date.now() });
      return result;
    }

    // Try free Zippopotam.us API (works for US, GB, CA, AU, and many other countries)
    const freeResult = await freeZipLookup(normalizedPostal, normalizedCountry);
    if (freeResult) {
      geocodeCache.set(cacheKey, { result: freeResult, timestamp: Date.now() });
      return freeResult;
    }

    // Fall back to hardcoded coordinates
    const fallbackResult = this.getFallbackCoordinates(normalizedPostal, normalizedCountry);
    if (fallbackResult) {
      geocodeCache.set(cacheKey, { result: fallbackResult, timestamp: Date.now() });
      return fallbackResult;
    }

    return null;
  }

  /**
   * Normalize postal code format for a country
   */
  private normalizePostalCode(postalCode: string, countryCode: string): string {
    let normalized = postalCode.trim().toUpperCase();

    switch (countryCode.toUpperCase()) {
      case 'US':
        // Take only the 5-digit part of US ZIP codes
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 5);
        break;
      case 'GB':
        // Remove spaces from UK postcodes for matching
        normalized = normalized.replace(/\s+/g, '');
        break;
      case 'CA':
        // Normalize Canadian postal codes
        normalized = normalized.replace(/\s+/g, '').toUpperCase();
        break;
      case 'BR':
        // Normalize Brazilian CEP
        normalized = normalized.replace(/[^\d-]/g, '');
        break;
      case 'JP':
        // Normalize Japanese postal codes
        normalized = normalized.replace(/[^\d-]/g, '');
        if (normalized.length === 7 && !normalized.includes('-')) {
          normalized = `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
        }
        break;
    }

    return normalized;
  }

  /**
   * Get fallback coordinates from hardcoded data
   */
  private getFallbackCoordinates(postalCode: string, countryCode: string): GeocodingResult | null {
    const countryFallbacks = FALLBACK_COORDINATES[countryCode];
    if (!countryFallbacks) {
      return null;
    }

    const coords = countryFallbacks[postalCode];
    if (!coords) {
      return null;
    }

    return {
      latitude: coords.lat,
      longitude: coords.lon,
      city: coords.city,
      countryCode,
      postalCode,
      source: 'fallback',
    };
  }

  /**
   * Clear the geocoding cache
   */
  clearCache(): void {
    geocodeCache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; entries: number } {
    return {
      size: geocodeCache.size,
      entries: geocodeCache.size,
    };
  }
}

// Earth's radius constants
const EARTH_RADIUS_MILES = 3958.8;
const EARTH_RADIUS_KM = 6371;

/**
 * Calculate the Haversine distance between two points
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  unit: DistanceUnit = 'mi'
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const radius = unit === 'km' ? EARTH_RADIUS_KM : EARTH_RADIUS_MILES;
  const distance = radius * c;

  return Math.round(distance * 100) / 100;
}

/**
 * Calculate bounding box for a given center point and radius
 */
export function getBoundingBox(
  lat: number,
  lon: number,
  radius: number,
  unit: DistanceUnit = 'mi'
): BoundingBox {
  // Convert radius to miles if needed for calculation
  const radiusMiles = unit === 'km' ? radius * 0.621371 : radius;

  // Approximate degrees per mile
  const latDelta = radiusMiles / 69.0;
  const lonDelta = radiusMiles / (69.0 * Math.cos((lat * Math.PI) / 180));

  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLon: lon - lonDelta,
    maxLon: lon + lonDelta,
  };
}

/**
 * Convert distance between units
 */
export function convertDistance(distance: number, from: DistanceUnit, to: DistanceUnit): number {
  if (from === to) return distance;
  return from === 'mi' ? distance * 1.60934 : distance * 0.621371;
}

/**
 * Validate coordinates
 */
export function isValidCoordinates(lat: number, lon: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    !isNaN(lat) &&
    !isNaN(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

// Export singleton instance
export const geocodingService = new GeocodingService();

// Re-export types
export type { GeocodingResult, DistanceUnit, BoundingBox } from './types.js';
