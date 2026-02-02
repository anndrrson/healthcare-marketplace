-- Migration 002: Data Freshness Tracking
-- Adds columns and tables for tracking data quality and verification status

-- Add data source tracking to doctors table
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS data_source VARCHAR(50);
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS scrape_timestamp TIMESTAMP WITH TIME ZONE;
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'unverified';

-- Create verification status enum if using strict typing
-- CREATE TYPE verification_status_type AS ENUM ('unverified', 'verified', 'stale', 'invalid');

-- Add index for data quality queries
CREATE INDEX IF NOT EXISTS idx_doctors_data_source ON doctors(data_source) WHERE data_source IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_doctors_scrape_timestamp ON doctors(scrape_timestamp) WHERE scrape_timestamp IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_doctors_verification_status ON doctors(verification_status);
CREATE INDEX IF NOT EXISTS idx_doctors_stale_records ON doctors(scrape_timestamp, verification_status)
    WHERE scrape_timestamp < NOW() - INTERVAL '90 days';

-- Voice AI calls tracking table
CREATE TABLE IF NOT EXISTS voice_ai_calls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    call_id VARCHAR(100) UNIQUE NOT NULL,
    provider VARCHAR(20) NOT NULL, -- 'bland' or 'vapi'
    status VARCHAR(30) NOT NULL,
    call_type VARCHAR(50) NOT NULL,
    doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
    transcript TEXT,
    analysis JSONB,
    call_length INTEGER, -- in seconds
    recording_url VARCHAR(500),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_voice_ai_calls_doctor ON voice_ai_calls(doctor_id);
CREATE INDEX IF NOT EXISTS idx_voice_ai_calls_type ON voice_ai_calls(call_type);
CREATE INDEX IF NOT EXISTS idx_voice_ai_calls_status ON voice_ai_calls(status);
CREATE INDEX IF NOT EXISTS idx_voice_ai_calls_created ON voice_ai_calls(created_at);

-- Voice AI bookings table
CREATE TABLE IF NOT EXISTS voice_ai_bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    patient_name VARCHAR(255) NOT NULL,
    patient_phone VARCHAR(30) NOT NULL,
    appointment_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(30) DEFAULT 'pending', -- pending, confirmed, cancelled
    confirmed_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_voice_ai_bookings_doctor ON voice_ai_bookings(doctor_id);
CREATE INDEX IF NOT EXISTS idx_voice_ai_bookings_status ON voice_ai_bookings(status);
CREATE INDEX IF NOT EXISTS idx_voice_ai_bookings_appointment ON voice_ai_bookings(appointment_time);

-- Trigger for voice_ai_bookings updated_at
CREATE TRIGGER update_voice_ai_bookings_updated_at
    BEFORE UPDATE ON voice_ai_bookings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Data quality reports table
CREATE TABLE IF NOT EXISTS data_quality_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_type VARCHAR(50) NOT NULL, -- 'stale_records', 'duplicates', 'invalid_credentials', etc.
    country_code CHAR(2),
    total_records INTEGER NOT NULL,
    flagged_records INTEGER NOT NULL,
    details JSONB,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_data_quality_reports_type ON data_quality_reports(report_type);
CREATE INDEX IF NOT EXISTS idx_data_quality_reports_country ON data_quality_reports(country_code);
CREATE INDEX IF NOT EXISTS idx_data_quality_reports_generated ON data_quality_reports(generated_at);

-- Credential verification history table
CREATE TABLE IF NOT EXISTS credential_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    credential_system VARCHAR(20) NOT NULL, -- 'NPI', 'GMC', 'AHPRA', etc.
    credential_id VARCHAR(50) NOT NULL,
    verification_result VARCHAR(20) NOT NULL, -- 'valid', 'invalid', 'expired', 'not_found', 'error'
    verification_source VARCHAR(50) NOT NULL, -- 'nppes_api', 'gmc_register', etc.
    response_data JSONB,
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE -- when re-verification is needed
);

CREATE INDEX IF NOT EXISTS idx_credential_verifications_doctor ON credential_verifications(doctor_id);
CREATE INDEX IF NOT EXISTS idx_credential_verifications_result ON credential_verifications(verification_result);
CREATE INDEX IF NOT EXISTS idx_credential_verifications_expires ON credential_verifications(expires_at);

-- Add comment explaining the migration
COMMENT ON COLUMN doctors.data_source IS 'Source of doctor data: npi_registry, gmc_register, ahpra, manual, etc.';
COMMENT ON COLUMN doctors.scrape_timestamp IS 'When this record was last scraped/updated from external source';
COMMENT ON COLUMN doctors.verification_status IS 'Current verification status: unverified, verified, stale, invalid';
