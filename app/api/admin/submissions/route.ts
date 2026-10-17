import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'

export async function GET() {
  try {
    const cookieStore = await cookies()
    const adminSession = cookieStore.get('admin_session')

    // Check admin authentication
    if (!adminSession?.value) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const result = await neonQuery(
      `SELECT
         qs.id,
         qs.patient_name,
         qs.patient_email,
         qs.participant_email,
         qs.customer_id,
         qs.partial_evaluation_sent,
         qs.full_evaluation_pending,
         qs.full_evaluation_approved,
         qs.created_at,
         qs.submitted_at,
         c.full_name AS customer_name,
         c.email AS customer_email
       FROM quiz_submissions qs
       LEFT JOIN customers c ON c.id = qs.customer_id
       ORDER BY COALESCE(qs.submitted_at, qs.created_at) DESC`,
    )

    return NextResponse.json(
      { submissions: result.rows || [] },
      { status: 200 }
    )
  } catch (error) {
    console.error('[v0] Error fetching submissions:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
