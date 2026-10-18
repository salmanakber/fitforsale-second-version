import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import { hashPassword } from '@/lib/password-utils'
import {
  createCustomerSessionToken,
  customerSessionCookieOptions,
} from '@/lib/customer-auth'
import { ensureCustomersTable } from '@/lib/ensure-customers-table'

export async function POST(request: NextRequest) {
  try {
    await ensureCustomersTable()
    const body = await request.json()
    const email = String(body.email || '').toLowerCase().trim()
    const password = String(body.password || '')
    const title = body.title ? String(body.title).trim() : null
    const firstName = body.first_name ? String(body.first_name).trim() : null
    const lastName = body.last_name ? String(body.last_name).trim() : null

    if (!email || !password) {
      return NextResponse.json(
        { error: 'E-Mail und Passwort sind erforderlich' },
        { status: 400 },
      )
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Ungültige E-Mail-Adresse' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Passwort muss mindestens 6 Zeichen lang sein' },
        { status: 400 },
      )
    }

    const existing = await neonQuery<{ id: string }>(
      'SELECT id FROM customers WHERE lower(email) = $1 LIMIT 1',
      [email],
    )

    if (existing.rows[0]) {
      return NextResponse.json(
        { error: 'Ein Konto mit dieser E-Mail existiert bereits' },
        { status: 409 },
      )
    }

    const passwordHash = await hashPassword(password)
    const fullName = [firstName, lastName].filter(Boolean).join(' ') || null

    const inserted = await neonQuery<{
      id: string
      email: string
      title: string | null
      first_name: string | null
      last_name: string | null
      full_name: string | null
    }>(
      `INSERT INTO customers (email, password_hash, title, first_name, last_name, full_name, auth_provider)
       VALUES ($1, $2, $3, $4, $5, $6, 'email')
       RETURNING id, email, title, first_name, last_name, full_name`,
      [email, passwordHash, title, firstName, lastName, fullName],
    )

    const customer = inserted.rows[0]
    if (!customer) {
      return NextResponse.json({ error: 'Registrierung fehlgeschlagen' }, { status: 500 })
    }

    const response = NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        email: customer.email,
        title: customer.title,
        first_name: customer.first_name,
        last_name: customer.last_name,
        full_name: customer.full_name,
      },
    })

    response.cookies.set(
      customerSessionCookieOptions(createCustomerSessionToken(customer)),
    )

    return response
  } catch (error) {
    console.error('[customer] Signup error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
}
