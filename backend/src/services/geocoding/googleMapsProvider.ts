/**
 * Google Maps Geocoding Provider
 * Uses Google Maps Geocoding API for international postal code resolution
 */

import { GeocodingProvider, GeocodingResult } from './types.js';
import { logger } from '../../utils/logger.js';

export class GoogleMapsProvider implements GeocodingProvider {
  name = 'google-maps';
  private apiKey: string;
  private baseUrl = 'https://maps.googleapis.com/maps/api/geocode/json';

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.GOOGLE_MAPS_API_KEY || '';
  }

  async geocode(postalCode: string, countryCode: string): Promise<GeocodingResult | null> {
    if (!this.apiKey) {
      logger.warn('Google Maps API key not configured, geocoding disabled');
      return null;
    }

    try {
      const address = `${postalCode}, ${countryCode}`;
      const url = new URL(this.baseUrl);
      url.searchParams.set('address', address);
      url.searchParams.set('key', this.apiKey);
      url.searchParams.set('components', `country:${countryCode}|postal_code:${postalCode}`);

      const response = await fetch(url.toString());

      if (!response.ok) {
        logger.error({ status: response.status }, 'Google Maps API request failed');
        return null;
      }

      const data = await response.json() as GoogleMapsResponse;

      if (data.status === 'ZERO_RESULTS' || !data.results || data.results.length === 0) {
        logger.debug({ postalCode, countryCode }, 'No geocoding results found');
        return null;
      }

      if (data.status !== 'OK') {
        logger.error({ status: data.status, error: data.error_message }, 'Google Maps API error');
        return null;
      }

      const result = data.results[0];
      const location = result.geometry.location;

      // Extract address components
      let city: string | undefined;
      let region: string | undefined;
      let extractedPostalCode: string | undefined;
      let extractedCountry: string | undefined;

      for (const component of result.address_components) {
        if (component.types.includes('locality')) {
          city = component.long_name;
        } else if (component.types.includes('administrative_area_level_1')) {
          region = component.short_name;
        } else if (component.types.includes('postal_code')) {
          extractedPostalCode = component.long_name;
        } else if (component.types.includes('country')) {
          extractedCountry = component.short_name;
        }
      }

      return {
        latitude: location.lat,
        longitude: location.lng,
        formattedAddress: result.formatted_address,
        city,
        region,
        countryCode: extractedCountry || countryCode,
        postalCode: extractedPostalCode || postalCode,
        source: 'api',
      };
    } catch (error) {
      logger.error({ err: error, postalCode, countryCode }, 'Geocoding request failed');
      return null;
    }
  }

  async reverseGeocode(latitude: number, longitude: number): Promise<GeocodingResult | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const url = new URL(this.baseUrl);
      url.searchParams.set('latlng', `${latitude},${longitude}`);
      url.searchParams.set('key', this.apiKey);

      const response = await fetch(url.toString());

      if (!response.ok) {
        return null;
      }

      const data = await response.json() as GoogleMapsResponse;

      if (data.status !== 'OK' || !data.results || data.results.length === 0) {
        return null;
      }

      const result = data.results[0];

      let city: string | undefined;
      let region: string | undefined;
      let postalCode: string | undefined;
      let countryCode: string | undefined;

      for (const component of result.address_components) {
        if (component.types.includes('locality')) {
          city = component.long_name;
        } else if (component.types.includes('administrative_area_level_1')) {
          region = component.short_name;
        } else if (component.types.includes('postal_code')) {
          postalCode = component.long_name;
        } else if (component.types.includes('country')) {
          countryCode = component.short_name;
        }
      }

      return {
        latitude,
        longitude,
        formattedAddress: result.formatted_address,
        city,
        region,
        countryCode: countryCode || '',
        postalCode: postalCode || '',
        source: 'api',
      };
    } catch (error) {
      logger.error({ err: error, latitude, longitude }, 'Reverse geocoding failed');
      return null;
    }
  }
}

// Google Maps API response types
interface GoogleMapsResponse {
  status: 'OK' | 'ZERO_RESULTS' | 'OVER_QUERY_LIMIT' | 'REQUEST_DENIED' | 'INVALID_REQUEST' | 'UNKNOWN_ERROR';
  results: GoogleMapsResult[];
  error_message?: string;
}

interface GoogleMapsResult {
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
    location_type: string;
    viewport: {
      northeast: { lat: number; lng: number };
      southwest: { lat: number; lng: number };
    };
  };
  address_components: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
  place_id: string;
  types: string[];
}
