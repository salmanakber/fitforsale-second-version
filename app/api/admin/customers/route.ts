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

export async function GET(request: NextRequest) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const search = request.nextUrl.searchParams.get('q')?.trim() || ''

    let result
    if (search) {
      const like = `%${search.toLowerCase()}%`
      result = await neonQuery(
        `SELECT
           c.id, c.email, c.title, c.first_name, c.last_name, c.full_name,
           c.auth_provider, c.is_active, c.created_at, c.updated_at,
           (SELECT COUNT(*)::int FROM quiz_submissions qs WHERE qs.customer_id = c.id) AS submissions_count,
           (SELECT COUNT(*)::int FROM evaluation_results er WHERE er.customer_id = c.id) AS evaluations_count
         FROM customers c
         WHERE lower(c.email) LIKE $1
            OR lower(COALESCE(c.full_name, '')) LIKE $1
            OR lower(COALESCE(c.first_name, '')) LIKE $1
            OR lower(COALESCE(c.last_name, '')) LIKE $1
         ORDER BY c.created_at DESC`,
        [like],
      )
    } else {
      result = await neonQuery(
        `SELECT
           c.id, c.email, c.title, c.first_name, c.last_name, c.full_name,
           c.auth_provider, c.is_active, c.created_at, c.updated_at,
           (SELECT COUNT(*)::int FROM quiz_submissions qs WHERE qs.customer_id = c.id) AS submissions_count,
           (SELECT COUNT(*)::int FROM evaluation_results er WHERE er.customer_id = c.id) AS evaluations_count
         FROM customers c
         ORDER BY c.created_at DESC`,
      )
    }

    return NextResponse.json({ customers: result.rows })
  } catch (error) {
    console.error('[admin/customers] GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const email = String(body.email || '')
      .toLowerCase()
      .trim()
    const password = body.password ? String(body.password) : null
    const title = body.title ? String(body.title).trim() : null
    const firstName = body.first_name ? String(body.first_name).trim() : null
    const lastName = body.last_name ? String(body.last_name).trim() : null
    const isActive = body.is_active !== false

    if (!email) {
      return NextResponse.json({ error: 'E-Mail ist erforderlich' }, { status: 400 })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Ungültige E-Mail' }, { status: 400 })
    }

    const existing = await neonQuery(
      'SELECT id FROM customers WHERE lower(email) = $1 LIMIT 1',
      [email],
    )
    if (existing.rows[0]) {
      return NextResponse.json(
        { error: 'Ein Kunde mit dieser E-Mail existiert bereits' },
        { status: 409 },
      )
    }

    const passwordHash = password ? await hashPassword(password) : null
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || null

    const inserted = await neonQuery(
      `INSERT INTO customers (email, password_hash, title, first_name, last_name, full_name, auth_provider, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, 'email', $7)
       RETURNING id, email, title, first_name, last_name, full_name, auth_provider, is_active, created_at, updated_at`,
      [email, passwordHash, title, firstName, lastName, fullName, isActive],
    )

    return NextResponse.json(
      { success: true, customer: inserted.rows[0] },
      { status: 201 },
    )
  } catch (error) {
    console.error('[admin/customers] POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
