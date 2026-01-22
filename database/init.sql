-- Healthcare Marketplace Database Schema
-- PostgreSQL 15
-- International Support Version

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable PostGIS for geo queries (optional, will use Haversine if not available)
-- CREATE EXTENSION IF NOT EXISTS postgis;

-- Create custom ENUM types
CREATE TYPE license_status AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE slot_type AS ENUM ('new_patient', 'follow_up', 'urgent');
CREATE TYPE verification_method AS ENUM ('manual', 'voice_ai', 'api');
CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed');
CREATE TYPE distance_unit AS ENUM ('mi', 'km');

-- Countries table (ISO 3166-1 alpha-2)
CREATE TABLE countries (
    code CHAR(2) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone_code VARCHAR(10),
    distance_unit distance_unit DEFAULT 'km',
    locale VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Healthcare credential systems (supports NPI, GMC, AHPRA, etc.)
CREATE TABLE healthcare_credential_systems (
    id SERIAL PRIMARY KEY,
    country_code CHAR(2) NOT NULL REFERENCES countries(code),
    system_name VARCHAR(100) NOT NULL,
    system_code VARCHAR(20) NOT NULL,
    id_format VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(country_code, system_code)
);

-- Specialties table
CREATE TABLE specialties (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Doctors table (internationalized)
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- Country and credential fields (international support)
    country_code CHAR(2) DEFAULT 'US' REFERENCES countries(code),
    credential_system_id INTEGER REFERENCES healthcare_credential_systems(id),
    credential_id VARCHAR(50),
    -- Legacy NPI field for US backward compatibility (now nullable)
    npi VARCHAR(20) UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    specialty_primary VARCHAR(100) NOT NULL,
    specialty_secondary VARCHAR(100),
    phone VARCHAR(30),
    phone_country_code VARCHAR(10),
    email VARCHAR(255),
    practice_name VARCHAR(255),
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    -- Expanded region field (was state VARCHAR(2), now supports international regions)
    region VARCHAR(100),
    -- Legacy state field for US backward compatibility
    state VARCHAR(100),
    -- International postal code (was zip VARCHAR(10))
    postal_code VARCHAR(20),
    -- Legacy zip field for US backward compatibility
    zip VARCHAR(20),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    license_number VARCHAR(50),
    -- Expanded license region field
    license_region VARCHAR(100),
    -- Legacy license_state for US backward compatibility
    license_state VARCHAR(100),
    license_status license_status DEFAULT 'active',
    license_expiry DATE,
    board_certified BOOLEAN DEFAULT FALSE,
    years_experience INTEGER,
    accepts_new_patients BOOLEAN DEFAULT TRUE,
    profile_image_url VARCHAR(500),
    bio TEXT,
    languages TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Availability slots table
CREATE TABLE availability_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    available_date DATE NOT NULL,
    available_time TIME NOT NULL,
    slot_type slot_type DEFAULT 'new_patient',
    is_booked BOOLEAN DEFAULT FALSE,
    last_verified TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    verification_method verification_method DEFAULT 'manual',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(doctor_id, available_date, available_time)
);

-- Availability checks table (for tracking verification history)
CREATE TABLE availability_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    check_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    next_available DATE,
    response_received BOOLEAN DEFAULT FALSE,
    notes TEXT,
    checked_by VARCHAR(50) DEFAULT 'manual',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insurance providers table (internationalized)
CREATE TABLE insurance_providers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country_code CHAR(2) DEFAULT 'US' REFERENCES countries(code),
    common_names TEXT[],
    is_public_health BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(name, country_code)
);

-- Doctor-Insurance junction table
CREATE TABLE doctor_insurance (
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    insurance_id INTEGER NOT NULL REFERENCES insurance_providers(id) ON DELETE CASCADE,
    verified BOOLEAN DEFAULT FALSE,
    last_verified TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (doctor_id, insurance_id)
);

-- Booking requests table
CREATE TABLE booking_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_name VARCHAR(255) NOT NULL,
    patient_phone VARCHAR(20) NOT NULL,
    patient_email VARCHAR(255) NOT NULL,
    insurance_provider VARCHAR(255),
    preferred_dates JSONB,
    reason_for_visit TEXT,
    status booking_status DEFAULT 'pending',
    confirmation_method VARCHAR(50),
    booked_slot_time TIMESTAMP WITH TIME ZONE,
    admin_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Search analytics table (internationalized)
