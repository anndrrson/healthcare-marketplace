/**
 * Geocoding Service
 * Provides international postal code to coordinates resolution with caching
 */

import { GeocodingResult, GeocodingProvider, isValidPostalCode, DistanceUnit, BoundingBox } from './types.js';
import { GoogleMapsProvider } from './googleMapsProvider.js';
import { logger } from '../../utils/logger.js';

// Zippopotam API response type
interface ZippopotamResponse {
  places?: Array<{
    latitude: string;
    longitude: string;
    'place name': string;
    state: string;
  }>;
}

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

    const data = await response.json() as ZippopotamResponse;
    if (data && data.places && data.places.length > 0) {
      const place = data.places[0];
      return {
        latitude: parseFloat(place.latitude),
        longitude: parseFloat(place.longitude),
        city: place['place name'],
        region: place.state,
        countryCode: countryCode.toUpperCase(),
        postalCode: normalizedZip,
        source: 'api' as const,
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
// Expanded coverage with 20+ cities per major country
const FALLBACK_COORDINATES: Record<string, Record<string, { lat: number; lon: number; city: string }>> = {
  US: {
    '10001': { lat: 40.7484, lon: -73.9967, city: 'New York' },
    '10019': { lat: 40.7644, lon: -73.9857, city: 'New York' },
    '90210': { lat: 34.0901, lon: -118.4065, city: 'Beverly Hills' },
    '90001': { lat: 33.9425, lon: -118.2551, city: 'Los Angeles' },
    '60601': { lat: 41.8819, lon: -87.6278, city: 'Chicago' },
    '60611': { lat: 41.8922, lon: -87.6167, city: 'Chicago' },
    '77001': { lat: 29.7604, lon: -95.3698, city: 'Houston' },
    '85001': { lat: 33.4484, lon: -112.0740, city: 'Phoenix' },
    '19103': { lat: 39.9526, lon: -75.1652, city: 'Philadelphia' },
    '78201': { lat: 29.4241, lon: -98.4936, city: 'San Antonio' },
    '92101': { lat: 32.7157, lon: -117.1611, city: 'San Diego' },
    '75201': { lat: 32.7767, lon: -96.7970, city: 'Dallas' },
    '95101': { lat: 37.3382, lon: -121.8863, city: 'San Jose' },
    '78701': { lat: 30.2672, lon: -97.7431, city: 'Austin' },
    '32801': { lat: 28.5383, lon: -81.3792, city: 'Orlando' },
    '33101': { lat: 25.7617, lon: -80.1918, city: 'Miami' },
    '98101': { lat: 47.6062, lon: -122.3321, city: 'Seattle' },
    '80202': { lat: 39.7392, lon: -104.9903, city: 'Denver' },
    '02101': { lat: 42.3601, lon: -71.0589, city: 'Boston' },
    '30301': { lat: 33.7490, lon: -84.3880, city: 'Atlanta' },
  },
  GB: {
    'SW1A1AA': { lat: 51.5014, lon: -0.1419, city: 'London' },
    'SW1A2AA': { lat: 51.5010, lon: -0.1246, city: 'London' },
    'EC1A1BB': { lat: 51.5188, lon: -0.0875, city: 'London' },
    'W1A1AA': { lat: 51.5074, lon: -0.1278, city: 'London' },
    'M11AE': { lat: 53.4808, lon: -2.2426, city: 'Manchester' },
    'M32JA': { lat: 53.4793, lon: -2.2451, city: 'Manchester' },
    'B11AA': { lat: 52.4862, lon: -1.8904, city: 'Birmingham' },
    'B31AA': { lat: 52.4774, lon: -1.8983, city: 'Birmingham' },
    'EH11YZ': { lat: 55.9533, lon: -3.1883, city: 'Edinburgh' },
    'G11AA': { lat: 55.8642, lon: -4.2518, city: 'Glasgow' },
    'LS11AA': { lat: 53.7997, lon: -1.5492, city: 'Leeds' },
    'S11AA': { lat: 53.3811, lon: -1.4701, city: 'Sheffield' },
    'L11AA': { lat: 53.4084, lon: -2.9916, city: 'Liverpool' },
    'BS11AA': { lat: 51.4545, lon: -2.5879, city: 'Bristol' },
    'NE11AA': { lat: 54.9783, lon: -1.6178, city: 'Newcastle' },
    'CF101AA': { lat: 51.4816, lon: -3.1791, city: 'Cardiff' },
    'BT11AA': { lat: 54.5973, lon: -5.9301, city: 'Belfast' },
    'CB11AA': { lat: 52.2053, lon: 0.1218, city: 'Cambridge' },
    'OX11AA': { lat: 51.7520, lon: -1.2577, city: 'Oxford' },
    'BA11AA': { lat: 51.3811, lon: -2.3590, city: 'Bath' },
  },
  CA: {
    'M5V3L9': { lat: 43.6426, lon: -79.3871, city: 'Toronto' },
    'M5H2N2': { lat: 43.6544, lon: -79.3807, city: 'Toronto' },
    'V6B1A1': { lat: 49.2827, lon: -123.1207, city: 'Vancouver' },
    'V6C1E1': { lat: 49.2868, lon: -123.1189, city: 'Vancouver' },
    'H2Y1C6': { lat: 45.5017, lon: -73.5673, city: 'Montreal' },
    'H3B1A1': { lat: 45.5025, lon: -73.5694, city: 'Montreal' },
    'T2P0A1': { lat: 51.0447, lon: -114.0719, city: 'Calgary' },
    'T2G0A1': { lat: 51.0451, lon: -114.0631, city: 'Calgary' },
    'K1A0B1': { lat: 45.4215, lon: -75.6972, city: 'Ottawa' },
    'T5J0A1': { lat: 53.5461, lon: -113.4938, city: 'Edmonton' },
    'R3C0A1': { lat: 49.8951, lon: -97.1384, city: 'Winnipeg' },
    'E1C0A1': { lat: 46.0878, lon: -64.7782, city: 'Moncton' },
    'G1R0A1': { lat: 46.8139, lon: -71.2080, city: 'Quebec City' },
    'B3J0A1': { lat: 44.6488, lon: -63.5752, city: 'Halifax' },
    'S4P0A1': { lat: 50.4452, lon: -104.6189, city: 'Regina' },
    'S7K0A1': { lat: 52.1332, lon: -106.6700, city: 'Saskatoon' },
    'V8W0A1': { lat: 48.4284, lon: -123.3656, city: 'Victoria' },
    'A1C0A1': { lat: 47.5615, lon: -52.7126, city: 'St. John\'s' },
    'N6A0A1': { lat: 42.9849, lon: -81.2497, city: 'London' },
    'L5A0A1': { lat: 43.5890, lon: -79.6441, city: 'Mississauga' },
  },
  AU: {
    '2000': { lat: -33.8688, lon: 151.2093, city: 'Sydney' },
    '2010': { lat: -33.8785, lon: 151.2153, city: 'Sydney' },
    '2060': { lat: -33.8361, lon: 151.2082, city: 'Sydney' },
    '3000': { lat: -37.8136, lon: 144.9631, city: 'Melbourne' },
    '3004': { lat: -37.8316, lon: 144.9727, city: 'Melbourne' },
    '4000': { lat: -27.4698, lon: 153.0251, city: 'Brisbane' },
    '4101': { lat: -27.4850, lon: 153.0283, city: 'Brisbane' },
    '6000': { lat: -31.9505, lon: 115.8605, city: 'Perth' },
    '6005': { lat: -31.9535, lon: 115.8570, city: 'Perth' },
    '5000': { lat: -34.9285, lon: 138.6007, city: 'Adelaide' },
    '5006': { lat: -34.9214, lon: 138.5996, city: 'Adelaide' },
    '2600': { lat: -35.2809, lon: 149.1300, city: 'Canberra' },
    '7000': { lat: -42.8821, lon: 147.3272, city: 'Hobart' },
    '0800': { lat: -12.4634, lon: 130.8456, city: 'Darwin' },
    '2300': { lat: -32.9283, lon: 151.7817, city: 'Newcastle' },
    '4217': { lat: -28.0027, lon: 153.4145, city: 'Gold Coast' },
    '4558': { lat: -26.6500, lon: 153.0667, city: 'Sunshine Coast' },
    '3220': { lat: -38.1499, lon: 144.3617, city: 'Geelong' },
    '2500': { lat: -34.4278, lon: 150.8931, city: 'Wollongong' },
    '4810': { lat: -19.2590, lon: 146.8169, city: 'Townsville' },
  },
  DE: {
    '10115': { lat: 52.5200, lon: 13.4050, city: 'Berlin' },
    '10117': { lat: 52.5163, lon: 13.3777, city: 'Berlin' },
    '10178': { lat: 52.5186, lon: 13.4081, city: 'Berlin' },
    '80331': { lat: 48.1351, lon: 11.5820, city: 'Munich' },
    '80333': { lat: 48.1374, lon: 11.5755, city: 'Munich' },
    '20095': { lat: 53.5511, lon: 9.9937, city: 'Hamburg' },
    '20354': { lat: 53.5579, lon: 9.9911, city: 'Hamburg' },
    '50667': { lat: 50.9375, lon: 6.9603, city: 'Cologne' },
    '50668': { lat: 50.9422, lon: 6.9578, city: 'Cologne' },
    '60311': { lat: 50.1109, lon: 8.6821, city: 'Frankfurt' },
    '60313': { lat: 50.1136, lon: 8.6797, city: 'Frankfurt' },
    '70173': { lat: 48.7758, lon: 9.1829, city: 'Stuttgart' },
    '40210': { lat: 51.2277, lon: 6.7735, city: 'Düsseldorf' },
    '44135': { lat: 51.5136, lon: 7.4653, city: 'Dortmund' },
    '45127': { lat: 51.4556, lon: 7.0116, city: 'Essen' },
    '28195': { lat: 53.0793, lon: 8.8017, city: 'Bremen' },
    '01067': { lat: 51.0504, lon: 13.7373, city: 'Dresden' },
    '04103': { lat: 51.3397, lon: 12.3731, city: 'Leipzig' },
    '30159': { lat: 52.3759, lon: 9.7320, city: 'Hanover' },
    '90402': { lat: 49.4521, lon: 11.0767, city: 'Nuremberg' },
  },
  FR: {
    '75001': { lat: 48.8606, lon: 2.3376, city: 'Paris' },
    '75002': { lat: 48.8674, lon: 2.3418, city: 'Paris' },
    '75008': { lat: 48.8744, lon: 2.3108, city: 'Paris' },
    '75016': { lat: 48.8628, lon: 2.2759, city: 'Paris' },
    '69001': { lat: 45.7640, lon: 4.8357, city: 'Lyon' },
    '69002': { lat: 45.7525, lon: 4.8325, city: 'Lyon' },
    '13001': { lat: 43.2965, lon: 5.3698, city: 'Marseille' },
    '13002': { lat: 43.3028, lon: 5.3655, city: 'Marseille' },
    '31000': { lat: 43.6047, lon: 1.4442, city: 'Toulouse' },
    '33000': { lat: 44.8378, lon: -0.5792, city: 'Bordeaux' },
    '59000': { lat: 50.6292, lon: 3.0573, city: 'Lille' },
    '06000': { lat: 43.7102, lon: 7.2620, city: 'Nice' },
    '44000': { lat: 47.2184, lon: -1.5536, city: 'Nantes' },
    '67000': { lat: 48.5734, lon: 7.7521, city: 'Strasbourg' },
    '34000': { lat: 43.6108, lon: 3.8767, city: 'Montpellier' },
    '35000': { lat: 48.1173, lon: -1.6778, city: 'Rennes' },
    '76000': { lat: 49.4432, lon: 1.0993, city: 'Rouen' },
    '21000': { lat: 47.3220, lon: 5.0415, city: 'Dijon' },
    '51100': { lat: 49.2583, lon: 4.0317, city: 'Reims' },
    '37000': { lat: 47.3941, lon: 0.6848, city: 'Tours' },
  },
  JP: {
    '100-0001': { lat: 35.6762, lon: 139.6503, city: 'Tokyo' },
    '100-0005': { lat: 35.6814, lon: 139.7642, city: 'Tokyo' },
    '150-0001': { lat: 35.6585, lon: 139.7013, city: 'Tokyo' },
    '160-0022': { lat: 35.6938, lon: 139.7034, city: 'Tokyo' },
    '530-0001': { lat: 34.6937, lon: 135.5023, city: 'Osaka' },
    '530-0011': { lat: 34.7025, lon: 135.4957, city: 'Osaka' },
    '460-0001': { lat: 35.1815, lon: 136.9066, city: 'Nagoya' },
    '812-0011': { lat: 33.5904, lon: 130.4017, city: 'Fukuoka' },
    '060-0001': { lat: 43.0618, lon: 141.3545, city: 'Sapporo' },
    '980-0021': { lat: 38.2682, lon: 140.8694, city: 'Sendai' },
    '730-0011': { lat: 34.3853, lon: 132.4553, city: 'Hiroshima' },
    '220-0011': { lat: 35.4437, lon: 139.6380, city: 'Yokohama' },
    '650-0001': { lat: 34.6901, lon: 135.1955, city: 'Kobe' },
    '600-8001': { lat: 34.9858, lon: 135.7588, city: 'Kyoto' },
    '330-0063': { lat: 35.8617, lon: 139.6455, city: 'Saitama' },
    '260-0013': { lat: 35.6073, lon: 140.1063, city: 'Chiba' },
    '950-0088': { lat: 37.9161, lon: 139.0364, city: 'Niigata' },
    '920-0962': { lat: 36.5944, lon: 136.6256, city: 'Kanazawa' },
    '770-0831': { lat: 34.0657, lon: 134.5593, city: 'Tokushima' },
    '900-0015': { lat: 26.2124, lon: 127.6809, city: 'Naha' },
  },
  IN: {
    '110001': { lat: 28.6139, lon: 77.2090, city: 'New Delhi' },
    '110002': { lat: 28.6304, lon: 77.2177, city: 'New Delhi' },
    '110011': { lat: 28.5921, lon: 77.2120, city: 'New Delhi' },
    '400001': { lat: 18.9388, lon: 72.8354, city: 'Mumbai' },
    '400020': { lat: 18.9647, lon: 72.8258, city: 'Mumbai' },
    '560001': { lat: 12.9716, lon: 77.5946, city: 'Bangalore' },
    '560008': { lat: 12.9790, lon: 77.5913, city: 'Bangalore' },
    '600001': { lat: 13.0827, lon: 80.2707, city: 'Chennai' },
    '600002': { lat: 13.0878, lon: 80.2785, city: 'Chennai' },
    '700001': { lat: 22.5726, lon: 88.3639, city: 'Kolkata' },
    '700016': { lat: 22.5356, lon: 88.3580, city: 'Kolkata' },
    '500001': { lat: 17.3850, lon: 78.4867, city: 'Hyderabad' },
    '380001': { lat: 23.0225, lon: 72.5714, city: 'Ahmedabad' },
    '411001': { lat: 18.5204, lon: 73.8567, city: 'Pune' },
    '302001': { lat: 26.9124, lon: 75.7873, city: 'Jaipur' },
    '226001': { lat: 26.8467, lon: 80.9462, city: 'Lucknow' },
    '440001': { lat: 21.1458, lon: 79.0882, city: 'Nagpur' },
    '462001': { lat: 23.2599, lon: 77.4126, city: 'Bhopal' },
    '682001': { lat: 9.9312, lon: 76.2673, city: 'Kochi' },
    '641001': { lat: 11.0168, lon: 76.9558, city: 'Coimbatore' },
  },
  BR: {
    '01310-100': { lat: -23.5505, lon: -46.6333, city: 'São Paulo' },
    '01310-000': { lat: -23.5613, lon: -46.6560, city: 'São Paulo' },
    '04543-000': { lat: -23.5944, lon: -46.6858, city: 'São Paulo' },
    '20040-020': { lat: -22.9068, lon: -43.1729, city: 'Rio de Janeiro' },
    '20040-000': { lat: -22.9035, lon: -43.1822, city: 'Rio de Janeiro' },
    '70040-010': { lat: -15.7942, lon: -47.8822, city: 'Brasília' },
    '40015-970': { lat: -12.9714, lon: -38.5014, city: 'Salvador' },
    '30130-000': { lat: -19.9167, lon: -43.9345, city: 'Belo Horizonte' },
    '80010-000': { lat: -25.4284, lon: -49.2733, city: 'Curitiba' },
    '60060-440': { lat: -3.7172, lon: -38.5247, city: 'Fortaleza' },
    '90010-000': { lat: -30.0346, lon: -51.2177, city: 'Porto Alegre' },
    '50010-000': { lat: -8.0476, lon: -34.8770, city: 'Recife' },
    '66010-020': { lat: -1.4558, lon: -48.4902, city: 'Belém' },
    '69010-060': { lat: -3.1190, lon: -60.0217, city: 'Manaus' },
    '74010-010': { lat: -16.6869, lon: -49.2648, city: 'Goiânia' },
    '65010-070': { lat: -2.5307, lon: -44.3068, city: 'São Luís' },
    '78005-400': { lat: -15.5989, lon: -56.0949, city: 'Cuiabá' },
    '59010-000': { lat: -5.7945, lon: -35.2110, city: 'Natal' },
    '79002-000': { lat: -20.4697, lon: -54.6201, city: 'Campo Grande' },
    '64000-060': { lat: -5.0892, lon: -42.8016, city: 'Teresina' },
  },
  MX: {
    '06600': { lat: 19.4284, lon: -99.1680, city: 'Mexico City' },
    '06700': { lat: 19.4126, lon: -99.1716, city: 'Mexico City' },
    '11000': { lat: 19.4350, lon: -99.2017, city: 'Mexico City' },
    '44100': { lat: 20.6597, lon: -103.3496, city: 'Guadalajara' },
    '44600': { lat: 20.6736, lon: -103.3535, city: 'Guadalajara' },
    '64000': { lat: 25.6866, lon: -100.3161, city: 'Monterrey' },
    '64700': { lat: 25.6714, lon: -100.3089, city: 'Monterrey' },
    '72000': { lat: 19.0414, lon: -98.2063, city: 'Puebla' },
    '22000': { lat: 32.5149, lon: -117.0382, city: 'Tijuana' },
    '37000': { lat: 21.1619, lon: -101.6636, city: 'León' },
    '83000': { lat: 29.0729, lon: -110.9559, city: 'Hermosillo' },
    '91000': { lat: 19.5438, lon: -96.9102, city: 'Xalapa' },
    '97000': { lat: 20.9674, lon: -89.5926, city: 'Mérida' },
    '20000': { lat: 21.8853, lon: -102.2916, city: 'Aguascalientes' },
    '58000': { lat: 19.7060, lon: -101.1950, city: 'Morelia' },
    '34000': { lat: 24.0277, lon: -104.6532, city: 'Durango' },
    '77500': { lat: 21.1619, lon: -86.8515, city: 'Cancún' },
    '80000': { lat: 24.8091, lon: -107.3940, city: 'Culiacán' },
    '31000': { lat: 28.6353, lon: -106.0889, city: 'Chihuahua' },
    '76000': { lat: 20.5888, lon: -100.3899, city: 'Querétaro' },
  },
  // Additional countries with expanded coverage
  ES: {
    '28001': { lat: 40.4168, lon: -3.7038, city: 'Madrid' },
    '28014': { lat: 40.4125, lon: -3.6934, city: 'Madrid' },
    '08001': { lat: 41.3851, lon: 2.1734, city: 'Barcelona' },
    '08002': { lat: 41.3818, lon: 2.1685, city: 'Barcelona' },
    '46001': { lat: 39.4699, lon: -0.3763, city: 'Valencia' },
    '41001': { lat: 37.3891, lon: -5.9845, city: 'Seville' },
    '48001': { lat: 43.2630, lon: -2.9350, city: 'Bilbao' },
    '29001': { lat: 36.7213, lon: -4.4214, city: 'Málaga' },
    '50001': { lat: 41.6488, lon: -0.8891, city: 'Zaragoza' },
    '15001': { lat: 43.3623, lon: -8.4115, city: 'A Coruña' },
  },
  IT: {
    '00100': { lat: 41.9028, lon: 12.4964, city: 'Rome' },
    '00184': { lat: 41.8967, lon: 12.4822, city: 'Rome' },
    '20121': { lat: 45.4642, lon: 9.1900, city: 'Milan' },
    '20122': { lat: 45.4654, lon: 9.1859, city: 'Milan' },
    '80100': { lat: 40.8518, lon: 14.2681, city: 'Naples' },
    '10121': { lat: 45.0703, lon: 7.6869, city: 'Turin' },
    '50121': { lat: 43.7696, lon: 11.2558, city: 'Florence' },
    '40121': { lat: 44.4949, lon: 11.3426, city: 'Bologna' },
    '16121': { lat: 44.4056, lon: 8.9463, city: 'Genoa' },
    '90100': { lat: 38.1157, lon: 13.3615, city: 'Palermo' },
  },
  NL: {
    '1011AB': { lat: 52.3676, lon: 4.9041, city: 'Amsterdam' },
    '1012AB': { lat: 52.3702, lon: 4.8952, city: 'Amsterdam' },
    '3011AA': { lat: 51.9225, lon: 4.4792, city: 'Rotterdam' },
    '2511AA': { lat: 52.0705, lon: 4.3007, city: 'The Hague' },
    '3511AA': { lat: 52.0907, lon: 5.1214, city: 'Utrecht' },
    '5611AA': { lat: 51.4416, lon: 5.4697, city: 'Eindhoven' },
    '9711AA': { lat: 53.2194, lon: 6.5665, city: 'Groningen' },
    '6211AA': { lat: 50.8514, lon: 5.6910, city: 'Maastricht' },
    '7411AA': { lat: 52.2215, lon: 6.8937, city: 'Enschede' },
    '5038AA': { lat: 51.5555, lon: 5.0913, city: 'Tilburg' },
  },
  SG: {
    '238823': { lat: 1.2897, lon: 103.8501, city: 'Singapore' },
    '018956': { lat: 1.2789, lon: 103.8536, city: 'Singapore' },
    '048619': { lat: 1.2913, lon: 103.8494, city: 'Singapore' },
    '179101': { lat: 1.3038, lon: 103.8328, city: 'Singapore' },
    '307683': { lat: 1.3048, lon: 103.8318, city: 'Singapore' },
    '389673': { lat: 1.3119, lon: 103.8622, city: 'Singapore' },
    '408600': { lat: 1.2955, lon: 103.7890, city: 'Singapore' },
    '509950': { lat: 1.3407, lon: 103.7484, city: 'Singapore' },
    '569933': { lat: 1.3520, lon: 103.9440, city: 'Singapore' },
    '658065': { lat: 1.2729, lon: 103.8225, city: 'Singapore' },
  },
  NZ: {
    '1010': { lat: -36.8485, lon: 174.7633, city: 'Auckland' },
    '1011': { lat: -36.8509, lon: 174.7645, city: 'Auckland' },
    '6011': { lat: -41.2865, lon: 174.7762, city: 'Wellington' },
    '8011': { lat: -43.5321, lon: 172.6362, city: 'Christchurch' },
    '4010': { lat: -37.7870, lon: 175.2793, city: 'Hamilton' },
    '3010': { lat: -38.1368, lon: 176.2497, city: 'Rotorua' },
    '9016': { lat: -45.8788, lon: 170.5028, city: 'Dunedin' },
    '4410': { lat: -39.4928, lon: 176.9120, city: 'Napier' },
    '4500': { lat: -39.9308, lon: 175.0538, city: 'Palmerston North' },
    '3015': { lat: -37.6878, lon: 176.1651, city: 'Tauranga' },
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
   * Supports 20+ country-specific formats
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
        // Normalize Canadian postal codes (A1A 1A1 format)
        normalized = normalized.replace(/\s+/g, '').toUpperCase();
        break;

      case 'BR':
        // Normalize Brazilian CEP (XXXXX-XXX format)
        normalized = normalized.replace(/[^\d-]/g, '');
        if (normalized.length === 8 && !normalized.includes('-')) {
          normalized = `${normalized.slice(0, 5)}-${normalized.slice(5)}`;
        }
        break;

      case 'JP':
        // Normalize Japanese postal codes (XXX-XXXX format)
        normalized = normalized.replace(/[^\d-]/g, '');
        if (normalized.length === 7 && !normalized.includes('-')) {
          normalized = `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
        }
        break;

      case 'DE':
        // German postal codes are 5 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 5);
        break;

      case 'FR':
        // French postal codes are 5 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 5);
        break;

      case 'ES':
        // Spanish postal codes are 5 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 5);
        break;

      case 'IT':
        // Italian postal codes are 5 digits (CAP)
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 5);
        break;

      case 'NL':
        // Dutch postal codes: 4 digits + 2 letters (1234 AB format)
        normalized = normalized.replace(/\s+/g, '');
        break;

      case 'AU':
        // Australian postal codes are 4 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 4);
        break;

      case 'NZ':
        // New Zealand postal codes are 4 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 4);
        break;

      case 'SG':
        // Singapore postal codes are 6 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 6);
        break;

      case 'IN':
        // Indian PIN codes are 6 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 6);
        break;

      case 'MX':
        // Mexican postal codes are 5 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 5);
        break;

      case 'KR':
        // South Korean postal codes are 5 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 5);
        break;

      case 'CN':
        // Chinese postal codes are 6 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 6);
        break;

      case 'RU':
        // Russian postal codes are 6 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 6);
        break;

      case 'PL':
        // Polish postal codes: XX-XXX format
        normalized = normalized.replace(/[^\d-]/g, '');
        if (normalized.length === 5 && !normalized.includes('-')) {
          normalized = `${normalized.slice(0, 2)}-${normalized.slice(2)}`;
        }
        break;

      case 'SE':
        // Swedish postal codes: XXX XX format (5 digits)
        normalized = normalized.replace(/\s+/g, '').replace(/[^\d]/g, '').substring(0, 5);
        break;

      case 'CH':
        // Swiss postal codes are 4 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 4);
        break;

      case 'AT':
        // Austrian postal codes are 4 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 4);
        break;

      case 'BE':
        // Belgian postal codes are 4 digits
        normalized = normalized.replace(/[^\d]/g, '').substring(0, 4);
        break;

      case 'PT':
        // Portuguese postal codes: XXXX-XXX format
        normalized = normalized.replace(/[^\d-]/g, '');
        if (normalized.length === 7 && !normalized.includes('-')) {
          normalized = `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
        }
        break;

      default:
        // Default: remove common separators and trim
        normalized = normalized.replace(/\s+/g, '').trim();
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
