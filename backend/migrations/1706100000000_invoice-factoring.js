/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = pgm => {
  // Factoring status enum
  pgm.createType('factoring_status', [
    'pending',      // Request created, awaiting disbursement
    'disbursed',    // Advance sent to user
    'settled',      // Invoice paid, advance repaid
    'defaulted'     // Invoice defaulted, liquidation triggered
  ]);

  // Credit tier enum (based on Orni Score)
  pgm.createType('credit_tier', [
    'New',        // 0-99: No access
    'Starting',   // 100-249: $50 max, 80% advance, 20% fee
    'Building',   // 250-399: $200 max, 85% advance, 15% fee
    'Fair',       // 400-549: $500 max, 88% advance, 12% fee
    'Good',       // 550-699: $1000 max, 90% advance, 10% fee
    'Great',      // 700-849: $2500 max, 93% advance, 7% fee
    'Excellent'   // 850+: $5000 max, 95% advance, 5% fee
  ]);

  // Invoice factoring table
  pgm.createTable('invoice_factoring', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()')
    },
    invoice_id: {
      type: 'uuid',
      notNull: true,
      references: 'invoices(id)',
      onDelete: 'RESTRICT',  // Prevent deletion of factored invoices
      unique: true  // One factoring per invoice (prevents double-factoring)
    },
    user_id: { type: 'text', notNull: true },

    // Orni Score snapshot at time of factoring
    orni_score_snapshot: { type: 'integer', notNull: true },
    credit_tier: { type: 'credit_tier', notNull: true },

    // Advance terms (calculated based on Orni Score tier)
    invoice_amount: { type: 'bigint', notNull: true },      // Original invoice amount
    advance_rate: { type: 'numeric(5,4)', notNull: true },   // 0.80 to 0.95
    advance_amount: { type: 'bigint', notNull: true },       // What user receives
    fee_percentage: { type: 'numeric(5,2)', notNull: true }, // 5 to 20
    fee_amount: { type: 'bigint', notNull: true },           // Fee in smallest unit

    // On-chain references
    loan_state_pda: { type: 'varchar(44)' },          // orni-lending LoanState PDA
    disbursement_signature: { type: 'varchar(100)' }, // Borrow transaction signature
    settlement_signature: { type: 'varchar(100)' },   // Repay transaction signature

    // Status tracking
    status: { type: 'factoring_status', default: pgm.func("'pending'::factoring_status") },
    disbursed_at: { type: 'timestamp with time zone' },
    settled_at: { type: 'timestamp with time zone' },
    defaulted_at: { type: 'timestamp with time zone' },

    // Due date tracking (copied from invoice for easy querying)
    due_date: { type: 'date', notNull: true },
    grace_period_ends: { type: 'date' },      // due_date + 30 days
    collection_period_ends: { type: 'date' }, // due_date + 60 days
    default_date: { type: 'date' },           // due_date + 90 days

    // Collection tracking
    days_overdue: { type: 'integer', default: 0 },
    collection_fee_applied: { type: 'boolean', default: false },
    collection_fee_amount: { type: 'bigint', default: 0 },
    reminder_count: { type: 'integer', default: 0 },
    last_reminder_at: { type: 'timestamp with time zone' },

    // Partial settlement tracking
    amount_repaid: { type: 'bigint', default: 0 },
    remaining_balance: { type: 'bigint' },  // Calculated: advance_amount + fee_amount - amount_repaid

    created_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') }
  });

  // Factoring configuration table (admin-configurable limits)
  pgm.createTable('factoring_config', {
    id: { type: 'serial', primaryKey: true },
    min_invoice_amount: { type: 'bigint', default: 50000000 },      // $50 minimum
    max_invoice_amount: { type: 'bigint', default: 10000000000 },   // $10,000 maximum
    max_days_to_due: { type: 'integer', default: 90 },              // Invoice must be due within 90 days
    min_orni_score: { type: 'integer', default: 100 },              // Minimum score for factoring
    grace_period_days: { type: 'integer', default: 30 },
    collection_period_days: { type: 'integer', default: 60 },
    default_period_days: { type: 'integer', default: 90 },
    collection_fee_percentage: { type: 'numeric(5,2)', default: 5 }, // 5% collection fee
    is_active: { type: 'boolean', default: true },
    created_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') }
  });

  // Insert default configuration
  pgm.sql(`
    INSERT INTO factoring_config (
      min_invoice_amount, max_invoice_amount, max_days_to_due, min_orni_score,
      grace_period_days, collection_period_days, default_period_days,
      collection_fee_percentage, is_active
    ) VALUES (
      50000000, 10000000000, 90, 100,
      30, 60, 90,
      5.00, true
    );
  `);

  // Credit tier configuration table
  pgm.createTable('factoring_tiers', {
    id: { type: 'serial', primaryKey: true },
    tier: { type: 'credit_tier', notNull: true, unique: true },
    min_score: { type: 'integer', notNull: true },
    max_amount: { type: 'bigint', notNull: true },     // In smallest unit (6 decimals)
    advance_rate: { type: 'numeric(5,4)', notNull: true },
    fee_percentage: { type: 'numeric(5,2)', notNull: true }
  });

  // Insert tier configurations (from plan)
  pgm.sql(`
    INSERT INTO factoring_tiers (tier, min_score, max_amount, advance_rate, fee_percentage) VALUES
      ('Excellent', 850, 5000000000, 0.95, 5.00),
      ('Great', 700, 2500000000, 0.93, 7.00),
      ('Good', 550, 1000000000, 0.90, 10.00),
      ('Fair', 400, 500000000, 0.88, 12.00),
      ('Building', 250, 200000000, 0.85, 15.00),
      ('Starting', 100, 50000000, 0.80, 20.00),
      ('New', 0, 0, 0, 0);
  `);

  // Indexes for efficient querying
  pgm.createIndex('invoice_factoring', 'user_id');
  pgm.createIndex('invoice_factoring', 'status');
  pgm.createIndex('invoice_factoring', 'due_date');
  pgm.createIndex('invoice_factoring', ['status', 'due_date']);  // For overdue queries
  pgm.createIndex('invoice_factoring', 'loan_state_pda');

  // Trigger to update updated_at
  pgm.sql(`
    CREATE OR REPLACE FUNCTION update_invoice_factoring_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = CURRENT_TIMESTAMP;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER invoice_factoring_updated_at_trigger
    BEFORE UPDATE ON invoice_factoring
    FOR EACH ROW
    EXECUTE FUNCTION update_invoice_factoring_updated_at();
  `);

  // Trigger to calculate period end dates on insert
  pgm.sql(`
    CREATE OR REPLACE FUNCTION calculate_factoring_periods()
    RETURNS TRIGGER AS $$
    DECLARE
      config RECORD;
    BEGIN
      SELECT * INTO config FROM factoring_config WHERE is_active = true LIMIT 1;

      NEW.grace_period_ends := NEW.due_date + config.grace_period_days;
      NEW.collection_period_ends := NEW.due_date + config.collection_period_days;
      NEW.default_date := NEW.due_date + config.default_period_days;
      NEW.remaining_balance := NEW.advance_amount + NEW.fee_amount;

      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER calculate_factoring_periods_trigger
    BEFORE INSERT ON invoice_factoring
    FOR EACH ROW
    EXECUTE FUNCTION calculate_factoring_periods();
  `);

  // Trigger to prevent modification/cancellation of factored invoices
  pgm.sql(`
    CREATE OR REPLACE FUNCTION prevent_factored_invoice_modification()
    RETURNS TRIGGER AS $$
    BEGIN
      IF OLD.is_factored = true AND NEW.status IN ('cancelled', 'draft') THEN
        RAISE EXCEPTION 'Cannot cancel or modify a factored invoice';
      END IF;

      IF OLD.is_factored = true AND OLD.amount != NEW.amount THEN
        RAISE EXCEPTION 'Cannot modify amount of a factored invoice';
      END IF;

      IF OLD.is_factored = true AND OLD.due_date != NEW.due_date THEN
        RAISE EXCEPTION 'Cannot modify due date of a factored invoice';
      END IF;

      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER prevent_factored_invoice_modification_trigger
    BEFORE UPDATE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION prevent_factored_invoice_modification();
  `);

  // Trigger to prevent deletion of factored invoices
  pgm.sql(`
    CREATE OR REPLACE FUNCTION prevent_factored_invoice_deletion()
    RETURNS TRIGGER AS $$
    BEGIN
      IF OLD.is_factored = true THEN
        RAISE EXCEPTION 'Cannot delete a factored invoice';
      END IF;
      RETURN OLD;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER prevent_factored_invoice_deletion_trigger
    BEFORE DELETE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION prevent_factored_invoice_deletion();
  `);

  // Function to get factoring terms based on Orni Score
  pgm.sql(`
    CREATE OR REPLACE FUNCTION get_factoring_terms(
      p_user_id TEXT,
      p_orni_score INTEGER,
      p_invoice_amount BIGINT
    )
    RETURNS TABLE (
      eligible BOOLEAN,
      ineligibility_reason TEXT,
      tier credit_tier,
      advance_rate NUMERIC(5,4),
      advance_amount BIGINT,
      fee_percentage NUMERIC(5,2),
      fee_amount BIGINT,
      max_allowed BIGINT
    ) AS $$
    DECLARE
      v_tier RECORD;
      v_config RECORD;
    BEGIN
      -- Get active config
      SELECT * INTO v_config FROM factoring_config WHERE is_active = true LIMIT 1;

      -- Check minimum score
      IF p_orni_score < v_config.min_orni_score THEN
        RETURN QUERY SELECT
          false,
          'Orni Score too low. Minimum required: ' || v_config.min_orni_score,
          NULL::credit_tier, NULL::NUMERIC(5,4), NULL::BIGINT,
          NULL::NUMERIC(5,2), NULL::BIGINT, NULL::BIGINT;
        RETURN;
      END IF;

      -- Check invoice amount bounds
      IF p_invoice_amount < v_config.min_invoice_amount THEN
        RETURN QUERY SELECT
          false,
          'Invoice amount below minimum of $' || (v_config.min_invoice_amount / 1000000)::TEXT,
          NULL::credit_tier, NULL::NUMERIC(5,4), NULL::BIGINT,
          NULL::NUMERIC(5,2), NULL::BIGINT, NULL::BIGINT;
        RETURN;
      END IF;

      IF p_invoice_amount > v_config.max_invoice_amount THEN
        RETURN QUERY SELECT
          false,
          'Invoice amount exceeds maximum of $' || (v_config.max_invoice_amount / 1000000)::TEXT,
          NULL::credit_tier, NULL::NUMERIC(5,4), NULL::BIGINT,
          NULL::NUMERIC(5,2), NULL::BIGINT, NULL::BIGINT;
        RETURN;
      END IF;

      -- Find appropriate tier
      SELECT * INTO v_tier
      FROM factoring_tiers
      WHERE min_score <= p_orni_score
      ORDER BY min_score DESC
      LIMIT 1;

      -- Check tier allows factoring
      IF v_tier.max_amount = 0 THEN
        RETURN QUERY SELECT
          false,
          'Credit tier does not allow factoring. Build your Orni Score to unlock.',
          v_tier.tier, NULL::NUMERIC(5,4), NULL::BIGINT,
          NULL::NUMERIC(5,2), NULL::BIGINT, v_tier.max_amount;
        RETURN;
      END IF;

      -- Check against tier limit
      IF p_invoice_amount > v_tier.max_amount THEN
        RETURN QUERY SELECT
          false,
          'Invoice exceeds tier limit of $' || (v_tier.max_amount / 1000000)::TEXT || '. Improve your Orni Score for higher limits.',
          v_tier.tier, v_tier.advance_rate, NULL::BIGINT,
          v_tier.fee_percentage, NULL::BIGINT, v_tier.max_amount;
        RETURN;
      END IF;

      -- Eligible - calculate terms
      RETURN QUERY SELECT
        true,
        NULL::TEXT,
        v_tier.tier,
        v_tier.advance_rate,
        (p_invoice_amount * v_tier.advance_rate)::BIGINT,
        v_tier.fee_percentage,
        (p_invoice_amount * (1 - v_tier.advance_rate))::BIGINT,
        v_tier.max_amount;
    END;
    $$ LANGUAGE plpgsql;
  `);
};

exports.down = pgm => {
  pgm.sql('DROP FUNCTION IF EXISTS get_factoring_terms(TEXT, INTEGER, BIGINT)');
  pgm.sql('DROP TRIGGER IF EXISTS prevent_factored_invoice_deletion_trigger ON invoices');
  pgm.sql('DROP FUNCTION IF EXISTS prevent_factored_invoice_deletion()');
  pgm.sql('DROP TRIGGER IF EXISTS prevent_factored_invoice_modification_trigger ON invoices');
  pgm.sql('DROP FUNCTION IF EXISTS prevent_factored_invoice_modification()');
  pgm.sql('DROP TRIGGER IF EXISTS calculate_factoring_periods_trigger ON invoice_factoring');
  pgm.sql('DROP FUNCTION IF EXISTS calculate_factoring_periods()');
  pgm.sql('DROP TRIGGER IF EXISTS invoice_factoring_updated_at_trigger ON invoice_factoring');
  pgm.sql('DROP FUNCTION IF EXISTS update_invoice_factoring_updated_at()');
  pgm.dropTable('factoring_tiers');
  pgm.dropTable('factoring_config');
  pgm.dropTable('invoice_factoring');
  pgm.dropType('credit_tier');
  pgm.dropType('factoring_status');
};
