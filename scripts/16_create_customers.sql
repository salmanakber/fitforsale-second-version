-- Customer accounts + link submissions/evaluations to customers
-- Safe to run multiple times

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  title TEXT,
  first_name TEXT,
  last_name TEXT,
  full_name TEXT,
  google_id TEXT UNIQUE,
  auth_provider TEXT NOT NULL DEFAULT 'email',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers (lower(email));
CREATE INDEX IF NOT EXISTS idx_customers_google_id ON customers (google_id);
CREATE INDEX IF NOT EXISTS idx_customers_created_at ON customers (created_at DESC);

-- Link quiz submissions to customer accounts
ALTER TABLE quiz_submissions
  ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_quiz_submissions_customer_id ON quiz_submissions(customer_id);

-- Link evaluation results to customer accounts (denormalized for admin convenience)
ALTER TABLE evaluation_results
  ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_evaluation_results_customer_id ON evaluation_results(customer_id);

-- Backfill customer_id on evaluations from their submission when possible
UPDATE evaluation_results er
SET customer_id = qs.customer_id
FROM quiz_submissions qs
WHERE er.submission_id = qs.id
  AND er.customer_id IS NULL
  AND qs.customer_id IS NOT NULL;
