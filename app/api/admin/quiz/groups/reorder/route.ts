import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import {
  ensureQuizGroupsTable,
  rebuildQuestionOrderFromGroups,
} from '@/lib/ensure-quiz-groups'

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    if (!cookieStore.get('admin_session')?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await ensureQuizGroupsTable()

    const body = await request.json()
    const codes: string[] = Array.isArray(body.groups) ? body.groups : []

    if (codes.length === 0) {
      return NextResponse.json({ error: 'groups array required' }, { status: 400 })
    }

    for (let i = 0; i < codes.length; i++) {
      await neonQuery(
        `UPDATE quiz_groups SET order_index = $1, updated_at = NOW() WHERE code = $2`,
        [i, codes[i]],
      )
    }

    await rebuildQuestionOrderFromGroups()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[groups] reorder error:', error)
    return NextResponse.json({ error: 'Failed to reorder groups' }, { status: 500 })
  }
}
