import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import { hashPassword } from '@/lib/password-utils'

async function requireAdmin() {
  const cookieStore = await cookies()
  const adminSession = cookieStore.get('admin_session')
  if (!adminSession?.value) return null
  return adminSession.value
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const customerResult = await neonQuery(
      `SELECT id, email, title, first_name, last_name, full_name, auth_provider, is_active, google_id, created_at, updated_at
       FROM customers WHERE id = $1 LIMIT 1`,
      [id],
    )

    const customer = customerResult.rows[0]
    if (!customer) {
      return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
    }

    const submissions = await neonQuery(
      `SELECT id, patient_name, patient_email, participant_email, submitted_at, created_at,
              partial_evaluation_sent, full_evaluation_pending, full_evaluation_approved
       FROM quiz_submissions
       WHERE customer_id = $1
       ORDER BY COALESCE(submitted_at, created_at) DESC`,
      [id],
    )

    const evaluations = await neonQuery(
      `SELECT id, submission_id, recommended_program, fitness_level_score, readiness_score,
              evaluation_completed_at, created_at
       FROM evaluation_results
       WHERE customer_id = $1
       ORDER BY created_at DESC`,
      [id],
    )

    // Also find submissions by email that may not be linked yet
    const orphanSubmissions = await neonQuery(
      `SELECT id, patient_name, patient_email, participant_email, submitted_at, created_at,
              partial_evaluation_sent, full_evaluation_pending, full_evaluation_approved
       FROM quiz_submissions
       WHERE customer_id IS NULL
         AND lower(COALESCE(participant_email, patient_email, '')) = lower($1)
       ORDER BY COALESCE(submitted_at, created_at) DESC`,
      [customer.email],
    )

    return NextResponse.json({
      customer,
      submissions: submissions.rows,
      evaluations: evaluations.rows,
      unlinkedSubmissions: orphanSubmissions.rows,
    })
  } catch (error) {
    console.error('[admin/customers/id] GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const existing = await neonQuery('SELECT id, email FROM customers WHERE id = $1', [id])
    if (!existing.rows[0]) {
      return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
    }

    const email =
      body.email !== undefined
        ? String(body.email).toLowerCase().trim()
        : existing.rows[0].email

    if (body.email !== undefined) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: 'Ungültige E-Mail' }, { status: 400 })
      }
      const conflict = await neonQuery(
        'SELECT id FROM customers WHERE lower(email) = $1 AND id <> $2 LIMIT 1',
        [email, id],
      )
      if (conflict.rows[0]) {
        return NextResponse.json(
          { error: 'E-Mail wird bereits von einem anderen Kunden verwendet' },
          { status: 409 },
        )
      }
    }

    const current = await neonQuery<{
      title: string | null
      first_name: string | null
      last_name: string | null
      is_active: boolean
      password_hash: string | null
    }>('SELECT title, first_name, last_name, is_active, password_hash FROM customers WHERE id = $1', [
      id,
    ])

    const title =
      body.title !== undefined
        ? body.title
          ? String(body.title)
          : null
        : current.rows[0]?.title ?? null
    const firstName =
      body.first_name !== undefined
        ? body.first_name
          ? String(body.first_name).trim()
          : null
        : current.rows[0]?.first_name ?? null
    const lastName =
      body.last_name !== undefined
        ? body.last_name
          ? String(body.last_name).trim()
          : null
        : current.rows[0]?.last_name ?? null
    const isActive =
      body.is_active !== undefined ? Boolean(body.is_active) : Boolean(current.rows[0]?.is_active)
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || null

    let passwordHash = current.rows[0]?.password_hash ?? null
    if (body.password) {
      if (String(body.password).length < 6) {
        return NextResponse.json(
          { error: 'Passwort muss mindestens 6 Zeichen lang sein' },
          { status: 400 },
        )
      }
      passwordHash = await hashPassword(String(body.password))
    }

    const updated = await neonQuery(
      `UPDATE customers SET
         email = $2,
         title = $3,
         first_name = $4,
         last_name = $5,
         full_name = $6,
         is_active = $7,
         password_hash = $8,
         updated_at = NOW()
       WHERE id = $1
       RETURNING id, email, title, first_name, last_name, full_name, auth_provider, is_active, created_at, updated_at`,
      [id, email, title, firstName, lastName, fullName, isActive, passwordHash],
    )

    // Keep linked submission contact fields in sync when email/name changes
    await neonQuery(
      `UPDATE quiz_submissions
       SET patient_email = $2,
           participant_email = $2,
           patient_name = $3,
           first_name = $4,
           last_name = $5,
           title = $6
       WHERE customer_id = $1`,
      [id, email, fullName, firstName, lastName, title],
    )

    return NextResponse.json({ success: true, customer: updated.rows[0] })
  } catch (error) {
    console.error('[admin/customers/id] PUT error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const existing = await neonQuery('SELECT id FROM customers WHERE id = $1', [id])
    if (!existing.rows[0]) {
      return NextResponse.json({ error: 'Kunde nicht gefunden' }, { status: 404 })
    }

    // Unlink related records then delete customer
    await neonQuery(
      'UPDATE quiz_submissions SET customer_id = NULL WHERE customer_id = $1',
      [id],
    )
    await neonQuery(
      'UPDATE evaluation_results SET customer_id = NULL WHERE customer_id = $1',
      [id],
    )
    await neonQuery('DELETE FROM customers WHERE id = $1', [id])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[admin/customers/id] DELETE error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
