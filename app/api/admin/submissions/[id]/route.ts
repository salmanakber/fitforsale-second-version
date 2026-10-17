import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params

    const result = await neonQuery(
      `SELECT
         qs.*,
         c.id AS customer_record_id,
         c.full_name AS customer_name,
         c.email AS customer_email,
         c.auth_provider AS customer_auth_provider
       FROM quiz_submissions qs
       LEFT JOIN customers c ON c.id = qs.customer_id
       WHERE qs.id = $1
       LIMIT 1`,
      [id],
    )

    const submission = result.rows[0]
    if (!submission) {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      {
        submission,
        customer: submission.customer_id
          ? {
              id: submission.customer_record_id || submission.customer_id,
              full_name: submission.customer_name,
              email: submission.customer_email,
              auth_provider: submission.customer_auth_provider,
            }
          : null,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('[v0] Error fetching submission:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
