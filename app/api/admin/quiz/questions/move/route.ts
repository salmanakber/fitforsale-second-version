import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import { ensureQuizGroupsTable } from '@/lib/ensure-quiz-groups'

/**
 * Move a question into a group (or ungrouped) at a specific index within that group.
 * Body: { questionId, groupCode: string | null, targetIndex?: number }
 */
export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    if (!cookieStore.get('admin_session')?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await ensureQuizGroupsTable()

    const body = await request.json()
    const questionId = String(body.questionId || '')
    const groupCode =
      body.groupCode === null || body.groupCode === '' || body.groupCode === undefined
        ? null
        : String(body.groupCode)
    const targetIndex =
      typeof body.targetIndex === 'number' ? body.targetIndex : null

    if (!questionId) {
      return NextResponse.json({ error: 'questionId required' }, { status: 400 })
    }

    const question = await neonQuery<{ id: string }>(
      `SELECT id FROM quiz_questions WHERE id = $1 LIMIT 1`,
      [questionId],
    )
    if (!question.rows[0]) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 })
    }

    let groupName: string | null = null
    if (groupCode) {
      const group = await neonQuery<{ name: string }>(
        `SELECT name FROM quiz_groups WHERE code = $1 LIMIT 1`,
        [groupCode],
      )
      if (!group.rows[0]) {
        return NextResponse.json({ error: 'Gruppe nicht gefunden' }, { status: 404 })
      }
      groupName = group.rows[0].name
    }

    await neonQuery(
      `UPDATE quiz_questions
       SET group_code = $2, group_name = $3
       WHERE id = $1`,
      [questionId, groupCode, groupName],
    )

    // Rebuild flat order: groups in group order, then ungrouped
    const groups = await neonQuery<{ code: string }>(
      `SELECT code FROM quiz_groups ORDER BY order_index ASC, code ASC`,
    )

    const allQuestions = await neonQuery<{
      id: string
      group_code: string | null
      order_index: number
    }>(
      `SELECT id, group_code, order_index FROM quiz_questions ORDER BY order_index ASC`,
    )

    const byGroup = new Map<string, string[]>()
    const ungrouped: string[] = []

    for (const q of allQuestions.rows) {
      if (q.id === questionId) continue // insert later at target
      const code = q.group_code?.trim() || ''
      if (!code) {
        ungrouped.push(q.id)
      } else {
        if (!byGroup.has(code)) byGroup.set(code, [])
        byGroup.get(code)!.push(q.id)
      }
    }

    const insertInto = (list: string[], index: number | null) => {
      const i =
        index === null || index < 0
          ? list.length
          : Math.min(index, list.length)
      list.splice(i, 0, questionId)
    }

    if (groupCode) {
      if (!byGroup.has(groupCode)) byGroup.set(groupCode, [])
      insertInto(byGroup.get(groupCode)!, targetIndex)
    } else {
      insertInto(ungrouped, targetIndex)
    }

    const orderedIds: string[] = []
    for (const g of groups.rows) {
      orderedIds.push(...(byGroup.get(g.code) || []))
      byGroup.delete(g.code)
    }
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

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[questions/move] error:', error)
    return NextResponse.json({ error: 'Failed to move question' }, { status: 500 })
  }
}
