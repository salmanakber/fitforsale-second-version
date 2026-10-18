import { neonQuery } from '@/lib/db'

let ensured = false

/**
 * Ensures the customers table exists (idempotent).
 * Fixes Google login failing when migration 16 was not run on Neon.
 */
export async function ensureCustomersTable(): Promise<void> {
  if (ensured) return

  await neonQuery(`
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
    )
  `)

  await neonQuery(
    `CREATE INDEX IF NOT EXISTS idx_customers_email ON customers (lower(email))`,
  )
  await neonQuery(
    `CREATE INDEX IF NOT EXISTS idx_customers_google_id ON customers (google_id)`,
  )

  // Best-effort link columns (ignore if parent tables missing in odd envs)
  try {
    await neonQuery(`
      ALTER TABLE quiz_submissions
        ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE SET NULL
    `)
  } catch {
    // quiz_submissions may not exist in some setups
  }

  try {
    await neonQuery(`
      ALTER TABLE evaluation_results
        ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE SET NULL
    `)
  } catch {
    // evaluation_results may not exist
  }

  ensured = true
}
