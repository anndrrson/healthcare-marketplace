/**
 * Geocoding Service Types
 * International postal code to coordinates resolution
 */

export interface GeocodingResult {
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  city?: string;
  region?: string;
  countryCode: string;
  postalCode: string;
  source: 'cache' | 'api' | 'fallback';
}

export interface GeocodingError {
  code: 'NOT_FOUND' | 'INVALID_INPUT' | 'API_ERROR' | 'RATE_LIMITED';
  message: string;
}

export interface GeocodingProvider {
  name: string;
  geocode(postalCode: string, countryCode: string): Promise<GeocodingResult | null>;
  reverseGeocode?(latitude: number, longitude: number): Promise<GeocodingResult | null>;
}

export interface GeocodingCache {
  get(key: string): Promise<GeocodingResult | null>;
  set(key: string, value: GeocodingResult, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
}

export type DistanceUnit = 'mi' | 'km';

export interface DistanceResult {
  distance: number;
  unit: DistanceUnit;
}

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

// Country-specific postal code formats
export const POSTAL_CODE_FORMATS: Record<string, RegExp> = {
  US: /^\d{5}(-\d{4})?$/,
  GB: /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i,
  CA: /^[A-Z]\d[A-Z]\s*\d[A-Z]\d$/i,
  AU: /^\d{4}$/,
  DE: /^\d{5}$/,
  FR: /^\d{5}$/,
  JP: /^\d{3}-?\d{4}$/,
  IN: /^\d{6}$/,
  BR: /^\d{5}-?\d{3}$/,
  MX: /^\d{5}$/,
  ES: /^\d{5}$/,
  IT: /^\d{5}$/,
  NL: /^\d{4}\s*[A-Z]{2}$/i,
  SG: /^\d{6}$/,
  NZ: /^\d{4}$/,
};

// Validate postal code format for a country
export function isValidPostalCode(postalCode: string, countryCode: string): boolean {
  const format = POSTAL_CODE_FORMATS[countryCode.toUpperCase()];
  if (!format) {
    // Allow any format for countries without defined patterns
    return postalCode.length > 0 && postalCode.length <= 20;
  }
  return format.test(postalCode.trim());
}