CREATE TABLE search_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    specialty VARCHAR(100),
    location VARCHAR(100),
    postal_code VARCHAR(20),
    zip VARCHAR(20),
    country_code CHAR(2) DEFAULT 'US',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    radius INTEGER,
    distance_unit distance_unit DEFAULT 'mi',
    results_count INTEGER,
    user_agent TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Taxonomy codes mapping table
CREATE TABLE taxonomy_codes (
    code VARCHAR(20) PRIMARY KEY,
    specialty_name VARCHAR(100) NOT NULL,
    category VARCHAR(50),
    description TEXT
);

-- Create indexes for performance
CREATE INDEX idx_doctors_npi ON doctors(npi) WHERE npi IS NOT NULL;
CREATE INDEX idx_doctors_specialty_primary ON doctors(specialty_primary);
CREATE INDEX idx_doctors_city ON doctors(city);
CREATE INDEX idx_doctors_state ON doctors(state) WHERE state IS NOT NULL;
CREATE INDEX idx_doctors_zip ON doctors(zip) WHERE zip IS NOT NULL;
CREATE INDEX idx_doctors_location ON doctors(latitude, longitude);
CREATE INDEX idx_doctors_accepts_new ON doctors(accepts_new_patients);
CREATE INDEX idx_doctors_license_status ON doctors(license_status);
-- International indexes
CREATE INDEX idx_doctors_country_code ON doctors(country_code);
CREATE INDEX idx_doctors_region ON doctors(region) WHERE region IS NOT NULL;
CREATE INDEX idx_doctors_postal_code ON doctors(postal_code) WHERE postal_code IS NOT NULL;
CREATE INDEX idx_doctors_credential ON doctors(credential_system_id, credential_id) WHERE credential_id IS NOT NULL;
CREATE INDEX idx_insurance_country ON insurance_providers(country_code);

CREATE INDEX idx_availability_doctor_id ON availability_slots(doctor_id);
CREATE INDEX idx_availability_date ON availability_slots(available_date);
CREATE INDEX idx_availability_not_booked ON availability_slots(doctor_id, available_date) WHERE is_booked = FALSE;

CREATE INDEX idx_booking_doctor_id ON booking_requests(doctor_id);
CREATE INDEX idx_booking_status ON booking_requests(status);
CREATE INDEX idx_booking_created_at ON booking_requests(created_at);

CREATE INDEX idx_search_analytics_created ON search_analytics(created_at);
CREATE INDEX idx_search_analytics_specialty ON search_analytics(specialty);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_doctors_updated_at
    BEFORE UPDATE ON doctors
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_availability_updated_at
    BEFORE UPDATE ON availability_slots
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_booking_updated_at
    BEFORE UPDATE ON booking_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert supported countries (Top 10 + more)
INSERT INTO countries (code, name, phone_code, distance_unit, locale) VALUES
    ('US', 'United States', '+1', 'mi', 'en-US'),
    ('GB', 'United Kingdom', '+44', 'mi', 'en-GB'),
    ('CA', 'Canada', '+1', 'km', 'en-CA'),
    ('AU', 'Australia', '+61', 'km', 'en-AU'),
    ('DE', 'Germany', '+49', 'km', 'de-DE'),
    ('FR', 'France', '+33', 'km', 'fr-FR'),
    ('JP', 'Japan', '+81', 'km', 'ja-JP'),
    ('IN', 'India', '+91', 'km', 'en-IN'),
    ('BR', 'Brazil', '+55', 'km', 'pt-BR'),
    ('MX', 'Mexico', '+52', 'km', 'es-MX'),
    ('ES', 'Spain', '+34', 'km', 'es-ES'),
    ('IT', 'Italy', '+39', 'km', 'it-IT'),
    ('NL', 'Netherlands', '+31', 'km', 'nl-NL'),
    ('SG', 'Singapore', '+65', 'km', 'en-SG'),
    ('NZ', 'New Zealand', '+64', 'km', 'en-NZ');

