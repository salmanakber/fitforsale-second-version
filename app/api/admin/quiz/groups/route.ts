import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import { ensureQuizGroupsTable } from '@/lib/ensure-quiz-groups'

async function requireAdmin() {
  const cookieStore = await cookies()
  if (!cookieStore.get('admin_session')?.value) return false
  return true
}

function slugifyCode(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'GRUPPE'
}

export async function GET() {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await ensureQuizGroupsTable()

    const groups = await neonQuery<{
      id: string
      code: string
      name: string
      order_index: number
      question_count: number
    }>(
      `SELECT
         g.id,
         g.code,
         g.name,
         g.order_index,
         (
           SELECT COUNT(*)::int
           FROM quiz_questions q
           WHERE q.group_code = g.code
         ) AS question_count
       FROM quiz_groups g
       ORDER BY g.order_index ASC, g.code ASC`,
    )

    const ungrouped = await neonQuery<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM quiz_questions
       WHERE group_code IS NULL OR trim(group_code) = ''`,
    )

    return NextResponse.json({
      groups: groups.rows,
      ungroupedCount: ungrouped.rows[0]?.count || 0,
    })
  } catch (error) {
    console.error('[groups] GET error:', error)
    return NextResponse.json({ error: 'Failed to load groups' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await ensureQuizGroupsTable()

    const body = await request.json()
    const name = String(body.name || '').trim()
    let code = String(body.code || '').trim()

    if (!name) {
      return NextResponse.json({ error: 'Gruppenname ist erforderlich' }, { status: 400 })
    }

    if (!code) code = slugifyCode(name)
    else code = slugifyCode(code)

    const existing = await neonQuery(
      `SELECT id FROM quiz_groups WHERE code = $1 LIMIT 1`,
      [code],
    )
    if (existing.rows[0]) {
      return NextResponse.json(
        { error: `Gruppen-Code „${code}“ existiert bereits` },
        { status: 409 },
      )
    }

    const maxOrder = await neonQuery<{ max: number | null }>(
      `SELECT MAX(order_index) AS max FROM quiz_groups`,
    )
    const orderIndex = (maxOrder.rows[0]?.max ?? -1) + 1

    const inserted = await neonQuery(
      `INSERT INTO quiz_groups (code, name, order_index)
       VALUES ($1, $2, $3)
       RETURNING id, code, name, order_index`,
      [code, name, orderIndex],
    )

    return NextResponse.json(
      { success: true, group: { ...inserted.rows[0], question_count: 0 } },
      { status: 201 },
    )
  } catch (error) {
    console.error('[groups] POST error:', error)
    return NextResponse.json({ error: 'Failed to create group' }, { status: 500 })
  }
}
