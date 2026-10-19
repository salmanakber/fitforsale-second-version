import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import {
  ensureQuizGroupsTable,
  rebuildQuestionOrderFromGroups,
} from '@/lib/ensure-quiz-groups'

async function requireAdmin() {
  const cookieStore = await cookies()
  return Boolean(cookieStore.get('admin_session')?.value)
}

function slugifyCode(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'GRUPPE'
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await ensureQuizGroupsTable()
    const { code: rawCode } = await params
    const oldCode = decodeURIComponent(rawCode)

    const body = await request.json()
    const name = body.name !== undefined ? String(body.name).trim() : undefined
    let newCode =
      body.code !== undefined ? slugifyCode(String(body.code)) : undefined

    const existing = await neonQuery(
      `SELECT id, code, name FROM quiz_groups WHERE code = $1 LIMIT 1`,
      [oldCode],
    )
    if (!existing.rows[0]) {
      return NextResponse.json({ error: 'Gruppe nicht gefunden' }, { status: 404 })
    }

    if (newCode && newCode !== oldCode) {
      const conflict = await neonQuery(
        `SELECT id FROM quiz_groups WHERE code = $1 LIMIT 1`,
        [newCode],
      )
      if (conflict.rows[0]) {
        return NextResponse.json(
          { error: `Code „${newCode}“ ist bereits vergeben` },
          { status: 409 },
        )
      }
    }

    const finalCode = newCode || oldCode
    const finalName =
      name !== undefined ? name || finalCode : existing.rows[0].name

    await neonQuery(
      `UPDATE quiz_groups
       SET code = $2, name = $3, updated_at = NOW()
       WHERE code = $1`,
      [oldCode, finalCode, finalName],
    )

    // Keep denormalized fields on questions in sync
    await neonQuery(
      `UPDATE quiz_questions
       SET group_code = $2, group_name = $3
       WHERE group_code = $1`,
      [oldCode, finalCode, finalName],
    )

    return NextResponse.json({
      success: true,
      group: { code: finalCode, name: finalName },
    })
  } catch (error) {
    console.error('[groups] PUT error:', error)
    return NextResponse.json({ error: 'Failed to update group' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await ensureQuizGroupsTable()
    const { code: rawCode } = await params
    const code = decodeURIComponent(rawCode)
    const mode = request.nextUrl.searchParams.get('mode') || 'ungroup'
    // mode=ungroup → clear group on questions
    // mode=delete-questions → delete all questions in group

    const existing = await neonQuery(
      `SELECT id FROM quiz_groups WHERE code = $1 LIMIT 1`,
      [code],
    )
    if (!existing.rows[0]) {
      return NextResponse.json({ error: 'Gruppe nicht gefunden' }, { status: 404 })
    }

    if (mode === 'delete-questions') {
      const qs = await neonQuery<{ id: string }>(
        `SELECT id FROM quiz_questions WHERE group_code = $1`,
        [code],
      )
      for (const q of qs.rows) {
        await neonQuery(`DELETE FROM quiz_answer_options WHERE question_id = $1`, [
          q.id,
        ])
        await neonQuery(`DELETE FROM quiz_questions WHERE id = $1`, [q.id])
      }
    } else {
      await neonQuery(
        `UPDATE quiz_questions
         SET group_code = NULL, group_name = NULL, subgroup_code = NULL, subgroup_name = NULL
         WHERE group_code = $1`,
        [code],
      )
    }

    await neonQuery(`DELETE FROM quiz_groups WHERE code = $1`, [code])

    // Compact group order
    const remaining = await neonQuery<{ id: string }>(
      `SELECT id FROM quiz_groups ORDER BY order_index ASC, code ASC`,
    )
    for (let i = 0; i < remaining.rows.length; i++) {
      await neonQuery(`UPDATE quiz_groups SET order_index = $1 WHERE id = $2`, [
        i,
        remaining.rows[i].id,
      ])
    }

    await rebuildQuestionOrderFromGroups()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[groups] DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete group' }, { status: 500 })
  }
}
