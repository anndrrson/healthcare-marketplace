/* eslint-disable camelcase */

exports.shorthands = undefined;

exports.up = pgm => {
  // Invoice status enum
  pgm.createType('invoice_status', [
    'draft',
    'sent',
    'viewed',
    'paid',
    'cancelled',
    'factored'  // New status for factored invoices
  ]);

  // Invoices table
  pgm.createTable('invoices', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()')
    },
    // Creator (freelancer) info
    creator_id: { type: 'text', notNull: true },  // User wallet address or ID
    creator_wallet: { type: 'varchar(44)', notNull: true },  // Solana wallet address
    creator_email: { type: 'varchar(255)' },

    // Client info
    client_name: { type: 'varchar(255)', notNull: true },
    client_email: { type: 'varchar(255)', notNull: true },
    client_wallet: { type: 'varchar(44)' },  // Optional client wallet

    // Invoice details
    invoice_number: { type: 'varchar(50)', notNull: true },
    title: { type: 'varchar(255)' },
    description: { type: 'text' },

    // Amount (stored in smallest unit - 6 decimals for USDC)
    amount: { type: 'bigint', notNull: true },
    currency: { type: 'varchar(10)', default: 'USDC' },

    // Dates
    issue_date: { type: 'date', notNull: true, default: pgm.func('current_date') },
    due_date: { type: 'date', notNull: true },

    // Status tracking
    status: { type: 'invoice_status', default: pgm.func("'draft'::invoice_status") },
    sent_at: { type: 'timestamp with time zone' },
    viewed_at: { type: 'timestamp with time zone' },
    paid_at: { type: 'timestamp with time zone' },
    cancelled_at: { type: 'timestamp with time zone' },

    // Payment info
    payment_signature: { type: 'varchar(100)' },  // Solana transaction signature

    // Factoring flag (set when invoice is factored)
    is_factored: { type: 'boolean', default: false },

    // Line items stored as JSONB
    line_items: {
      type: 'jsonb',
      default: pgm.func("'[]'::jsonb")
    },

    // Metadata
    notes: { type: 'text' },
    terms: { type: 'text' },

    created_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp with time zone', default: pgm.func('current_timestamp') }
  });

  // Unique constraint on invoice number per creator
  pgm.addConstraint('invoices', 'invoices_creator_number_unique', {
    unique: ['creator_id', 'invoice_number']
  });

  // Indexes
  pgm.createIndex('invoices', 'creator_id');
  pgm.createIndex('invoices', 'client_email');
  pgm.createIndex('invoices', 'status');
  pgm.createIndex('invoices', 'due_date');
  pgm.createIndex('invoices', 'is_factored');

  // Trigger to update updated_at
  pgm.sql(`
    CREATE OR REPLACE FUNCTION update_invoices_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = CURRENT_TIMESTAMP;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER invoices_updated_at_trigger
    BEFORE UPDATE ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION update_invoices_updated_at();
  `);
};

exports.down = pgm => {
  pgm.sql('DROP TRIGGER IF EXISTS invoices_updated_at_trigger ON invoices');
  pgm.sql('DROP FUNCTION IF EXISTS update_invoices_updated_at()');
  pgm.dropTable('invoices');
  pgm.dropType('invoice_status');
};
