/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = pgm => {
  // Request status enum
  pgm.createType('request_status', ['open', 'responded', 'booked', 'expired', 'cancelled']);

  // Provider status enum
  pgm.createType('provider_status', ['pending', 'verified', 'suspended']);

  // Urgent requests table
  pgm.createTable('urgent_requests', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()')
    },
    patient_name: { type: 'varchar(255)', notNull: true },
    patient_email: { type: 'varchar(255)', notNull: true },
    patient_phone: { type: 'varchar(30)' },
    patient_token: { type: 'varchar(64)', notNull: true, unique: true },
    procedure_needed: { type: 'varchar(255)', notNull: true },
    procedure_category: { type: 'varchar(100)' },
    specialty_needed: { type: 'varchar(100)' },
    description: { type: 'text' },
    postal_code: { type: 'varchar(20)', notNull: true },
    city: { type: 'varchar(100)' },
    region: { type: 'varchar(100)' },
    country_code: { type: 'char(2)', default: 'US' },
    max_distance_miles: { type: 'integer', default: 50 },
    needed_within_days: { type: 'integer', notNull: true, default: 7 },
    flexible_on_location: { type: 'boolean', default: true },
    flexible_on_provider: { type: 'boolean', default: true },
    insurance_provider: { type: 'varchar(255)' },
    willing_to_pay_cash: { type: 'boolean', default: false },
    max_cash_price: { type: 'integer' },
    status: { type: 'request_status', default: 'open' },
    response_count: { type: 'integer', default: 0 },
    expires_at: { type: 'timestamp with time zone' },
    created_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') }
  });

  // Provider profiles table
  pgm.createTable('provider_profiles', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()')
    },
    doctor_id: { type: 'uuid', references: 'doctors(id)', onDelete: 'SET NULL' },
    provider_name: { type: 'varchar(255)', notNull: true },
    provider_email: { type: 'varchar(255)', notNull: true, unique: true },
    provider_phone: { type: 'varchar(30)' },
    provider_token: { type: 'varchar(64)', notNull: true, unique: true },
    practice_name: { type: 'varchar(255)' },
    practice_type: { type: 'varchar(100)' },
    address_line1: { type: 'varchar(255)' },
    city: { type: 'varchar(100)' },
    region: { type: 'varchar(100)' },
    postal_code: { type: 'varchar(20)' },
    country_code: { type: 'char(2)', default: 'US' },
    latitude: { type: 'decimal(10,8)' },
    longitude: { type: 'decimal(11,8)' },
    credential_type: { type: 'varchar(50)' },
    credential_number: { type: 'varchar(50)' },
    status: { type: 'provider_status', default: 'pending' },
    verified_at: { type: 'timestamp with time zone' },
    max_distance_miles: { type: 'integer', default: 25 },
    accepts_insurance: { type: 'boolean', default: true },
    accepts_cash: { type: 'boolean', default: true },
    response_count: { type: 'integer', default: 0 },
    booking_count: { type: 'integer', default: 0 },
    avg_response_time_hours: { type: 'decimal(5,2)' },
    created_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') }
  });

  // Provider procedures table
  pgm.createTable('provider_procedures', {
    id: 'id',
    provider_id: { type: 'uuid', notNull: true, references: 'provider_profiles(id)', onDelete: 'CASCADE' },
    procedure_name: { type: 'varchar(255)', notNull: true },
    procedure_category: { type: 'varchar(100)' },
    specialty: { type: 'varchar(100)' },
    typical_wait_days: { type: 'integer' },
    can_expedite: { type: 'boolean', default: false },
    accepts_insurance: { type: 'boolean', default: true },
    cash_price: { type: 'integer' },
    created_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') }
  });
  pgm.addConstraint('provider_procedures', 'provider_procedures_unique', {
    unique: ['provider_id', 'procedure_name']
  });

  // Request responses table
  pgm.createTable('request_responses', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()')
    },
    request_id: { type: 'uuid', notNull: true, references: 'urgent_requests(id)', onDelete: 'CASCADE' },
    provider_id: { type: 'uuid', notNull: true, references: 'provider_profiles(id)', onDelete: 'CASCADE' },
    available_date: { type: 'date' },
    available_time: { type: 'time' },
    available_within_days: { type: 'integer' },
    message: { type: 'text' },
    accepts_patient_insurance: { type: 'boolean' },
    cash_price_offered: { type: 'integer' },
    is_selected: { type: 'boolean', default: false },
    patient_viewed: { type: 'boolean', default: false },
    patient_viewed_at: { type: 'timestamp with time zone' },
    created_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') }
  });
  pgm.addConstraint('request_responses', 'request_responses_unique', {
    unique: ['request_id', 'provider_id']
  });

  // Procedure categories reference table
  pgm.createTable('procedure_categories', {
    id: 'id',
    name: { type: 'varchar(100)', notNull: true, unique: true },
    description: { type: 'text' },
    typical_specialties: { type: 'text[]' },
    examples: { type: 'text[]' }
  });

  // Insert procedure categories
  pgm.sql(`
    INSERT INTO procedure_categories (name, description, typical_specialties, examples) VALUES
      ('imaging', 'Diagnostic imaging', ARRAY['Radiology'], ARRAY['MRI', 'CT Scan', 'X-Ray', 'Ultrasound', 'PET Scan']),
      ('endoscopy', 'Internal examination', ARRAY['Gastroenterology'], ARRAY['Upper Endoscopy', 'Colonoscopy', 'ERCP']),
      ('cardiac', 'Heart procedures', ARRAY['Cardiology'], ARRAY['Echocardiogram', 'Stress Test', 'EKG']),
      ('surgery', 'Surgical procedures', ARRAY['General Surgery', 'Orthopedics'], ARRAY['Hernia Repair', 'Arthroscopy']),
      ('consultation', 'Specialist visits', ARRAY['All'], ARRAY['New Patient Visit', 'Second Opinion']),
      ('therapy', 'Therapeutic services', ARRAY['Physical Medicine', 'Psychiatry'], ARRAY['Physical Therapy', 'Counseling']),
      ('dermatology', 'Skin procedures', ARRAY['Dermatology'], ARRAY['Skin Biopsy', 'Mole Removal']),
      ('lab', 'Laboratory services', ARRAY['Pathology'], ARRAY['Blood Work', 'Biopsy'])
  `);

  // Indexes
  pgm.createIndex('urgent_requests', 'status');
  pgm.createIndex('urgent_requests', 'procedure_needed');
  pgm.createIndex('urgent_requests', 'patient_token');
  pgm.createIndex('urgent_requests', 'postal_code');
  pgm.createIndex('provider_profiles', 'status');
  pgm.createIndex('provider_profiles', 'provider_token');
  pgm.createIndex('provider_profiles', ['latitude', 'longitude']);
  pgm.createIndex('provider_procedures', 'provider_id');
  pgm.createIndex('provider_procedures', 'procedure_name');
  pgm.createIndex('request_responses', 'request_id');
  pgm.createIndex('request_responses', 'provider_id');
};

exports.down = pgm => {
  pgm.dropTable('request_responses');
  pgm.dropTable('provider_procedures');
  pgm.dropTable('provider_profiles');
  pgm.dropTable('urgent_requests');
  pgm.dropTable('procedure_categories');
  pgm.dropType('provider_status');
  pgm.dropType('request_status');
};
