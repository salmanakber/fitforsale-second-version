import { neonQuery } from '@/lib/db'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const adminSession = cookieStore.get('admin_session')

    if (!adminSession?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const last30Days = new Date()
    last30Days.setDate(last30Days.getDate() - 30)

    const [totalResult, submittedResult, todayResult, seriesResult, allResult] = await Promise.all([
      neonQuery<{ count: string }>('SELECT COUNT(*)::text AS count FROM quiz_submissions'),
      neonQuery<{ count: string }>('SELECT COUNT(*)::text AS count FROM quiz_submissions WHERE answers IS NOT NULL'),
      neonQuery<{ count: string }>('SELECT COUNT(*)::text AS count FROM quiz_submissions WHERE created_at >= $1', [today]),
      neonQuery<{ date: string; count: string }>(
        `SELECT TO_CHAR(created_at AT TIME ZONE 'Europe/Berlin', 'YYYY-MM-DD') AS date, COUNT(*)::text AS count
         FROM quiz_submissions WHERE created_at >= $1 GROUP BY 1 ORDER BY 1`,
        [last30Days],
      ),
      neonQuery(
        `SELECT id, patient_name, patient_email, created_at, submitted_at, false AS full_evaluation_approved
         FROM quiz_submissions ORDER BY created_at DESC`,
      ),
    ])

    const totalEngaged = Number(totalResult.rows[0]?.count ?? 0)
    const totalSubmitted = Number(submittedResult.rows[0]?.count ?? 0)
    const todayEngaged = Number(todayResult.rows[0]?.count ?? 0)
    const approved = 0
    const completionRate = totalEngaged > 0 ? Math.round((totalSubmitted / totalEngaged) * 100) : 0
    const timeSeriesData = seriesResult.rows.map((row) => ({ date: row.date, count: Number(row.count) }))
    const allSubmissions = allResult.rows

    return NextResponse.json({
      summary: {
        totalEngaged: totalEngaged || 0,
        totalSubmitted: totalSubmitted || 0,
        approved: approved || 0,
        completionRate,
        todayEngaged: todayEngaged || 0,
      },
      timeSeries: timeSeriesData,
      submissions: allSubmissions || [],
    })
  } catch (error) {
    console.error('[v0] Error generating analytics:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
