import { Pool, type QueryResultRow } from 'pg'

const globalForDb = globalThis as unknown as { neonPool?: Pool }

export const neonPool =
  globalForDb.neonPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    ssl: { rejectUnauthorized: false },
  })

if (process.env.NODE_ENV !== 'production') globalForDb.neonPool = neonPool

export async function neonQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values: unknown[] = [],
) {
  return neonPool.query<T>(text, values)
}

export async function closeNeonPool() {
  await neonPool.end()
}

export type { QueryResultRow }
  
