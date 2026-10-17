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
         er.id,
         er.submission_id,
         er.customer_id,
         er.recommended_program,
         er.fitness_level_score,
         er.readiness_score,
         er.evaluation_completed_at,
         er.created_at,
         COALESCE(c.full_name, qs.patient_name, qs.participant_email, 'Unbekannt') AS patient_name,
         COALESCE(c.email, qs.participant_email, qs.patient_email) AS patient_email
       FROM evaluation_results er
       LEFT JOIN customers c ON c.id = er.customer_id
       LEFT JOIN quiz_submissions qs ON qs.id = er.submission_id
       ORDER BY er.created_at DESC`,
    )

    return NextResponse.json(
      { evaluations: result.rows || [] },
      { status: 200 }
    )
  } catch (error) {
    console.error('[v0] Error fetching evaluations:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
