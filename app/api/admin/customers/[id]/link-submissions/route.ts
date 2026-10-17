import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const cookieStore = await cookies()
    if (!cookieStore.get('admin_session')?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const customerResult = await neonQuery<{ id: string; email: string }>(
      'SELECT id, email FROM customers WHERE id = $1 LIMIT 1',
      [id],
    )
    const customer = customerResult.rows[0]
    if (!customer) {
      return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
    }

    const linkedSubs = await neonQuery(
      `UPDATE quiz_submissions
       SET customer_id = $1
       WHERE customer_id IS NULL
         AND lower(COALESCE(participant_email, patient_email, '')) = lower($2)
       RETURNING id`,
      [customer.id, customer.email],
    )

    const linkedEvals = await neonQuery(
      `UPDATE evaluation_results er
       SET customer_id = $1
       FROM quiz_submissions qs
       WHERE er.submission_id = qs.id
         AND qs.customer_id = $1
         AND er.customer_id IS NULL
       RETURNING er.id`,
      [customer.id],
    )

    return NextResponse.json({
      success: true,
      linkedSubmissions: linkedSubs.rowCount || 0,
      linkedEvaluations: linkedEvals.rowCount || 0,
    })
  } catch (error) {
    console.error('[admin/customers/link] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