-- Insert healthcare credential systems
INSERT INTO healthcare_credential_systems (country_code, system_name, system_code, id_format, description) VALUES
    -- United States
    ('US', 'National Provider Identifier', 'NPI', '^\d{10}$', 'US healthcare provider identification number'),
    ('US', 'State Medical License', 'SML', NULL, 'State-issued medical license'),
    -- United Kingdom
    ('GB', 'General Medical Council', 'GMC', '^\d{7}$', 'UK doctor registration number'),
    ('GB', 'Nursing and Midwifery Council', 'NMC', NULL, 'UK nursing registration'),
    -- Canada
    ('CA', 'College of Physicians Ontario', 'CPSO', '^\d{5,6}$', 'Ontario physician license'),
    ('CA', 'College of Physicians BC', 'CPSBC', NULL, 'British Columbia physician license'),
    ('CA', 'Collège des médecins du Québec', 'CMQ', NULL, 'Quebec physician license'),
    -- Australia
    ('AU', 'Australian Health Practitioner Regulation Agency', 'AHPRA', '^[A-Z]{3}\d{10}$', 'Australian healthcare provider number'),
    ('AU', 'Medicare Provider Number', 'MPN', NULL, 'Australian Medicare provider'),
    -- Germany
    ('DE', 'Bundesärztekammer', 'BAK', NULL, 'German Medical Association registration'),
    ('DE', 'Kassenärztliche Vereinigung', 'KV', NULL, 'German statutory health insurance doctor'),
    -- France
    ('FR', 'Répertoire Partagé des Professionnels de Santé', 'RPPS', '^\d{11}$', 'French healthcare professional ID'),
    -- Japan
    ('JP', 'Ministry of Health, Labour and Welfare', 'MHLW', NULL, 'Japanese medical license'),
    -- India
    ('IN', 'National Medical Commission', 'NMC', NULL, 'Indian medical registration (formerly MCI)'),
    ('IN', 'State Medical Council', 'SMC', NULL, 'State-level medical registration'),
    -- Brazil
    ('BR', 'Conselho Regional de Medicina', 'CRM', '^CRM\/[A-Z]{2}\s\d+$', 'Brazilian regional medical council'),
    -- Mexico
    ('MX', 'Cédula Profesional', 'CEDPROF', '^\d{7,8}$', 'Mexican professional license'),
    -- Spain
    ('ES', 'Colegio Oficial de Médicos', 'COM', NULL, 'Spanish medical college registration'),
    -- Italy
    ('IT', 'Ordine dei Medici', 'OMC', NULL, 'Italian medical board registration'),
    -- Netherlands
    ('NL', 'BIG-register', 'BIG', '^\d{11}$', 'Dutch healthcare professional register'),
    -- Singapore
    ('SG', 'Singapore Medical Council', 'SMC', NULL, 'Singapore medical registration'),
    -- New Zealand
    ('NZ', 'Medical Council of New Zealand', 'MCNZ', NULL, 'New Zealand medical registration');

-- Insert common insurance providers (US)
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('Aetna', 'US', ARRAY['Aetna Health', 'Aetna PPO', 'Aetna HMO'], false),
    ('Blue Cross Blue Shield', 'US', ARRAY['BCBS', 'Blue Cross', 'Blue Shield', 'Anthem'], false),
    ('Cigna', 'US', ARRAY['Cigna Health', 'Cigna PPO'], false),
    ('UnitedHealthcare', 'US', ARRAY['United Health', 'UHC', 'United Healthcare'], false),
    ('Humana', 'US', ARRAY['Humana Health'], false),
    ('Kaiser Permanente', 'US', ARRAY['Kaiser'], false),
    ('Medicare', 'US', ARRAY['Medicare Part A', 'Medicare Part B', 'Original Medicare'], true),
    ('Medicaid', 'US', ARRAY['State Medicaid'], true),
    ('Tricare', 'US', ARRAY['Military Insurance', 'Tricare Prime', 'Tricare Select'], true),
    ('Oscar Health', 'US', ARRAY['Oscar'], false),
    ('Molina Healthcare', 'US', ARRAY['Molina'], false),
    ('Centene', 'US', ARRAY['Ambetter', 'WellCare'], false);

-- Insert UK insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('NHS', 'GB', ARRAY['National Health Service'], true),
    ('BUPA', 'GB', ARRAY['Bupa Health'], false),
    ('AXA Health', 'GB', ARRAY['AXA PPP', 'AXA'], false),
    ('Aviva', 'GB', ARRAY['Aviva Health'], false),
    ('Vitality', 'GB', ARRAY['Vitality Health', 'PruHealth'], false),
    ('WPA', 'GB', ARRAY['Western Provident Association'], false);

