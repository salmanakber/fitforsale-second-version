import { neonQuery } from '@/lib/db'


// TODO: Add a way to reorder groups . 
let ensured = false

export async function ensureQuizGroupsTable(): Promise<void> {
  if (ensured) return

  await neonQuery(`
    CREATE TABLE IF NOT EXISTS quiz_groups (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `)

  await neonQuery(
    `CREATE INDEX IF NOT EXISTS idx_quiz_groups_order ON quiz_groups (order_index ASC)`,
  )

  // Sync any groups that exist on questions but not in quiz_groups
  await neonQuery(`
    INSERT INTO quiz_groups (code, name, order_index)
    SELECT
      q.group_code,
      COALESCE(MAX(q.group_name), q.group_code),
      COALESCE(MIN(q.order_index), 9999)
    FROM quiz_questions q
    WHERE q.group_code IS NOT NULL AND trim(q.group_code) <> ''
      AND NOT EXISTS (
        SELECT 1 FROM quiz_groups g WHERE g.code = q.group_code
      )
    GROUP BY q.group_code
    ON CONFLICT (code) DO NOTHING
  `)

  ensured = true
}

export async function rebuildQuestionOrderFromGroups(): Promise<void> {
  const groups = await neonQuery<{ code: string }>(
    `SELECT code FROM quiz_groups ORDER BY order_index ASC, code ASC`,
  )

  const questions = await neonQuery<{
    id: string
    group_code: string | null
    order_index: number
  }>(
    `SELECT id, group_code, order_index FROM quiz_questions ORDER BY order_index ASC`,
  )

  const byGroup = new Map<string, string[]>()
  const ungrouped: string[] = []

  for (const q of questions.rows) {
    const code = q.group_code?.trim() || ''
    if (!code) {
      ungrouped.push(q.id)
      continue
    }
    if (!byGroup.has(code)) byGroup.set(code, [])
    byGroup.get(code)!.push(q.id)
  }

  const orderedIds: string[] = []
  for (const group of groups.rows) {
    orderedIds.push(...(byGroup.get(group.code) || []))
    byGroup.delete(group.code)
  }
  // Any leftover groups not in quiz_groups
  for (const ids of byGroup.values()) {
    orderedIds.push(...ids)
  }
  orderedIds.push(...ungrouped)

  for (let i = 0; i < orderedIds.length; i++) {
    await neonQuery(`UPDATE quiz_questions SET order_index = $1 WHERE id = $2`, [
      i,
      orderedIds[i],
    ])
  }
}
