/**
 * Mock Database for Testing
 * This provides an in-memory database for testing without PostgreSQL
 */

import { v4 as uuidv4 } from 'uuid';

// Mock data store
const store = {
  doctors: new Map<string, any>(),
  specialties: [] as any[],
  insurance: [] as any[],
  bookings: new Map<string, any>(),
  availability: new Map<string, any[]>(),
  searches: [] as any[],
  countries: [] as any[],
  credentialSystems: [] as any[],
};

// Initialize with sample data
function initializeMockData() {
  // Add countries
  store.countries = [
    { code: 'US', name: 'United States', phone_code: '+1', distance_unit: 'mi', locale: 'en-US' },
    { code: 'GB', name: 'United Kingdom', phone_code: '+44', distance_unit: 'mi', locale: 'en-GB' },
    { code: 'CA', name: 'Canada', phone_code: '+1', distance_unit: 'km', locale: 'en-CA' },
    { code: 'AU', name: 'Australia', phone_code: '+61', distance_unit: 'km', locale: 'en-AU' },
    { code: 'DE', name: 'Germany', phone_code: '+49', distance_unit: 'km', locale: 'de-DE' },
    { code: 'FR', name: 'France', phone_code: '+33', distance_unit: 'km', locale: 'fr-FR' },
    { code: 'JP', name: 'Japan', phone_code: '+81', distance_unit: 'km', locale: 'ja-JP' },
    { code: 'IN', name: 'India', phone_code: '+91', distance_unit: 'km', locale: 'en-IN' },
    { code: 'BR', name: 'Brazil', phone_code: '+55', distance_unit: 'km', locale: 'pt-BR' },
    { code: 'MX', name: 'Mexico', phone_code: '+52', distance_unit: 'km', locale: 'es-MX' },
  ];

  // Add credential systems
  store.credentialSystems = [
    { id: 1, country_code: 'US', system_name: 'National Provider Identifier', system_code: 'NPI' },
    { id: 2, country_code: 'GB', system_name: 'General Medical Council', system_code: 'GMC' },
    { id: 3, country_code: 'CA', system_name: 'College of Physicians Ontario', system_code: 'CPSO' },
    { id: 4, country_code: 'AU', system_name: 'AHPRA', system_code: 'AHPRA' },
    { id: 5, country_code: 'DE', system_name: 'Bundesärztekammer', system_code: 'BAK' },
    { id: 6, country_code: 'FR', system_name: 'RPPS', system_code: 'RPPS' },
    { id: 7, country_code: 'JP', system_name: 'MHLW', system_code: 'MHLW' },
    { id: 8, country_code: 'IN', system_name: 'National Medical Commission', system_code: 'NMC' },
    { id: 9, country_code: 'BR', system_name: 'CRM', system_code: 'CRM' },
    { id: 10, country_code: 'MX', system_name: 'Cédula Profesional', system_code: 'CEDPROF' },
  ];

  // Add specialties
  store.specialties = [
    { id: 1, name: 'Family Medicine', category: 'Primary Care' },
    { id: 2, name: 'Internal Medicine', category: 'Primary Care' },
    { id: 3, name: 'Cardiology', category: 'Specialist' },
    { id: 4, name: 'Dermatology', category: 'Specialist' },
    { id: 5, name: 'Pediatrics', category: 'Primary Care' },
    { id: 6, name: 'Orthopedics', category: 'Specialist' },
    { id: 7, name: 'Neurology', category: 'Specialist' },
    { id: 8, name: 'Psychiatry', category: 'Mental Health' },
    { id: 9, name: 'General Practice', category: 'Primary Care' },
    { id: 10, name: 'Oncology', category: 'Specialist' },
  ];

  // Add insurance providers (with country codes)
  store.insurance = [
    // US Insurance
    { id: 1, name: 'Aetna', country_code: 'US' },
    { id: 2, name: 'Blue Cross Blue Shield', country_code: 'US' },
    { id: 3, name: 'Cigna', country_code: 'US' },
    { id: 4, name: 'UnitedHealthcare', country_code: 'US' },
    { id: 5, name: 'Humana', country_code: 'US' },
    { id: 6, name: 'Kaiser Permanente', country_code: 'US' },
    // UK Insurance
    { id: 10, name: 'NHS', country_code: 'GB', is_public_health: true },
    { id: 11, name: 'BUPA', country_code: 'GB' },
    { id: 12, name: 'AXA Health', country_code: 'GB' },
    { id: 13, name: 'Vitality', country_code: 'GB' },
    // Canadian Insurance
    { id: 20, name: 'Provincial Health Insurance', country_code: 'CA', is_public_health: true },
    { id: 21, name: 'Sun Life', country_code: 'CA' },
    { id: 22, name: 'Manulife', country_code: 'CA' },
    // Australian Insurance
    { id: 30, name: 'Medicare Australia', country_code: 'AU', is_public_health: true },
    { id: 31, name: 'Medibank', country_code: 'AU' },
    { id: 32, name: 'BUPA Australia', country_code: 'AU' },
    // German Insurance
    { id: 40, name: 'Techniker Krankenkasse', country_code: 'DE', is_public_health: true },
    { id: 41, name: 'AOK', country_code: 'DE', is_public_health: true },
    { id: 42, name: 'Allianz Private', country_code: 'DE' },
    // French Insurance
    { id: 50, name: 'Sécurité Sociale', country_code: 'FR', is_public_health: true },
    { id: 51, name: 'MGEN', country_code: 'FR' },
    // Japanese Insurance
    { id: 60, name: 'National Health Insurance', country_code: 'JP', is_public_health: true },
    { id: 61, name: 'Employee Health Insurance', country_code: 'JP', is_public_health: true },
    // Indian Insurance
    { id: 70, name: 'Ayushman Bharat', country_code: 'IN', is_public_health: true },
    { id: 71, name: 'Star Health', country_code: 'IN' },
    // Brazilian Insurance
    { id: 80, name: 'SUS', country_code: 'BR', is_public_health: true },
    { id: 81, name: 'Amil', country_code: 'BR' },
    // Mexican Insurance
    { id: 90, name: 'IMSS', country_code: 'MX', is_public_health: true },
    { id: 91, name: 'ISSSTE', country_code: 'MX', is_public_health: true },
  ];

  // Add sample doctors across the entire USA
  const sampleDoctors = [
    // ===== NEW ENGLAND =====
    // Rhode Island - Providence area (02919, 02903, 02904, etc.)
    { npi: '1000000001', first_name: 'Maria', last_name: 'Santos', specialty_primary: 'Family Medicine', phone: '(401) 555-0101', practice_name: 'Providence Family Care', address_line1: '100 Westminster St', city: 'Providence', state: 'RI', zip: '02903', latitude: 41.8240, longitude: -71.4128, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Blue Cross Blue Shield', 'UnitedHealthcare', 'Aetna'] },
    { npi: '1000000002', first_name: 'Anthony', last_name: 'Russo', specialty_primary: 'Cardiology', phone: '(401) 555-0102', practice_name: 'Rhode Island Heart Center', address_line1: '235 Plain St', city: 'Providence', state: 'RI', zip: '02905', latitude: 41.8045, longitude: -71.4211, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['Aetna', 'Cigna', 'Blue Cross Blue Shield'] },
    { npi: '1000000003', first_name: 'Jennifer', last_name: 'Murphy', specialty_primary: 'Pediatrics', phone: '(401) 555-0103', practice_name: 'Kids First Pediatrics', address_line1: '50 Maude St', city: 'Providence', state: 'RI', zip: '02908', latitude: 41.8389, longitude: -71.4365, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Blue Cross Blue Shield', 'Neighborhood Health Plan'] },
    { npi: '1000000004', first_name: 'Brian', last_name: 'OConnor', specialty_primary: 'Internal Medicine', phone: '(401) 555-0104', practice_name: 'Internal Medicine Associates', address_line1: '2 Dudley St', city: 'Providence', state: 'RI', zip: '02905', latitude: 41.8118, longitude: -71.4095, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['UnitedHealthcare', 'Aetna', 'Tufts'] },
    { npi: '1000000005', first_name: 'Lisa', last_name: 'Chang', specialty_primary: 'Dermatology', phone: '(401) 555-0105', practice_name: 'Providence Dermatology', address_line1: '144 Waterman St', city: 'Providence', state: 'RI', zip: '02906', latitude: 41.8297, longitude: -71.3956, accepts_new_patients: true, board_certified: true, years_experience: 9, insurance: ['Cigna', 'Blue Cross Blue Shield', 'Aetna'] },
    { npi: '1000000006', first_name: 'Michael', last_name: 'Sullivan', specialty_primary: 'Orthopedics', phone: '(401) 555-0106', practice_name: 'RI Orthopedic Group', address_line1: '725 Reservoir Ave', city: 'Cranston', state: 'RI', zip: '02910', latitude: 41.7798, longitude: -71.4547, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['Blue Cross Blue Shield', 'UnitedHealthcare'] },
    { npi: '1000000007', first_name: 'Sarah', last_name: 'Kelly', specialty_primary: 'Family Medicine', phone: '(401) 555-0107', practice_name: 'Johnston Family Health', address_line1: '1524 Atwood Ave', city: 'Johnston', state: 'RI', zip: '02919', latitude: 41.8318, longitude: -71.5198, accepts_new_patients: true, board_certified: true, years_experience: 8, insurance: ['Aetna', 'Blue Cross Blue Shield', 'Cigna', 'UnitedHealthcare'] },
    { npi: '1000000008', first_name: 'David', last_name: 'Patel', specialty_primary: 'Neurology', phone: '(401) 555-0108', practice_name: 'Neurology Partners', address_line1: '593 Eddy St', city: 'Providence', state: 'RI', zip: '02903', latitude: 41.8168, longitude: -71.4092, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['UnitedHealthcare', 'Cigna', 'Humana'] },
    { npi: '1000000009', first_name: 'Emily', last_name: 'Walsh', specialty_primary: 'Psychiatry', phone: '(401) 555-0109', practice_name: 'Butler Hospital Psychiatry', address_line1: '345 Blackstone Blvd', city: 'Providence', state: 'RI', zip: '02906', latitude: 41.8494, longitude: -71.3919, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Blue Cross Blue Shield', 'Aetna'] },
    { npi: '1000000010', first_name: 'Robert', last_name: 'DiMaggio', specialty_primary: 'Cardiology', phone: '(401) 555-0110', practice_name: 'Warwick Cardiology', address_line1: '1035 Post Rd', city: 'Warwick', state: 'RI', zip: '02888', latitude: 41.7001, longitude: -71.4162, accepts_new_patients: false, board_certified: true, years_experience: 25, insurance: ['Aetna', 'Blue Cross Blue Shield'] },

    // Massachusetts - Boston area
    { npi: '1000000011', first_name: 'William', last_name: 'Brennan', specialty_primary: 'Family Medicine', phone: '(617) 555-0111', practice_name: 'Boston Family Medicine', address_line1: '800 Boylston St', city: 'Boston', state: 'MA', zip: '02199', latitude: 42.3471, longitude: -71.0818, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Blue Cross Blue Shield', 'Harvard Pilgrim', 'Tufts'] },
    { npi: '1000000012', first_name: 'Catherine', last_name: 'Lee', specialty_primary: 'Cardiology', phone: '(617) 555-0112', practice_name: 'Mass General Cardiology', address_line1: '55 Fruit St', city: 'Boston', state: 'MA', zip: '02114', latitude: 42.3626, longitude: -71.0686, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Aetna', 'Blue Cross Blue Shield', 'UnitedHealthcare'] },
    { npi: '1000000013', first_name: 'Thomas', last_name: 'Fitzgerald', specialty_primary: 'Pediatrics', phone: '(617) 555-0113', practice_name: 'Boston Childrens Primary', address_line1: '300 Longwood Ave', city: 'Boston', state: 'MA', zip: '02115', latitude: 42.3370, longitude: -71.1054, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Blue Cross Blue Shield', 'Harvard Pilgrim'] },
    { npi: '1000000014', first_name: 'Rachel', last_name: 'Goldman', specialty_primary: 'Dermatology', phone: '(617) 555-0114', practice_name: 'Back Bay Dermatology', address_line1: '133 Brookline Ave', city: 'Boston', state: 'MA', zip: '02215', latitude: 42.3474, longitude: -71.1030, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Cigna', 'Aetna', 'Blue Cross Blue Shield'] },
    { npi: '1000000015', first_name: 'Patrick', last_name: 'OMalley', specialty_primary: 'Internal Medicine', phone: '(617) 555-0115', practice_name: 'Brigham Internal Med', address_line1: '75 Francis St', city: 'Boston', state: 'MA', zip: '02115', latitude: 42.3358, longitude: -71.1065, accepts_new_patients: true, board_certified: true, years_experience: 19, insurance: ['UnitedHealthcare', 'Tufts', 'Blue Cross Blue Shield'] },
    { npi: '1000000016', first_name: 'Susan', last_name: 'McCarthy', specialty_primary: 'Family Medicine', phone: '(617) 555-0116', practice_name: 'Cambridge Family Health', address_line1: '1493 Cambridge St', city: 'Cambridge', state: 'MA', zip: '02139', latitude: 42.3736, longitude: -71.0936, accepts_new_patients: true, board_certified: true, years_experience: 7, insurance: ['Harvard Pilgrim', 'Blue Cross Blue Shield'] },
    { npi: '1000000017', first_name: 'Kevin', last_name: 'Nguyen', specialty_primary: 'Orthopedics', phone: '(617) 555-0117', practice_name: 'New England Orthopedics', address_line1: '125 Parker Hill Ave', city: 'Boston', state: 'MA', zip: '02120', latitude: 42.3327, longitude: -71.0969, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['Blue Cross Blue Shield', 'Aetna', 'Cigna'] },
    { npi: '1000000018', first_name: 'Amanda', last_name: 'Stewart', specialty_primary: 'Neurology', phone: '(617) 555-0118', practice_name: 'Beth Israel Neurology', address_line1: '330 Brookline Ave', city: 'Boston', state: 'MA', zip: '02215', latitude: 42.3388, longitude: -71.1067, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['UnitedHealthcare', 'Harvard Pilgrim'] },

    // Connecticut
    { npi: '1000000019', first_name: 'James', last_name: 'Hartford', specialty_primary: 'Family Medicine', phone: '(860) 555-0119', practice_name: 'Hartford Family Practice', address_line1: '85 Seymour St', city: 'Hartford', state: 'CT', zip: '06106', latitude: 41.7540, longitude: -72.6925, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Aetna', 'Cigna', 'ConnectiCare'] },
    { npi: '1000000020', first_name: 'Nicole', last_name: 'Romano', specialty_primary: 'Cardiology', phone: '(203) 555-0120', practice_name: 'Yale Cardiology', address_line1: '20 York St', city: 'New Haven', state: 'CT', zip: '06510', latitude: 41.3034, longitude: -72.9352, accepts_new_patients: true, board_certified: true, years_experience: 23, insurance: ['Blue Cross Blue Shield', 'Aetna', 'UnitedHealthcare'] },
    { npi: '1000000021', first_name: 'Mark', last_name: 'Silverman', specialty_primary: 'Pediatrics', phone: '(203) 555-0121', practice_name: 'Stamford Pediatrics', address_line1: '1 Blachley Rd', city: 'Stamford', state: 'CT', zip: '06902', latitude: 41.0534, longitude: -73.5387, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Cigna', 'Aetna', 'Oxford'] },

    // ===== MID-ATLANTIC =====
    // New York - NYC
    { npi: '1000000022', first_name: 'Sarah', last_name: 'Johnson', specialty_primary: 'Family Medicine', phone: '(212) 555-0122', practice_name: 'Manhattan Family Care', address_line1: '100 Main Street', city: 'New York', state: 'NY', zip: '10001', latitude: 40.7484, longitude: -73.9967, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Aetna', 'Blue Cross Blue Shield', 'Cigna'] },
    { npi: '1000000023', first_name: 'Michael', last_name: 'Chen', specialty_primary: 'Cardiology', phone: '(212) 555-0123', practice_name: 'Heart Health Specialists', address_line1: '200 Medical Plaza', city: 'New York', state: 'NY', zip: '10002', latitude: 40.7157, longitude: -73.9863, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['Aetna', 'UnitedHealthcare'] },
    { npi: '1000000024', first_name: 'Emily', last_name: 'Rodriguez', specialty_primary: 'Dermatology', phone: '(212) 555-0124', practice_name: 'Clear Skin Dermatology', address_line1: '300 Park Avenue', city: 'New York', state: 'NY', zip: '10003', latitude: 40.7317, longitude: -73.9892, accepts_new_patients: true, board_certified: true, years_experience: 8, insurance: ['Blue Cross Blue Shield', 'Cigna', 'Humana'] },
    { npi: '1000000025', first_name: 'James', last_name: 'Wilson', specialty_primary: 'Internal Medicine', phone: '(212) 555-0125', practice_name: 'City Internal Medicine', address_line1: '400 Broadway', city: 'New York', state: 'NY', zip: '10001', latitude: 40.7580, longitude: -73.9855, accepts_new_patients: false, board_certified: true, years_experience: 22, insurance: ['Aetna', 'Blue Cross Blue Shield', 'UnitedHealthcare', 'Humana'] },
    { npi: '1000000026', first_name: 'Lisa', last_name: 'Park', specialty_primary: 'Pediatrics', phone: '(212) 555-0126', practice_name: 'Happy Kids Pediatrics', address_line1: '500 Central Park West', city: 'New York', state: 'NY', zip: '10024', latitude: 40.7812, longitude: -73.9665, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Blue Cross Blue Shield', 'Cigna', 'Oscar'] },
    { npi: '1000000027', first_name: 'Robert', last_name: 'Martinez', specialty_primary: 'Orthopedics', phone: '(212) 555-0127', practice_name: 'Sports Medicine NYC', address_line1: '600 Fifth Avenue', city: 'New York', state: 'NY', zip: '10019', latitude: 40.7614, longitude: -73.9776, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['Aetna', 'UnitedHealthcare', 'Cigna'] },
    { npi: '1000000028', first_name: 'Amanda', last_name: 'Thompson', specialty_primary: 'Family Medicine', phone: '(212) 555-0128', practice_name: 'Midtown Family Practice', address_line1: '700 Lexington Avenue', city: 'New York', state: 'NY', zip: '10022', latitude: 40.7589, longitude: -73.9680, accepts_new_patients: true, board_certified: false, years_experience: 5, insurance: ['Aetna', 'Blue Cross Blue Shield'] },
    { npi: '1000000029', first_name: 'David', last_name: 'Kim', specialty_primary: 'Neurology', phone: '(212) 555-0129', practice_name: 'Brain & Spine Neurology', address_line1: '800 Madison Avenue', city: 'New York', state: 'NY', zip: '10065', latitude: 40.7654, longitude: -73.9668, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['UnitedHealthcare', 'Cigna', 'Humana'] },
    { npi: '1000000030', first_name: 'Jessica', last_name: 'Brown', specialty_primary: 'Psychiatry', phone: '(212) 555-0130', practice_name: 'NYC Psychiatry Group', address_line1: '425 E 61st St', city: 'New York', state: 'NY', zip: '10065', latitude: 40.7629, longitude: -73.9604, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Blue Cross Blue Shield', 'Aetna', 'Oscar'] },

    // New York - Brooklyn
    { npi: '1000000031', first_name: 'Daniel', last_name: 'Abramowitz', specialty_primary: 'Family Medicine', phone: '(718) 555-0131', practice_name: 'Brooklyn Heights Medical', address_line1: '142 Joralemon St', city: 'Brooklyn', state: 'NY', zip: '11201', latitude: 40.6936, longitude: -73.9897, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Healthfirst', 'Blue Cross Blue Shield', 'Fidelis'] },
    { npi: '1000000032', first_name: 'Priya', last_name: 'Sharma', specialty_primary: 'Pediatrics', phone: '(718) 555-0132', practice_name: 'Park Slope Pediatrics', address_line1: '300 7th Ave', city: 'Brooklyn', state: 'NY', zip: '11215', latitude: 40.6688, longitude: -73.9865, accepts_new_patients: true, board_certified: true, years_experience: 9, insurance: ['Aetna', 'Cigna', 'Blue Cross Blue Shield'] },

    // New Jersey
    { npi: '1000000033', first_name: 'Christopher', last_name: 'DiNapoli', specialty_primary: 'Family Medicine', phone: '(201) 555-0133', practice_name: 'Jersey City Family Med', address_line1: '355 Grand St', city: 'Jersey City', state: 'NJ', zip: '07302', latitude: 40.7178, longitude: -74.0431, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Horizon BCBS', 'Aetna', 'Cigna'] },
    { npi: '1000000034', first_name: 'Stephanie', last_name: 'Cohen', specialty_primary: 'Cardiology', phone: '(973) 555-0134', practice_name: 'Newark Heart Institute', address_line1: '201 Lyons Ave', city: 'Newark', state: 'NJ', zip: '07112', latitude: 40.7282, longitude: -74.1912, accepts_new_patients: true, board_certified: true, years_experience: 19, insurance: ['UnitedHealthcare', 'Horizon BCBS'] },
    { npi: '1000000035', first_name: 'Andrew', last_name: 'Russo', specialty_primary: 'Orthopedics', phone: '(732) 555-0135', practice_name: 'Central Jersey Ortho', address_line1: '1 Robert Wood Johnson Pl', city: 'New Brunswick', state: 'NJ', zip: '08901', latitude: 40.4862, longitude: -74.4518, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Aetna', 'Cigna', 'Horizon BCBS'] },

    // Pennsylvania - Philadelphia
    { npi: '1000000036', first_name: 'Michelle', last_name: 'Washington', specialty_primary: 'Family Medicine', phone: '(215) 555-0136', practice_name: 'Center City Family Health', address_line1: '1800 JFK Blvd', city: 'Philadelphia', state: 'PA', zip: '19103', latitude: 39.9527, longitude: -75.1729, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Independence Blue Cross', 'Aetna', 'Cigna'] },
    { npi: '1000000037', first_name: 'Gregory', last_name: 'Scott', specialty_primary: 'Cardiology', phone: '(215) 555-0137', practice_name: 'Penn Cardiology', address_line1: '3400 Spruce St', city: 'Philadelphia', state: 'PA', zip: '19104', latitude: 39.9500, longitude: -75.1930, accepts_new_patients: true, board_certified: true, years_experience: 24, insurance: ['Blue Cross Blue Shield', 'UnitedHealthcare', 'Aetna'] },
    { npi: '1000000038', first_name: 'Laura', last_name: 'Miller', specialty_primary: 'Pediatrics', phone: '(215) 555-0138', practice_name: 'CHOP Primary Care', address_line1: '3401 Civic Center Blvd', city: 'Philadelphia', state: 'PA', zip: '19104', latitude: 39.9486, longitude: -75.1940, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Independence Blue Cross', 'Cigna'] },
    { npi: '1000000039', first_name: 'Richard', last_name: 'Taylor', specialty_primary: 'Dermatology', phone: '(215) 555-0139', practice_name: 'Philly Dermatology', address_line1: '1601 Walnut St', city: 'Philadelphia', state: 'PA', zip: '19102', latitude: 39.9498, longitude: -75.1676, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Aetna', 'Blue Cross Blue Shield'] },

    // Pennsylvania - Pittsburgh
    { npi: '1000000040', first_name: 'Joseph', last_name: 'Kowalski', specialty_primary: 'Family Medicine', phone: '(412) 555-0140', practice_name: 'UPMC Family Medicine', address_line1: '200 Lothrop St', city: 'Pittsburgh', state: 'PA', zip: '15213', latitude: 40.4416, longitude: -79.9601, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['UPMC', 'Highmark', 'Aetna'] },
    { npi: '1000000041', first_name: 'Nancy', last_name: 'Campbell', specialty_primary: 'Cardiology', phone: '(412) 555-0141', practice_name: 'Pittsburgh Heart Group', address_line1: '5200 Centre Ave', city: 'Pittsburgh', state: 'PA', zip: '15232', latitude: 40.4530, longitude: -79.9367, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['Highmark', 'UPMC', 'UnitedHealthcare'] },

    // Washington DC / Maryland / Virginia
    { npi: '1000000042', first_name: 'Marcus', last_name: 'Jefferson', specialty_primary: 'Family Medicine', phone: '(202) 555-0142', practice_name: 'Capitol Hill Family Med', address_line1: '650 Pennsylvania Ave SE', city: 'Washington', state: 'DC', zip: '20003', latitude: 38.8851, longitude: -76.9964, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['CareFirst', 'Aetna', 'UnitedHealthcare'] },
    { npi: '1000000043', first_name: 'Karen', last_name: 'Williams', specialty_primary: 'Cardiology', phone: '(202) 555-0143', practice_name: 'GW Cardiology', address_line1: '2150 Pennsylvania Ave NW', city: 'Washington', state: 'DC', zip: '20037', latitude: 38.9021, longitude: -77.0490, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['CareFirst', 'Blue Cross Blue Shield', 'Cigna'] },
    { npi: '1000000044', first_name: 'Steven', last_name: 'Park', specialty_primary: 'Internal Medicine', phone: '(301) 555-0144', practice_name: 'Bethesda Internal Med', address_line1: '8901 Wisconsin Ave', city: 'Bethesda', state: 'MD', zip: '20889', latitude: 38.9897, longitude: -77.0969, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['CareFirst', 'Aetna', 'Kaiser'] },
    { npi: '1000000045', first_name: 'Rebecca', last_name: 'Adams', specialty_primary: 'Pediatrics', phone: '(703) 555-0145', practice_name: 'Arlington Pediatrics', address_line1: '1635 N George Mason Dr', city: 'Arlington', state: 'VA', zip: '22205', latitude: 38.8899, longitude: -77.1171, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Anthem', 'CareFirst', 'UnitedHealthcare'] },

    // ===== SOUTHEAST =====
    // Florida - Miami
    { npi: '1000000046', first_name: 'Carlos', last_name: 'Hernandez', specialty_primary: 'Family Medicine', phone: '(305) 555-0146', practice_name: 'Miami Family Health', address_line1: '1611 NW 12th Ave', city: 'Miami', state: 'FL', zip: '33136', latitude: 25.7862, longitude: -80.2014, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['AvMed', 'Blue Cross Blue Shield', 'Cigna'] },
    { npi: '1000000047', first_name: 'Sofia', last_name: 'Garcia', specialty_primary: 'Cardiology', phone: '(305) 555-0147', practice_name: 'Baptist Heart Center', address_line1: '8900 N Kendall Dr', city: 'Miami', state: 'FL', zip: '33176', latitude: 25.6845, longitude: -80.3390, accepts_new_patients: true, board_certified: true, years_experience: 19, insurance: ['Aetna', 'UnitedHealthcare', 'Humana'] },
    { npi: '1000000048', first_name: 'Ricardo', last_name: 'Martinez', specialty_primary: 'Dermatology', phone: '(305) 555-0148', practice_name: 'South Beach Derm', address_line1: '4302 Alton Rd', city: 'Miami Beach', state: 'FL', zip: '33140', latitude: 25.8182, longitude: -80.1358, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Blue Cross Blue Shield', 'Cigna', 'Aetna'] },

    // Florida - Orlando
    { npi: '1000000049', first_name: 'Jason', last_name: 'Thompson', specialty_primary: 'Family Medicine', phone: '(407) 555-0149', practice_name: 'Orlando Family Physicians', address_line1: '110 W Underwood St', city: 'Orlando', state: 'FL', zip: '32806', latitude: 28.5213, longitude: -81.3669, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Florida Blue', 'Aetna', 'UnitedHealthcare'] },
    { npi: '1000000050', first_name: 'Michelle', last_name: 'Davis', specialty_primary: 'Pediatrics', phone: '(407) 555-0150', practice_name: 'Nemours Pediatrics', address_line1: '6535 Nemours Pkwy', city: 'Orlando', state: 'FL', zip: '32827', latitude: 28.3680, longitude: -81.2851, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Florida Blue', 'Cigna', 'Humana'] },

    // Florida - Tampa
    { npi: '1000000051', first_name: 'Robert', last_name: 'Clark', specialty_primary: 'Family Medicine', phone: '(813) 555-0151', practice_name: 'Tampa Bay Family Med', address_line1: '2 Tampa General Cir', city: 'Tampa', state: 'FL', zip: '33606', latitude: 27.9391, longitude: -82.4573, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['Florida Blue', 'Aetna', 'Cigna'] },
    { npi: '1000000052', first_name: 'Angela', last_name: 'White', specialty_primary: 'Cardiology', phone: '(813) 555-0152', practice_name: 'Florida Heart Associates', address_line1: '3001 W Dr MLK Jr Blvd', city: 'Tampa', state: 'FL', zip: '33607', latitude: 27.9835, longitude: -82.4824, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['UnitedHealthcare', 'Humana', 'Blue Cross Blue Shield'] },

    // Georgia - Atlanta
    { npi: '1000000053', first_name: 'Derek', last_name: 'Robinson', specialty_primary: 'Family Medicine', phone: '(404) 555-0153', practice_name: 'Emory Family Medicine', address_line1: '1525 Clifton Rd NE', city: 'Atlanta', state: 'GA', zip: '30322', latitude: 33.7949, longitude: -84.3232, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Blue Cross Blue Shield', 'Aetna', 'Cigna'] },
    { npi: '1000000054', first_name: 'Tiffany', last_name: 'Jones', specialty_primary: 'Cardiology', phone: '(404) 555-0154', practice_name: 'Piedmont Heart', address_line1: '1968 Peachtree Rd NW', city: 'Atlanta', state: 'GA', zip: '30309', latitude: 33.8101, longitude: -84.3879, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['UnitedHealthcare', 'Anthem', 'Aetna'] },
    { npi: '1000000055', first_name: 'Brandon', last_name: 'Harris', specialty_primary: 'Orthopedics', phone: '(404) 555-0155', practice_name: 'Atlanta Ortho Specialists', address_line1: '3200 Downwood Cir NW', city: 'Atlanta', state: 'GA', zip: '30327', latitude: 33.8621, longitude: -84.4160, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['Blue Cross Blue Shield', 'Cigna'] },

    // North Carolina - Charlotte
    { npi: '1000000056', first_name: 'Matthew', last_name: 'Anderson', specialty_primary: 'Family Medicine', phone: '(704) 555-0156', practice_name: 'Atrium Health Primary', address_line1: '1000 Blythe Blvd', city: 'Charlotte', state: 'NC', zip: '28203', latitude: 35.2104, longitude: -80.8459, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Blue Cross Blue Shield NC', 'Aetna', 'Cigna'] },
    { npi: '1000000057', first_name: 'Ashley', last_name: 'Moore', specialty_primary: 'Pediatrics', phone: '(704) 555-0157', practice_name: 'Novant Health Pediatrics', address_line1: '2711 Randolph Rd', city: 'Charlotte', state: 'NC', zip: '28207', latitude: 35.1953, longitude: -80.8148, accepts_new_patients: true, board_certified: true, years_experience: 9, insurance: ['Blue Cross Blue Shield NC', 'UnitedHealthcare'] },

    // North Carolina - Raleigh
    { npi: '1000000058', first_name: 'Ryan', last_name: 'Baker', specialty_primary: 'Family Medicine', phone: '(919) 555-0158', practice_name: 'Duke Primary Care Raleigh', address_line1: '3480 Wake Forest Rd', city: 'Raleigh', state: 'NC', zip: '27609', latitude: 35.8324, longitude: -78.6388, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Blue Cross Blue Shield NC', 'Aetna', 'UnitedHealthcare'] },
    { npi: '1000000059', first_name: 'Megan', last_name: 'Nelson', specialty_primary: 'Dermatology', phone: '(919) 555-0159', practice_name: 'Triangle Dermatology', address_line1: '3320 Executive Dr', city: 'Raleigh', state: 'NC', zip: '27609', latitude: 35.8429, longitude: -78.6351, accepts_new_patients: true, board_certified: true, years_experience: 8, insurance: ['Cigna', 'Aetna', 'Blue Cross Blue Shield'] },

    // Tennessee - Nashville
    { npi: '1000000060', first_name: 'Tyler', last_name: 'Wright', specialty_primary: 'Family Medicine', phone: '(615) 555-0160', practice_name: 'Vanderbilt Family Med', address_line1: '1211 Medical Center Dr', city: 'Nashville', state: 'TN', zip: '37232', latitude: 36.1424, longitude: -86.8028, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['BlueCross BlueShield TN', 'Cigna', 'UnitedHealthcare'] },
    { npi: '1000000061', first_name: 'Brittany', last_name: 'King', specialty_primary: 'Cardiology', phone: '(615) 555-0161', practice_name: 'Nashville Heart Center', address_line1: '300 20th Ave N', city: 'Nashville', state: 'TN', zip: '37203', latitude: 36.1548, longitude: -86.8015, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Aetna', 'BlueCross BlueShield TN'] },

    // ===== MIDWEST =====
    // Illinois - Chicago
    { npi: '1000000062', first_name: 'Nicholas', last_name: 'Kowalczyk', specialty_primary: 'Family Medicine', phone: '(312) 555-0162', practice_name: 'Northwestern Primary Care', address_line1: '675 N St Clair St', city: 'Chicago', state: 'IL', zip: '60611', latitude: 41.8954, longitude: -87.6228, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Blue Cross Blue Shield IL', 'Aetna', 'UnitedHealthcare'] },
    { npi: '1000000063', first_name: 'Samantha', last_name: 'Nowak', specialty_primary: 'Cardiology', phone: '(312) 555-0163', practice_name: 'Rush Heart Center', address_line1: '1653 W Congress Pkwy', city: 'Chicago', state: 'IL', zip: '60612', latitude: 41.8749, longitude: -87.6700, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['Blue Cross Blue Shield', 'Cigna', 'Aetna'] },
    { npi: '1000000064', first_name: 'Eric', last_name: 'Schmidt', specialty_primary: 'Pediatrics', phone: '(312) 555-0164', practice_name: 'Lurie Childrens Primary', address_line1: '225 E Chicago Ave', city: 'Chicago', state: 'IL', zip: '60611', latitude: 41.8968, longitude: -87.6213, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['UnitedHealthcare', 'Aetna', 'Blue Cross Blue Shield'] },
    { npi: '1000000065', first_name: 'Lauren', last_name: 'Fischer', specialty_primary: 'Dermatology', phone: '(312) 555-0165', practice_name: 'Chicago Derm Group', address_line1: '150 E Huron St', city: 'Chicago', state: 'IL', zip: '60611', latitude: 41.8950, longitude: -87.6224, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Cigna', 'Aetna', 'Blue Cross Blue Shield'] },
    { npi: '1000000066', first_name: 'Adam', last_name: 'Schwartz', specialty_primary: 'Internal Medicine', phone: '(312) 555-0166', practice_name: 'UChicago Internal Med', address_line1: '5841 S Maryland Ave', city: 'Chicago', state: 'IL', zip: '60637', latitude: 41.7874, longitude: -87.6039, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['Blue Cross Blue Shield', 'UnitedHealthcare'] },

    // Michigan - Detroit
    { npi: '1000000067', first_name: 'Justin', last_name: 'Williams', specialty_primary: 'Family Medicine', phone: '(313) 555-0167', practice_name: 'Henry Ford Family Med', address_line1: '2799 W Grand Blvd', city: 'Detroit', state: 'MI', zip: '48202', latitude: 42.3664, longitude: -83.0876, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Blue Cross Blue Shield MI', 'HAP', 'Priority Health'] },
    { npi: '1000000068', first_name: 'Kayla', last_name: 'Jackson', specialty_primary: 'Cardiology', phone: '(313) 555-0168', practice_name: 'Beaumont Cardiology', address_line1: '3601 W 13 Mile Rd', city: 'Royal Oak', state: 'MI', zip: '48073', latitude: 42.5072, longitude: -83.1529, accepts_new_patients: true, board_certified: true, years_experience: 19, insurance: ['Blue Cross Blue Shield', 'Aetna', 'UnitedHealthcare'] },

    // Ohio - Cleveland
    { npi: '1000000069', first_name: 'Aaron', last_name: 'Green', specialty_primary: 'Family Medicine', phone: '(216) 555-0169', practice_name: 'Cleveland Clinic Primary', address_line1: '9500 Euclid Ave', city: 'Cleveland', state: 'OH', zip: '44195', latitude: 41.5018, longitude: -81.6211, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Medical Mutual', 'Anthem', 'UnitedHealthcare'] },
    { npi: '1000000070', first_name: 'Hannah', last_name: 'Evans', specialty_primary: 'Cardiology', phone: '(216) 555-0170', practice_name: 'Cleveland Heart', address_line1: '9500 Euclid Ave', city: 'Cleveland', state: 'OH', zip: '44195', latitude: 41.5018, longitude: -81.6211, accepts_new_patients: true, board_certified: true, years_experience: 25, insurance: ['Medical Mutual', 'Anthem', 'Aetna'] },

    // Ohio - Columbus
    { npi: '1000000071', first_name: 'Joshua', last_name: 'Hill', specialty_primary: 'Family Medicine', phone: '(614) 555-0171', practice_name: 'OSU Family Medicine', address_line1: '2231 N High St', city: 'Columbus', state: 'OH', zip: '43201', latitude: 39.9979, longitude: -83.0070, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Anthem', 'Medical Mutual', 'UnitedHealthcare'] },
    { npi: '1000000072', first_name: 'Madison', last_name: 'Perry', specialty_primary: 'Pediatrics', phone: '(614) 555-0172', practice_name: 'Nationwide Childrens', address_line1: '700 Childrens Dr', city: 'Columbus', state: 'OH', zip: '43205', latitude: 39.9545, longitude: -82.9872, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Anthem', 'Aetna', 'Cigna'] },

    // Minnesota - Minneapolis
    { npi: '1000000073', first_name: 'Zachary', last_name: 'Olson', specialty_primary: 'Family Medicine', phone: '(612) 555-0173', practice_name: 'Mayo Clinic Minneapolis', address_line1: '825 S 8th St', city: 'Minneapolis', state: 'MN', zip: '55404', latitude: 44.9696, longitude: -93.2614, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['Blue Cross Blue Shield MN', 'HealthPartners', 'Medica'] },
    { npi: '1000000074', first_name: 'Olivia', last_name: 'Larson', specialty_primary: 'Cardiology', phone: '(612) 555-0174', practice_name: 'Minneapolis Heart Institute', address_line1: '920 E 28th St', city: 'Minneapolis', state: 'MN', zip: '55407', latitude: 44.9525, longitude: -93.2601, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['HealthPartners', 'Blue Cross Blue Shield', 'UnitedHealthcare'] },
    { npi: '1000000075', first_name: 'Nathan', last_name: 'Anderson', specialty_primary: 'Orthopedics', phone: '(612) 555-0175', practice_name: 'Twin Cities Ortho', address_line1: '2512 S 7th St', city: 'Minneapolis', state: 'MN', zip: '55454', latitude: 44.9686, longitude: -93.2518, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Medica', 'Blue Cross Blue Shield', 'Aetna'] },

    // Wisconsin - Milwaukee
    { npi: '1000000076', first_name: 'Ethan', last_name: 'Mueller', specialty_primary: 'Family Medicine', phone: '(414) 555-0176', practice_name: 'Froedtert Family Med', address_line1: '9200 W Wisconsin Ave', city: 'Milwaukee', state: 'WI', zip: '53226', latitude: 43.0442, longitude: -88.0273, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Anthem', 'UnitedHealthcare', 'Quartz'] },
    { npi: '1000000077', first_name: 'Abigail', last_name: 'Schneider', specialty_primary: 'Pediatrics', phone: '(414) 555-0177', practice_name: 'Childrens Wisconsin', address_line1: '9000 W Wisconsin Ave', city: 'Milwaukee', state: 'WI', zip: '53226', latitude: 43.0441, longitude: -88.0250, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Anthem', 'Quartz', 'Cigna'] },

    // Missouri - St. Louis
    { npi: '1000000078', first_name: 'Dylan', last_name: 'Murphy', specialty_primary: 'Family Medicine', phone: '(314) 555-0178', practice_name: 'Barnes-Jewish Primary', address_line1: '1 Barnes-Jewish Hospital Plz', city: 'St. Louis', state: 'MO', zip: '63110', latitude: 38.6352, longitude: -90.2633, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Anthem', 'Blue Cross Blue Shield', 'UnitedHealthcare'] },
    { npi: '1000000079', first_name: 'Emily', last_name: 'Brown', specialty_primary: 'Cardiology', phone: '(314) 555-0179', practice_name: 'Washington University Heart', address_line1: '660 S Euclid Ave', city: 'St. Louis', state: 'MO', zip: '63110', latitude: 38.6349, longitude: -90.2615, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Blue Cross Blue Shield', 'Aetna', 'Cigna'] },

    // Kansas City
    { npi: '1000000080', first_name: 'Brandon', last_name: 'Cooper', specialty_primary: 'Family Medicine', phone: '(816) 555-0180', practice_name: 'Saint Luke\'s Primary', address_line1: '4401 Wornall Rd', city: 'Kansas City', state: 'MO', zip: '64111', latitude: 39.0430, longitude: -94.5923, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Blue KC', 'Aetna', 'UnitedHealthcare'] },

    // ===== SOUTHWEST =====
    // Texas - Houston
    { npi: '1000000081', first_name: 'Christopher', last_name: 'Rodriguez', specialty_primary: 'Family Medicine', phone: '(713) 555-0181', practice_name: 'Memorial Hermann Primary', address_line1: '6411 Fannin St', city: 'Houston', state: 'TX', zip: '77030', latitude: 29.7093, longitude: -95.3965, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Blue Cross Blue Shield TX', 'Aetna', 'Cigna'] },
    { npi: '1000000082', first_name: 'Jennifer', last_name: 'Gonzalez', specialty_primary: 'Cardiology', phone: '(713) 555-0182', practice_name: 'Texas Heart Institute', address_line1: '6770 Bertner Ave', city: 'Houston', state: 'TX', zip: '77030', latitude: 29.7064, longitude: -95.4003, accepts_new_patients: true, board_certified: true, years_experience: 24, insurance: ['UnitedHealthcare', 'Aetna', 'Blue Cross Blue Shield'] },
    { npi: '1000000083', first_name: 'Daniel', last_name: 'Lopez', specialty_primary: 'Pediatrics', phone: '(713) 555-0183', practice_name: 'Texas Childrens Primary', address_line1: '6621 Fannin St', city: 'Houston', state: 'TX', zip: '77030', latitude: 29.7076, longitude: -95.3984, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Blue Cross Blue Shield', 'Cigna', 'Aetna'] },
    { npi: '1000000084', first_name: 'Ashley', last_name: 'Nguyen', specialty_primary: 'Dermatology', phone: '(713) 555-0184', practice_name: 'Houston Dermatology', address_line1: '1200 Binz St', city: 'Houston', state: 'TX', zip: '77004', latitude: 29.7255, longitude: -95.3870, accepts_new_patients: true, board_certified: true, years_experience: 9, insurance: ['Cigna', 'Aetna', 'UnitedHealthcare'] },

    // Texas - Dallas
    { npi: '1000000085', first_name: 'Michael', last_name: 'Thompson', specialty_primary: 'Family Medicine', phone: '(214) 555-0185', practice_name: 'UT Southwestern Primary', address_line1: '5323 Harry Hines Blvd', city: 'Dallas', state: 'TX', zip: '75390', latitude: 32.8135, longitude: -96.8416, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Blue Cross Blue Shield TX', 'Aetna', 'UnitedHealthcare'] },
    { npi: '1000000086', first_name: 'Jessica', last_name: 'Martinez', specialty_primary: 'Cardiology', phone: '(214) 555-0186', practice_name: 'Baylor Scott White Heart', address_line1: '621 N Hall St', city: 'Dallas', state: 'TX', zip: '75226', latitude: 32.7899, longitude: -96.7830, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['Aetna', 'Cigna', 'Blue Cross Blue Shield'] },
    { npi: '1000000087', first_name: 'Andrew', last_name: 'Garcia', specialty_primary: 'Orthopedics', phone: '(214) 555-0187', practice_name: 'Texas Orthopedics', address_line1: '3900 Junius St', city: 'Dallas', state: 'TX', zip: '75246', latitude: 32.7942, longitude: -96.7746, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['UnitedHealthcare', 'Blue Cross Blue Shield', 'Cigna'] },

    // Texas - Austin
    { npi: '1000000088', first_name: 'David', last_name: 'Wilson', specialty_primary: 'Family Medicine', phone: '(512) 555-0188', practice_name: 'Austin Regional Family Med', address_line1: '1301 Barbara Jordan Blvd', city: 'Austin', state: 'TX', zip: '78723', latitude: 30.3021, longitude: -97.6907, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Blue Cross Blue Shield TX', 'Seton', 'Aetna'] },
    { npi: '1000000089', first_name: 'Sarah', last_name: 'Davis', specialty_primary: 'Pediatrics', phone: '(512) 555-0189', practice_name: 'Austin Pediatric Partners', address_line1: '2911 Medical Arts St', city: 'Austin', state: 'TX', zip: '78705', latitude: 30.2888, longitude: -97.7302, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Seton', 'Cigna', 'UnitedHealthcare'] },

    // Texas - San Antonio
    { npi: '1000000090', first_name: 'Robert', last_name: 'Hernandez', specialty_primary: 'Family Medicine', phone: '(210) 555-0190', practice_name: 'UT Health San Antonio', address_line1: '7703 Floyd Curl Dr', city: 'San Antonio', state: 'TX', zip: '78229', latitude: 29.5093, longitude: -98.5693, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Blue Cross Blue Shield TX', 'Aetna', 'Cigna'] },
    { npi: '1000000091', first_name: 'Maria', last_name: 'Ramirez', specialty_primary: 'Cardiology', phone: '(210) 555-0191', practice_name: 'Heart Hospital of SA', address_line1: '4243 Piedras Dr', city: 'San Antonio', state: 'TX', zip: '78229', latitude: 29.5034, longitude: -98.5651, accepts_new_patients: true, board_certified: true, years_experience: 19, insurance: ['UnitedHealthcare', 'Humana', 'Aetna'] },

    // Arizona - Phoenix
    { npi: '1000000092', first_name: 'James', last_name: 'Anderson', specialty_primary: 'Family Medicine', phone: '(602) 555-0192', practice_name: 'Banner Family Medicine', address_line1: '1111 E McDowell Rd', city: 'Phoenix', state: 'AZ', zip: '85006', latitude: 33.4672, longitude: -112.0486, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Blue Cross Blue Shield AZ', 'UnitedHealthcare', 'Aetna'] },
    { npi: '1000000093', first_name: 'Emily', last_name: 'Johnson', specialty_primary: 'Cardiology', phone: '(602) 555-0193', practice_name: 'HonorHealth Cardiology', address_line1: '9003 E Shea Blvd', city: 'Scottsdale', state: 'AZ', zip: '85260', latitude: 33.5817, longitude: -111.8768, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Cigna', 'Aetna', 'Blue Cross Blue Shield'] },
    { npi: '1000000094', first_name: 'William', last_name: 'Brown', specialty_primary: 'Dermatology', phone: '(602) 555-0194', practice_name: 'Scottsdale Dermatology', address_line1: '7301 E 2nd St', city: 'Scottsdale', state: 'AZ', zip: '85251', latitude: 33.4942, longitude: -111.9213, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['UnitedHealthcare', 'Aetna', 'Cigna'] },
    { npi: '1000000095', first_name: 'Sophia', last_name: 'Garcia', specialty_primary: 'Pediatrics', phone: '(602) 555-0195', practice_name: 'Phoenix Childrens Primary', address_line1: '1919 E Thomas Rd', city: 'Phoenix', state: 'AZ', zip: '85016', latitude: 33.4797, longitude: -112.0418, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Blue Cross Blue Shield AZ', 'Cigna', 'Aetna'] },

    // Nevada - Las Vegas
    { npi: '1000000096', first_name: 'Kevin', last_name: 'Lee', specialty_primary: 'Family Medicine', phone: '(702) 555-0196', practice_name: 'Southwest Medical', address_line1: '2716 N Tenaya Way', city: 'Las Vegas', state: 'NV', zip: '89128', latitude: 36.1997, longitude: -115.2638, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Health Plan of Nevada', 'UnitedHealthcare', 'Aetna'] },
    { npi: '1000000097', first_name: 'Rachel', last_name: 'Kim', specialty_primary: 'Cardiology', phone: '(702) 555-0197', practice_name: 'Las Vegas Heart Associates', address_line1: '3150 N Tenaya Way', city: 'Las Vegas', state: 'NV', zip: '89128', latitude: 36.2055, longitude: -115.2641, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['Cigna', 'Aetna', 'Health Plan of Nevada'] },

    // Colorado - Denver
    { npi: '1000000098', first_name: 'Thomas', last_name: 'Miller', specialty_primary: 'Family Medicine', phone: '(303) 555-0198', practice_name: 'UCHealth Primary Care', address_line1: '12605 E 16th Ave', city: 'Aurora', state: 'CO', zip: '80045', latitude: 39.7459, longitude: -104.8379, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Kaiser', 'Cigna', 'UnitedHealthcare'] },
    { npi: '1000000099', first_name: 'Jennifer', last_name: 'Davis', specialty_primary: 'Cardiology', phone: '(303) 555-0199', practice_name: 'Colorado Heart Specialists', address_line1: '1601 E 19th Ave', city: 'Denver', state: 'CO', zip: '80218', latitude: 39.7458, longitude: -104.9632, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['Anthem', 'Kaiser', 'Cigna'] },
    { npi: '1000000100', first_name: 'Christopher', last_name: 'Wilson', specialty_primary: 'Orthopedics', phone: '(303) 555-0200', practice_name: 'Steadman Clinic Denver', address_line1: '8101 E Lowry Blvd', city: 'Denver', state: 'CO', zip: '80230', latitude: 39.7176, longitude: -104.8945, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['UnitedHealthcare', 'Cigna', 'Aetna'] },

    // ===== WEST COAST =====
    // California - Los Angeles
    { npi: '1000000101', first_name: 'Matthew', last_name: 'Chen', specialty_primary: 'Family Medicine', phone: '(310) 555-0201', practice_name: 'UCLA Family Medicine', address_line1: '200 Medical Plaza', city: 'Los Angeles', state: 'CA', zip: '90095', latitude: 34.0663, longitude: -118.4476, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Blue Shield CA', 'Aetna', 'Cigna'] },
    { npi: '1000000102', first_name: 'Amanda', last_name: 'Wang', specialty_primary: 'Cardiology', phone: '(310) 555-0202', practice_name: 'Cedars-Sinai Cardiology', address_line1: '8700 Beverly Blvd', city: 'Los Angeles', state: 'CA', zip: '90048', latitude: 34.0749, longitude: -118.3795, accepts_new_patients: true, board_certified: true, years_experience: 23, insurance: ['Blue Cross CA', 'UnitedHealthcare', 'Aetna'] },
    { npi: '1000000103', first_name: 'Daniel', last_name: 'Park', specialty_primary: 'Dermatology', phone: '(310) 555-0203', practice_name: 'Beverly Hills Dermatology', address_line1: '9400 Brighton Way', city: 'Beverly Hills', state: 'CA', zip: '90210', latitude: 34.0677, longitude: -118.4017, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Cigna', 'Aetna', 'Blue Shield'] },
    { npi: '1000000104', first_name: 'Jessica', last_name: 'Liu', specialty_primary: 'Pediatrics', phone: '(323) 555-0204', practice_name: 'CHLA Primary Care', address_line1: '4650 Sunset Blvd', city: 'Los Angeles', state: 'CA', zip: '90027', latitude: 34.0977, longitude: -118.2883, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Blue Shield CA', 'Health Net', 'Kaiser'] },
    { npi: '1000000105', first_name: 'Ryan', last_name: 'Tanaka', specialty_primary: 'Internal Medicine', phone: '(310) 555-0205', practice_name: 'Santa Monica Internal Med', address_line1: '1250 16th St', city: 'Santa Monica', state: 'CA', zip: '90404', latitude: 34.0266, longitude: -118.4760, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Blue Cross', 'Cigna', 'Aetna'] },
    { npi: '1000000106', first_name: 'Michelle', last_name: 'Patel', specialty_primary: 'Neurology', phone: '(310) 555-0206', practice_name: 'UCLA Neurology', address_line1: '300 Medical Plaza', city: 'Los Angeles', state: 'CA', zip: '90095', latitude: 34.0663, longitude: -118.4474, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['UnitedHealthcare', 'Blue Shield', 'Cigna'] },

    // California - San Francisco
    { npi: '1000000107', first_name: 'David', last_name: 'Nakamura', specialty_primary: 'Family Medicine', phone: '(415) 555-0207', practice_name: 'UCSF Family Medicine', address_line1: '400 Parnassus Ave', city: 'San Francisco', state: 'CA', zip: '94143', latitude: 37.7631, longitude: -122.4586, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Blue Shield CA', 'Health Net', 'Cigna'] },
    { npi: '1000000108', first_name: 'Sarah', last_name: 'Wong', specialty_primary: 'Cardiology', phone: '(415) 555-0208', practice_name: 'CPMC Cardiology', address_line1: '2333 Buchanan St', city: 'San Francisco', state: 'CA', zip: '94115', latitude: 37.7903, longitude: -122.4311, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['Sutter Health', 'Aetna', 'Blue Cross'] },
    { npi: '1000000109', first_name: 'Kevin', last_name: 'Huang', specialty_primary: 'Dermatology', phone: '(415) 555-0209', practice_name: 'Bay Area Dermatology', address_line1: '490 Post St', city: 'San Francisco', state: 'CA', zip: '94102', latitude: 37.7880, longitude: -122.4098, accepts_new_patients: true, board_certified: true, years_experience: 9, insurance: ['Cigna', 'Blue Shield', 'UnitedHealthcare'] },
    { npi: '1000000110', first_name: 'Emily', last_name: 'Kim', specialty_primary: 'Pediatrics', phone: '(415) 555-0210', practice_name: 'SF Pediatric Group', address_line1: '3838 California St', city: 'San Francisco', state: 'CA', zip: '94118', latitude: 37.7859, longitude: -122.4599, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Blue Shield', 'Kaiser', 'Health Net'] },

    // California - San Diego
    { npi: '1000000111', first_name: 'Brian', last_name: 'Garcia', specialty_primary: 'Family Medicine', phone: '(619) 555-0211', practice_name: 'Scripps Family Medicine', address_line1: '9888 Genesee Ave', city: 'La Jolla', state: 'CA', zip: '92037', latitude: 32.8821, longitude: -117.2340, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Blue Shield CA', 'Scripps', 'Aetna'] },
    { npi: '1000000112', first_name: 'Laura', last_name: 'Martinez', specialty_primary: 'Cardiology', phone: '(619) 555-0212', practice_name: 'UCSD Cardiology', address_line1: '9300 Campus Point Dr', city: 'La Jolla', state: 'CA', zip: '92037', latitude: 32.8750, longitude: -117.2355, accepts_new_patients: true, board_certified: true, years_experience: 19, insurance: ['UnitedHealthcare', 'Cigna', 'Blue Cross'] },
    { npi: '1000000113', first_name: 'Anthony', last_name: 'Tran', specialty_primary: 'Orthopedics', phone: '(619) 555-0213', practice_name: 'San Diego Sports Medicine', address_line1: '4130 La Jolla Village Dr', city: 'La Jolla', state: 'CA', zip: '92037', latitude: 32.8715, longitude: -117.2105, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['Aetna', 'Cigna', 'Blue Shield'] },

    // California - San Jose / Silicon Valley
    { npi: '1000000114', first_name: 'Steven', last_name: 'Lee', specialty_primary: 'Family Medicine', phone: '(408) 555-0214', practice_name: 'Palo Alto Medical Foundation', address_line1: '795 El Camino Real', city: 'Palo Alto', state: 'CA', zip: '94301', latitude: 37.4419, longitude: -122.1430, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Sutter Health', 'Blue Shield', 'Aetna'] },
    { npi: '1000000115', first_name: 'Christine', last_name: 'Nguyen', specialty_primary: 'Cardiology', phone: '(408) 555-0215', practice_name: 'Stanford Cardiology', address_line1: '300 Pasteur Dr', city: 'Palo Alto', state: 'CA', zip: '94305', latitude: 37.4346, longitude: -122.1747, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['Blue Cross', 'Cigna', 'UnitedHealthcare'] },
    { npi: '1000000116', first_name: 'Jason', last_name: 'Yamamoto', specialty_primary: 'Pediatrics', phone: '(408) 555-0216', practice_name: 'Valley Childrens', address_line1: '2400 Moorpark Ave', city: 'San Jose', state: 'CA', zip: '95128', latitude: 37.3176, longitude: -121.9370, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Blue Shield', 'Health Net', 'Anthem'] },

    // Washington - Seattle
    { npi: '1000000117', first_name: 'Mark', last_name: 'Johnson', specialty_primary: 'Family Medicine', phone: '(206) 555-0217', practice_name: 'UW Medicine Primary Care', address_line1: '1959 NE Pacific St', city: 'Seattle', state: 'WA', zip: '98195', latitude: 47.6499, longitude: -122.3087, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Premera', 'Regence', 'Aetna'] },
    { npi: '1000000118', first_name: 'Amy', last_name: 'Chen', specialty_primary: 'Cardiology', phone: '(206) 555-0218', practice_name: 'Swedish Heart Center', address_line1: '550 17th Ave', city: 'Seattle', state: 'WA', zip: '98122', latitude: 47.6098, longitude: -122.3068, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Premera', 'Cigna', 'UnitedHealthcare'] },
    { npi: '1000000119', first_name: 'Robert', last_name: 'Park', specialty_primary: 'Pediatrics', phone: '(206) 555-0219', practice_name: 'Seattle Childrens Primary', address_line1: '4800 Sand Point Way NE', city: 'Seattle', state: 'WA', zip: '98105', latitude: 47.6627, longitude: -122.2871, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Regence', 'Premera', 'Molina'] },
    { npi: '1000000120', first_name: 'Lisa', last_name: 'Tanaka', specialty_primary: 'Dermatology', phone: '(206) 555-0220', practice_name: 'Seattle Skin Clinic', address_line1: '509 Olive Way', city: 'Seattle', state: 'WA', zip: '98101', latitude: 47.6129, longitude: -122.3364, accepts_new_patients: true, board_certified: true, years_experience: 10, insurance: ['Premera', 'Aetna', 'Cigna'] },

    // Oregon - Portland
    { npi: '1000000121', first_name: 'Eric', last_name: 'Williams', specialty_primary: 'Family Medicine', phone: '(503) 555-0221', practice_name: 'OHSU Family Medicine', address_line1: '3181 SW Sam Jackson Park Rd', city: 'Portland', state: 'OR', zip: '97239', latitude: 45.4988, longitude: -122.6850, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Providence', 'Moda', 'Kaiser'] },
    { npi: '1000000122', first_name: 'Nicole', last_name: 'Adams', specialty_primary: 'Cardiology', phone: '(503) 555-0222', practice_name: 'Providence Heart', address_line1: '9427 SW Barnes Rd', city: 'Portland', state: 'OR', zip: '97225', latitude: 45.5039, longitude: -122.7683, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['Providence', 'Regence', 'Cigna'] },
    { npi: '1000000123', first_name: 'Andrew', last_name: 'Mitchell', specialty_primary: 'Orthopedics', phone: '(503) 555-0223', practice_name: 'Portland Orthopedics', address_line1: '2222 NW Lovejoy St', city: 'Portland', state: 'OR', zip: '97210', latitude: 45.5312, longitude: -122.6961, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Moda', 'Providence', 'UnitedHealthcare'] },

    // Hawaii
    { npi: '1000000124', first_name: 'David', last_name: 'Yamamoto', specialty_primary: 'Family Medicine', phone: '(808) 555-0224', practice_name: 'Queens Family Medicine', address_line1: '1301 Punchbowl St', city: 'Honolulu', state: 'HI', zip: '96813', latitude: 21.3110, longitude: -157.8538, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['HMSA', 'Kaiser Hawaii', 'UnitedHealthcare'] },
    { npi: '1000000125', first_name: 'Jennifer', last_name: 'Nakamura', specialty_primary: 'Cardiology', phone: '(808) 555-0225', practice_name: 'Hawaii Heart', address_line1: '550 S Beretania St', city: 'Honolulu', state: 'HI', zip: '96813', latitude: 21.3061, longitude: -157.8554, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['HMSA', 'Kaiser', 'AlohaCare'] },

    // Alaska
    { npi: '1000000126', first_name: 'Michael', last_name: 'Anderson', specialty_primary: 'Family Medicine', phone: '(907) 555-0226', practice_name: 'Providence Alaska Family', address_line1: '3200 Providence Dr', city: 'Anchorage', state: 'AK', zip: '99508', latitude: 61.1882, longitude: -149.8195, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Premera AK', 'Moda', 'Aetna'] },
    { npi: '1000000127', first_name: 'Sarah', last_name: 'Peterson', specialty_primary: 'Internal Medicine', phone: '(907) 555-0227', practice_name: 'Anchorage Internal Med', address_line1: '4100 Lake Otis Pkwy', city: 'Anchorage', state: 'AK', zip: '99508', latitude: 61.1834, longitude: -149.8321, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Premera', 'Cigna', 'UnitedHealthcare'] },
  ];

  // ===== INTERNATIONAL DOCTORS =====

  // United Kingdom - London
  const ukDoctors = [
    { credential_id: '1234567', credential_system_id: 2, country_code: 'GB', first_name: 'James', last_name: 'Harrison', specialty_primary: 'General Practice', phone: '020 7123 4567', practice_name: 'Westminster Medical Centre', address_line1: '10 Harley Street', city: 'London', region: 'Greater London', postal_code: 'SW1A1AA', latitude: 51.5014, longitude: -0.1419, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['NHS', 'BUPA', 'AXA Health'] },
    { credential_id: '2345678', credential_system_id: 2, country_code: 'GB', first_name: 'Elizabeth', last_name: 'Churchill', specialty_primary: 'Cardiology', phone: '020 7234 5678', practice_name: 'Royal Heart Institute', address_line1: '25 Wimpole Street', city: 'London', region: 'Greater London', postal_code: 'W1G0PG', latitude: 51.5195, longitude: -0.1478, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['NHS', 'BUPA', 'Vitality'] },
    { credential_id: '3456789', credential_system_id: 2, country_code: 'GB', first_name: 'William', last_name: 'Campbell', specialty_primary: 'Pediatrics', phone: '020 7345 6789', practice_name: 'Great Ormond Street Clinic', address_line1: '100 Great Ormond St', city: 'London', region: 'Greater London', postal_code: 'WC1N3JH', latitude: 51.5224, longitude: -0.1201, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['NHS', 'BUPA'] },
    { credential_id: '4567890', credential_system_id: 2, country_code: 'GB', first_name: 'Catherine', last_name: 'Stewart', specialty_primary: 'Dermatology', phone: '020 7456 7890', practice_name: 'Chelsea Skin Clinic', address_line1: '42 Kings Road', city: 'London', region: 'Greater London', postal_code: 'SW3 4UD', latitude: 51.4920, longitude: -0.1605, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['BUPA', 'AXA Health', 'Vitality'] },
    // Manchester
    { credential_id: '5678901', credential_system_id: 2, country_code: 'GB', first_name: 'David', last_name: 'Wright', specialty_primary: 'Family Medicine', phone: '0161 234 5678', practice_name: 'Manchester Medical Group', address_line1: '50 Deansgate', city: 'Manchester', region: 'Greater Manchester', postal_code: 'M11AE', latitude: 53.4808, longitude: -2.2426, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['NHS', 'BUPA'] },
    // Edinburgh
    { credential_id: '6789012', credential_system_id: 2, country_code: 'GB', first_name: 'Fiona', last_name: 'MacLeod', specialty_primary: 'Internal Medicine', phone: '0131 555 1234', practice_name: 'Edinburgh Royal Infirmary', address_line1: '51 Little France', city: 'Edinburgh', region: 'Scotland', postal_code: 'EH16 4SA', latitude: 55.9219, longitude: -3.1357, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['NHS', 'BUPA'] },
  ];

  // Canada - Toronto, Vancouver, Montreal
  const canadaDoctors = [
    { credential_id: '12345', credential_system_id: 3, country_code: 'CA', first_name: 'Robert', last_name: 'Tremblay', specialty_primary: 'Family Medicine', phone: '(416) 555-0001', practice_name: 'Toronto Family Health', address_line1: '610 University Ave', city: 'Toronto', region: 'Ontario', postal_code: 'M5G2M9', latitude: 43.6565, longitude: -79.3903, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Provincial Health Insurance', 'Sun Life', 'Manulife'] },
    { credential_id: '23456', credential_system_id: 3, country_code: 'CA', first_name: 'Marie', last_name: 'Gagnon', specialty_primary: 'Cardiology', phone: '(416) 555-0002', practice_name: 'Heart & Stroke Foundation Clinic', address_line1: '2075 Bayview Ave', city: 'Toronto', region: 'Ontario', postal_code: 'M4N3M5', latitude: 43.7216, longitude: -79.3854, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Provincial Health Insurance', 'Sun Life'] },
    { credential_id: '34567', credential_system_id: 3, country_code: 'CA', first_name: 'Jean', last_name: 'Bouchard', specialty_primary: 'Pediatrics', phone: '(514) 555-0003', practice_name: 'Montreal Childrens Hospital', address_line1: '1001 boul. Décarie', city: 'Montreal', region: 'Quebec', postal_code: 'H4A3J1', latitude: 45.4774, longitude: -73.6199, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Provincial Health Insurance', 'Manulife'] },
    // Vancouver
    { credential_id: '45678', credential_system_id: 3, country_code: 'CA', first_name: 'Jennifer', last_name: 'Wong', specialty_primary: 'Family Medicine', phone: '(604) 555-0004', practice_name: 'Vancouver General Practice', address_line1: '899 W 12th Ave', city: 'Vancouver', region: 'British Columbia', postal_code: 'V5Z1N1', latitude: 49.2611, longitude: -123.1212, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Provincial Health Insurance', 'Sun Life'] },
    { credential_id: '56789', credential_system_id: 3, country_code: 'CA', first_name: 'Michael', last_name: 'Singh', specialty_primary: 'Orthopedics', phone: '(604) 555-0005', practice_name: 'BC Sports Medicine', address_line1: '2553 W Broadway', city: 'Vancouver', region: 'British Columbia', postal_code: 'V6K2E9', latitude: 49.2634, longitude: -123.1651, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['Provincial Health Insurance', 'Manulife', 'Sun Life'] },
  ];

  // Australia - Sydney, Melbourne, Brisbane
  const australiaDoctors = [
    { credential_id: 'MED0001234567', credential_system_id: 4, country_code: 'AU', first_name: 'James', last_name: 'Kelly', specialty_primary: 'General Practice', phone: '02 9123 4567', practice_name: 'Sydney Medical Centre', address_line1: '100 George Street', city: 'Sydney', region: 'NSW', postal_code: '2000', latitude: -33.8688, longitude: 151.2093, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['Medicare Australia', 'Medibank', 'BUPA Australia'] },
    { credential_id: 'MED0002345678', credential_system_id: 4, country_code: 'AU', first_name: 'Sarah', last_name: 'Thompson', specialty_primary: 'Cardiology', phone: '02 9234 5678', practice_name: 'Royal Prince Alfred Hospital', address_line1: '50 Missenden Rd', city: 'Camperdown', region: 'NSW', postal_code: '2050', latitude: -33.8889, longitude: 151.1808, accepts_new_patients: true, board_certified: true, years_experience: 20, insurance: ['Medicare Australia', 'Medibank'] },
    { credential_id: 'MED0003456789', credential_system_id: 4, country_code: 'AU', first_name: 'David', last_name: 'OBrien', specialty_primary: 'Pediatrics', phone: '03 9345 6789', practice_name: 'Royal Childrens Hospital', address_line1: '50 Flemington Rd', city: 'Parkville', region: 'VIC', postal_code: '3052', latitude: -37.7930, longitude: 144.9498, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['Medicare Australia', 'HCF', 'BUPA Australia'] },
    // Melbourne
    { credential_id: 'MED0004567890', credential_system_id: 4, country_code: 'AU', first_name: 'Emma', last_name: 'Williams', specialty_primary: 'Family Medicine', phone: '03 9456 7890', practice_name: 'Melbourne CBD Medical', address_line1: '250 Collins Street', city: 'Melbourne', region: 'VIC', postal_code: '3000', latitude: -37.8136, longitude: 144.9631, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Medicare Australia', 'Medibank', 'NIB'] },
    // Brisbane
    { credential_id: 'MED0005678901', credential_system_id: 4, country_code: 'AU', first_name: 'Michael', last_name: 'Davis', specialty_primary: 'Dermatology', phone: '07 3567 8901', practice_name: 'Brisbane Skin Clinic', address_line1: '300 Queen Street', city: 'Brisbane', region: 'QLD', postal_code: '4000', latitude: -27.4698, longitude: 153.0251, accepts_new_patients: true, board_certified: true, years_experience: 11, insurance: ['Medicare Australia', 'HBF', 'Medibank'] },
  ];

  // Germany - Berlin, Munich
  const germanyDoctors = [
    { credential_id: 'BAK123456', credential_system_id: 5, country_code: 'DE', first_name: 'Hans', last_name: 'Mueller', specialty_primary: 'Family Medicine', phone: '030 1234 5678', practice_name: 'Praxis am Kudamm', address_line1: 'Kurfürstendamm 100', city: 'Berlin', region: 'Berlin', postal_code: '10715', latitude: 52.4934, longitude: 13.3158, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['Techniker Krankenkasse', 'AOK', 'Allianz Private'] },
    { credential_id: 'BAK234567', credential_system_id: 5, country_code: 'DE', first_name: 'Anna', last_name: 'Schmidt', specialty_primary: 'Cardiology', phone: '030 2345 6789', practice_name: 'Deutsches Herzzentrum', address_line1: 'Augustenburger Platz 1', city: 'Berlin', region: 'Berlin', postal_code: '13353', latitude: 52.5491, longitude: 13.3502, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['AOK', 'Barmer', 'DKV'] },
    // Munich
    { credential_id: 'BAK345678', credential_system_id: 5, country_code: 'DE', first_name: 'Thomas', last_name: 'Weber', specialty_primary: 'Internal Medicine', phone: '089 3456 7890', practice_name: 'Klinikum der Universität München', address_line1: 'Marchioninistraße 15', city: 'Munich', region: 'Bavaria', postal_code: '81377', latitude: 48.1103, longitude: 11.4728, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Techniker Krankenkasse', 'AOK', 'Allianz Private'] },
    { credential_id: 'BAK456789', credential_system_id: 5, country_code: 'DE', first_name: 'Julia', last_name: 'Fischer', specialty_primary: 'Pediatrics', phone: '089 4567 8901', practice_name: 'Kinderarztpraxis Schwabing', address_line1: 'Leopoldstraße 50', city: 'Munich', region: 'Bavaria', postal_code: '80802', latitude: 48.1628, longitude: 11.5840, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['AOK', 'Barmer', 'Techniker Krankenkasse'] },
  ];

  // France - Paris
  const franceDoctors = [
    { credential_id: '10000000001', credential_system_id: 6, country_code: 'FR', first_name: 'Pierre', last_name: 'Dubois', specialty_primary: 'Family Medicine', phone: '01 23 45 67 89', practice_name: 'Cabinet Médical Haussmann', address_line1: '50 Boulevard Haussmann', city: 'Paris', region: 'Île-de-France', postal_code: '75009', latitude: 48.8737, longitude: 2.3316, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['Sécurité Sociale', 'MGEN', 'Harmonie Mutuelle'] },
    { credential_id: '10000000002', credential_system_id: 6, country_code: 'FR', first_name: 'Marie', last_name: 'Laurent', specialty_primary: 'Cardiology', phone: '01 34 56 78 90', practice_name: 'Hôpital Georges Pompidou', address_line1: '20 Rue Leblanc', city: 'Paris', region: 'Île-de-France', postal_code: '75015', latitude: 48.8383, longitude: 2.2725, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Sécurité Sociale', 'AXA France'] },
    { credential_id: '10000000003', credential_system_id: 6, country_code: 'FR', first_name: 'Jean', last_name: 'Martin', specialty_primary: 'Dermatology', phone: '01 45 67 89 01', practice_name: 'Clinique Dermatologique Paris', address_line1: '15 Rue de Rivoli', city: 'Paris', region: 'Île-de-France', postal_code: '75001', latitude: 48.8566, longitude: 2.3522, accepts_new_patients: true, board_certified: true, years_experience: 13, insurance: ['Sécurité Sociale', 'MGEN'] },
  ];

  // Japan - Tokyo
  const japanDoctors = [
    { credential_id: 'MHLW001234', credential_system_id: 7, country_code: 'JP', first_name: 'Takeshi', last_name: 'Yamamoto', specialty_primary: 'Family Medicine', phone: '03-1234-5678', practice_name: '山本内科クリニック', address_line1: '1-1-1 Marunouchi', city: 'Tokyo', region: 'Tokyo', postal_code: '100-0005', latitude: 35.6812, longitude: 139.7671, accepts_new_patients: true, board_certified: true, years_experience: 19, insurance: ['National Health Insurance', 'Employee Health Insurance'] },
    { credential_id: 'MHLW002345', credential_system_id: 7, country_code: 'JP', first_name: 'Yuki', last_name: 'Tanaka', specialty_primary: 'Cardiology', phone: '03-2345-6789', practice_name: '東京心臓病センター', address_line1: '2-2-2 Shinjuku', city: 'Tokyo', region: 'Tokyo', postal_code: '160-0022', latitude: 35.6896, longitude: 139.6917, accepts_new_patients: true, board_certified: true, years_experience: 23, insurance: ['National Health Insurance', 'Nippon Life'] },
    { credential_id: 'MHLW003456', credential_system_id: 7, country_code: 'JP', first_name: 'Kenji', last_name: 'Suzuki', specialty_primary: 'Pediatrics', phone: '03-3456-7890', practice_name: '鈴木小児科医院', address_line1: '3-3-3 Shibuya', city: 'Tokyo', region: 'Tokyo', postal_code: '150-0002', latitude: 35.6580, longitude: 139.7016, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['National Health Insurance'] },
  ];

  // India - Mumbai, Delhi, Bangalore
  const indiaDoctors = [
    { credential_id: 'NMC123456', credential_system_id: 8, country_code: 'IN', first_name: 'Rajesh', last_name: 'Sharma', specialty_primary: 'Family Medicine', phone: '+91 22 2345 6789', practice_name: 'Apollo Clinic Colaba', address_line1: 'Colaba Causeway', city: 'Mumbai', region: 'Maharashtra', postal_code: '400005', latitude: 18.9220, longitude: 72.8347, accepts_new_patients: true, board_certified: true, years_experience: 16, insurance: ['Ayushman Bharat', 'Star Health', 'Max Bupa'] },
    { credential_id: 'NMC234567', credential_system_id: 8, country_code: 'IN', first_name: 'Priya', last_name: 'Patel', specialty_primary: 'Cardiology', phone: '+91 22 3456 7890', practice_name: 'Asian Heart Institute', address_line1: 'G/N Block, Bandra Kurla Complex', city: 'Mumbai', region: 'Maharashtra', postal_code: '400051', latitude: 19.0596, longitude: 72.8656, accepts_new_patients: true, board_certified: true, years_experience: 21, insurance: ['Star Health', 'ICICI Lombard'] },
    { credential_id: 'NMC345678', credential_system_id: 8, country_code: 'IN', first_name: 'Arun', last_name: 'Kumar', specialty_primary: 'Pediatrics', phone: '+91 11 4567 8901', practice_name: 'Max Super Speciality Hospital', address_line1: 'Press Enclave Marg, Saket', city: 'New Delhi', region: 'Delhi', postal_code: '110017', latitude: 28.5298, longitude: 77.2117, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['Ayushman Bharat', 'HDFC ERGO'] },
    { credential_id: 'NMC456789', credential_system_id: 8, country_code: 'IN', first_name: 'Deepa', last_name: 'Krishnan', specialty_primary: 'Dermatology', phone: '+91 80 5678 9012', practice_name: 'Manipal Hospital Whitefield', address_line1: 'ITPL Main Road, Whitefield', city: 'Bangalore', region: 'Karnataka', postal_code: '560066', latitude: 12.9865, longitude: 77.7333, accepts_new_patients: true, board_certified: true, years_experience: 12, insurance: ['Star Health', 'Bajaj Allianz'] },
  ];

  // Brazil - Sao Paulo, Rio de Janeiro
  const brazilDoctors = [
    { credential_id: 'CRM-SP123456', credential_system_id: 9, country_code: 'BR', first_name: 'Carlos', last_name: 'Silva', specialty_primary: 'Family Medicine', phone: '+55 11 3456-7890', practice_name: 'Hospital Israelita Albert Einstein', address_line1: 'Av. Albert Einstein, 627', city: 'São Paulo', region: 'São Paulo', postal_code: '05652-900', latitude: -23.5988, longitude: -46.7148, accepts_new_patients: true, board_certified: true, years_experience: 18, insurance: ['SUS', 'Amil', 'Bradesco Saúde'] },
    { credential_id: 'CRM-SP234567', credential_system_id: 9, country_code: 'BR', first_name: 'Ana', last_name: 'Santos', specialty_primary: 'Cardiology', phone: '+55 11 4567-8901', practice_name: 'InCor - Instituto do Coração', address_line1: 'Av. Dr. Enéas Carvalho de Aguiar, 44', city: 'São Paulo', region: 'São Paulo', postal_code: '05403-900', latitude: -23.5574, longitude: -46.6728, accepts_new_patients: true, board_certified: true, years_experience: 23, insurance: ['SUS', 'Unimed', 'SulAmérica'] },
    { credential_id: 'CRM-RJ345678', credential_system_id: 9, country_code: 'BR', first_name: 'Ricardo', last_name: 'Oliveira', specialty_primary: 'Pediatrics', phone: '+55 21 5678-9012', practice_name: 'Hospital Copa Star', address_line1: 'Rua Figueiredo Magalhães, 875', city: 'Rio de Janeiro', region: 'Rio de Janeiro', postal_code: '22031-011', latitude: -22.9649, longitude: -43.1863, accepts_new_patients: true, board_certified: true, years_experience: 15, insurance: ['SUS', 'Golden Cross', 'Amil'] },
  ];

  // Mexico - Mexico City, Guadalajara
  const mexicoDoctors = [
    { credential_id: 'CEDPROF12345678', credential_system_id: 10, country_code: 'MX', first_name: 'Miguel', last_name: 'González', specialty_primary: 'Family Medicine', phone: '+52 55 1234 5678', practice_name: 'Hospital Ángeles Pedregal', address_line1: 'Camino a Santa Teresa 1055', city: 'Ciudad de México', region: 'CDMX', postal_code: '10700', latitude: 19.3092, longitude: -99.2156, accepts_new_patients: true, board_certified: true, years_experience: 17, insurance: ['IMSS', 'ISSSTE', 'GNP Seguros'] },
    { credential_id: 'CEDPROF23456789', credential_system_id: 10, country_code: 'MX', first_name: 'María', last_name: 'Hernández', specialty_primary: 'Cardiology', phone: '+52 55 2345 6789', practice_name: 'Instituto Nacional de Cardiología', address_line1: 'Juan Badiano 1', city: 'Ciudad de México', region: 'CDMX', postal_code: '14080', latitude: 19.2906, longitude: -99.1533, accepts_new_patients: true, board_certified: true, years_experience: 22, insurance: ['IMSS', 'Seguros Monterrey'] },
    { credential_id: 'CEDPROF34567890', credential_system_id: 10, country_code: 'MX', first_name: 'Jorge', last_name: 'Ramírez', specialty_primary: 'Pediatrics', phone: '+52 33 3456 7890', practice_name: 'Hospital San Javier', address_line1: 'Av. Pablo Casals 640', city: 'Guadalajara', region: 'Jalisco', postal_code: '44670', latitude: 20.6847, longitude: -103.3833, accepts_new_patients: true, board_certified: true, years_experience: 14, insurance: ['IMSS', 'ISSSTE', 'AXA Seguros'] },
  ];

  // Add all international doctors to the main list
  const internationalDoctors = [
    ...ukDoctors,
    ...canadaDoctors,
    ...australiaDoctors,
    ...germanyDoctors,
    ...franceDoctors,
    ...japanDoctors,
    ...indiaDoctors,
    ...brazilDoctors,
    ...mexicoDoctors,
  ];

  // Add US doctors
  for (const doc of sampleDoctors) {
    const id = uuidv4();
    store.doctors.set(id, {
      id,
      ...doc,
      country_code: 'US',
      credential_system_id: 1,
      license_status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // Add some availability
    const today = new Date();
    const slots = [];
    for (let i = 1; i <= 5; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      slots.push({
        id: uuidv4(),
        doctor_id: id,
        available_date: date.toISOString().split('T')[0],
        available_time: '09:00:00',
        slot_type: 'new_patient',
        is_booked: false,
        last_verified: new Date().toISOString(),
      });
      slots.push({
        id: uuidv4(),
        doctor_id: id,
        available_date: date.toISOString().split('T')[0],
        available_time: '14:00:00',
        slot_type: 'new_patient',
        is_booked: false,
        last_verified: new Date().toISOString(),
      });
    }
    store.availability.set(id, slots);
  }

  // Add international doctors
  for (const doc of internationalDoctors) {
    const id = uuidv4();
    store.doctors.set(id, {
      id,
      ...doc,
      license_status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    // Add some availability
    const today = new Date();
    const slots = [];
    for (let i = 1; i <= 5; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      slots.push({
        id: uuidv4(),
        doctor_id: id,
        available_date: date.toISOString().split('T')[0],
        available_time: '09:00:00',
        slot_type: 'new_patient',
        is_booked: false,
        last_verified: new Date().toISOString(),
      });
      slots.push({
        id: uuidv4(),
        doctor_id: id,
        available_date: date.toISOString().split('T')[0],
        available_time: '14:00:00',
        slot_type: 'new_patient',
        is_booked: false,
        last_verified: new Date().toISOString(),
      });
    }
    store.availability.set(id, slots);
  }

  console.log(`Initialized mock database with ${store.doctors.size} doctors (${sampleDoctors.length} US, ${internationalDoctors.length} international)`);
}

// Initialize on import
initializeMockData();

// Mock query function
export async function query<T>(_text: string, _params?: unknown[]): Promise<{ rows: T[]; rowCount: number }> {
  // This is a simplified mock - in real implementation you'd parse SQL
  // For now, return empty results that will be overridden by mock services
  return { rows: [], rowCount: 0 };
}

export async function healthCheck(): Promise<boolean> {
  return true;
}

export async function closePool(): Promise<void> {
  console.log('Mock database closed');
}

export { store };

// Export mock data accessors
export const mockDb = {
  getDoctors: () => Array.from(store.doctors.values()),
  getDoctor: (id: string) => store.doctors.get(id),
  getSpecialties: () => store.specialties,
  getInsurance: () => store.insurance,
  getBookings: () => Array.from(store.bookings.values()),
  getBooking: (id: string) => store.bookings.get(id),
  addBooking: (booking: any) => {
    const id = uuidv4();
    const newBooking = { id, ...booking, created_at: new Date().toISOString() };
    store.bookings.set(id, newBooking);
    return newBooking;
  },
  updateBooking: (id: string, data: any) => {
    const booking = store.bookings.get(id);
    if (booking) {
      const updated = { ...booking, ...data, updated_at: new Date().toISOString() };
      store.bookings.set(id, updated);
      return updated;
    }
    return null;
  },
  getAvailability: (doctorId: string) => store.availability.get(doctorId) || [],
  recordSearch: (data: any) => {
    store.searches.push({ ...data, created_at: new Date().toISOString() });
  },
  getSearchCount: () => store.searches.length,
};