-- Insert Canadian insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('Provincial Health Insurance', 'CA', ARRAY['OHIP', 'MSP', 'RAMQ', 'Alberta Health'], true),
    ('Sun Life', 'CA', ARRAY['Sun Life Financial'], false),
    ('Manulife', 'CA', ARRAY['Manulife Financial'], false),
    ('Great-West Life', 'CA', ARRAY['Canada Life', 'Great West'], false),
    ('Blue Cross Canada', 'CA', ARRAY['Blue Cross'], false),
    ('Green Shield Canada', 'CA', ARRAY['GSC'], false);

-- Insert Australian insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('Medicare Australia', 'AU', ARRAY['Medicare'], true),
    ('Medibank', 'AU', ARRAY['Medibank Private'], false),
    ('BUPA Australia', 'AU', ARRAY['Bupa'], false),
    ('HCF', 'AU', ARRAY['Hospitals Contribution Fund'], false),
    ('NIB', 'AU', ARRAY['NIB Health Funds'], false),
    ('HBF', 'AU', ARRAY['HBF Health'], false);

-- Insert German insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('Techniker Krankenkasse', 'DE', ARRAY['TK'], true),
    ('AOK', 'DE', ARRAY['Allgemeine Ortskrankenkasse'], true),
    ('Barmer', 'DE', ARRAY['Barmer GEK'], true),
    ('DAK-Gesundheit', 'DE', ARRAY['DAK'], true),
    ('Allianz Private', 'DE', ARRAY['Allianz Krankenversicherung'], false),
    ('DKV', 'DE', ARRAY['Deutsche Krankenversicherung'], false);

-- Insert French insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('Sécurité Sociale', 'FR', ARRAY['Assurance Maladie', 'CPAM'], true),
    ('MGEN', 'FR', ARRAY['Mutuelle Générale de l''Éducation Nationale'], false),
    ('Harmonie Mutuelle', 'FR', ARRAY['Harmonie'], false),
    ('AXA France', 'FR', ARRAY['AXA Santé'], false),
    ('Malakoff Humanis', 'FR', ARRAY['Malakoff'], false);

-- Insert Japanese insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('National Health Insurance', 'JP', ARRAY['Kokumin Kenko Hoken', '国民健康保険'], true),
    ('Employee Health Insurance', 'JP', ARRAY['Shakai Hoken', '社会保険'], true),
    ('Aflac Japan', 'JP', ARRAY['Aflac', 'アフラック'], false),
    ('Nippon Life', 'JP', ARRAY['日本生命'], false);

-- Insert Indian insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('Ayushman Bharat', 'IN', ARRAY['PMJAY', 'Pradhan Mantri Jan Arogya Yojana'], true),
    ('Star Health', 'IN', ARRAY['Star Health Insurance'], false),
    ('ICICI Lombard', 'IN', ARRAY['ICICI Health'], false),
    ('Max Bupa', 'IN', ARRAY['Niva Bupa'], false),
    ('New India Assurance', 'IN', ARRAY['NIACL'], false);

-- Insert Brazilian insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('SUS', 'BR', ARRAY['Sistema Único de Saúde'], true),
    ('Amil', 'BR', ARRAY['Amil Saúde'], false),
    ('Bradesco Saúde', 'BR', ARRAY['Bradesco'], false),
    ('SulAmérica', 'BR', ARRAY['Sul América Saúde'], false),
    ('Unimed', 'BR', ARRAY['Unimed Nacional'], false);

-- Insert Mexican insurance providers
INSERT INTO insurance_providers (name, country_code, common_names, is_public_health) VALUES
    ('IMSS', 'MX', ARRAY['Instituto Mexicano del Seguro Social'], true),
    ('ISSSTE', 'MX', ARRAY['Instituto de Seguridad y Servicios Sociales'], true),
    ('Seguros Monterrey', 'MX', ARRAY['New York Life Mexico'], false),
    ('GNP Seguros', 'MX', ARRAY['Grupo Nacional Provincial'], false),
    ('MetLife Mexico', 'MX', ARRAY['MetLife'], false);

-- Insert specialty categories
INSERT INTO specialties (name, category, description) VALUES
    ('Family Medicine', 'Primary Care', 'Comprehensive healthcare for all ages'),
    ('Internal Medicine', 'Primary Care', 'Adult primary care and disease prevention'),
    ('Pediatrics', 'Primary Care', 'Medical care for infants, children, and adolescents'),
    ('Cardiology', 'Specialist', 'Heart and cardiovascular system disorders'),
    ('Dermatology', 'Specialist', 'Skin, hair, and nail conditions'),
    ('Endocrinology', 'Specialist', 'Hormone and metabolic disorders'),
    ('Gastroenterology', 'Specialist', 'Digestive system disorders'),
    ('Neurology', 'Specialist', 'Brain and nervous system disorders'),
    ('Obstetrics & Gynecology', 'Specialist', 'Womens health and reproductive care'),
    ('Oncology', 'Specialist', 'Cancer diagnosis and treatment'),
    ('Ophthalmology', 'Specialist', 'Eye and vision care'),
    ('Orthopedics', 'Specialist', 'Bone, joint, and muscle conditions'),
    ('Otolaryngology', 'Specialist', 'Ear, nose, and throat conditions'),
    ('Psychiatry', 'Mental Health', 'Mental health and behavioral disorders'),
    ('Psychology', 'Mental Health', 'Psychological counseling and therapy'),
    ('Pulmonology', 'Specialist', 'Lung and respiratory disorders'),
    ('Rheumatology', 'Specialist', 'Autoimmune and joint diseases'),
    ('Urology', 'Specialist', 'Urinary tract and male reproductive health'),
    ('Allergy & Immunology', 'Specialist', 'Allergies and immune system disorders'),
    ('Anesthesiology', 'Surgical', 'Pain management and anesthesia'),
    ('Emergency Medicine', 'Emergency', 'Acute illness and injury care'),
    ('General Surgery', 'Surgical', 'Surgical procedures and interventions'),
    ('Plastic Surgery', 'Surgical', 'Reconstructive and cosmetic surgery'),
    ('Radiology', 'Diagnostic', 'Medical imaging and diagnosis'),
    ('Pathology', 'Diagnostic', 'Disease diagnosis through lab analysis');

-- Insert common taxonomy codes
INSERT INTO taxonomy_codes (code, specialty_name, category, description) VALUES
    ('207Q00000X', 'Family Medicine', 'Primary Care', 'Family Medicine'),
    ('207R00000X', 'Internal Medicine', 'Primary Care', 'Internal Medicine'),
    ('208000000X', 'Pediatrics', 'Primary Care', 'Pediatrics'),
    ('207RC0000X', 'Cardiology', 'Specialist', 'Cardiovascular Disease'),
    ('207N00000X', 'Dermatology', 'Specialist', 'Dermatology'),
    ('207RE0101X', 'Endocrinology', 'Specialist', 'Endocrinology, Diabetes & Metabolism'),
    ('207RG0100X', 'Gastroenterology', 'Specialist', 'Gastroenterology'),
    ('2084N0400X', 'Neurology', 'Specialist', 'Neurology'),
    ('207V00000X', 'Obstetrics & Gynecology', 'Specialist', 'Obstetrics & Gynecology'),
    ('207RX0202X', 'Oncology', 'Specialist', 'Medical Oncology'),
    ('207W00000X', 'Ophthalmology', 'Specialist', 'Ophthalmology'),
    ('207X00000X', 'Orthopedics', 'Specialist', 'Orthopaedic Surgery'),
    ('207Y00000X', 'Otolaryngology', 'Specialist', 'Otolaryngology'),
    ('2084P0800X', 'Psychiatry', 'Mental Health', 'Psychiatry'),
    ('103T00000X', 'Psychology', 'Mental Health', 'Psychologist'),
    ('207RP1001X', 'Pulmonology', 'Specialist', 'Pulmonary Disease'),
    ('207RR0500X', 'Rheumatology', 'Specialist', 'Rheumatology'),
    ('208800000X', 'Urology', 'Specialist', 'Urology'),
    ('207K00000X', 'Allergy & Immunology', 'Specialist', 'Allergy & Immunology'),
    ('207L00000X', 'Anesthesiology', 'Surgical', 'Anesthesiology'),
    ('207P00000X', 'Emergency Medicine', 'Emergency', 'Emergency Medicine'),
    ('208600000X', 'General Surgery', 'Surgical', 'Surgery'),
    ('208200000X', 'Plastic Surgery', 'Surgical', 'Plastic Surgery'),
    ('2085R0202X', 'Radiology', 'Diagnostic', 'Diagnostic Radiology'),
    ('207ZP0102X', 'Pathology', 'Diagnostic', 'Pathology');
