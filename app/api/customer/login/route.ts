import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import { verifyPassword } from '@/lib/password-utils'
import {
  createCustomerSessionToken,
  customerSessionCookieOptions,
} from '@/lib/customer-auth'
import { ensureCustomersTable } from '@/lib/ensure-customers-table'

export async function POST(request: NextRequest) {
  try {
    await ensureCustomersTable()
    const { email, password } = await request.json()
    const normalizedEmail = String(email || '').toLowerCase().trim()

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: 'E-Mail und Passwort sind erforderlich' },
        { status: 400 },
      )
    }

    const result = await neonQuery<{
      id: string
      email: string
      password_hash: string | null
      title: string | null
      first_name: string | null
      last_name: string | null
      full_name: string | null
      is_active: boolean
      auth_provider: string
    }>(
      `SELECT id, email, password_hash, title, first_name, last_name, full_name, is_active, auth_provider
       FROM customers
       WHERE lower(email) = $1
       LIMIT 1`,
      [normalizedEmail],
    )

    const customer = result.rows[0]

    if (!customer || !customer.is_active) {
      return NextResponse.json(
        { error: 'Ungültige E-Mail oder Passwort' },
        { status: 401 },
      )
    }

    if (!customer.password_hash) {
      return NextResponse.json(
        {
          error:
            'Dieses Konto wurde mit Google erstellt. Bitte melden Sie sich mit Google an.',
        },
        { status: 401 },
      )
    }

    const valid = await verifyPassword(password, customer.password_hash)
    if (!valid) {
      return NextResponse.json(
        { error: 'Ungültige E-Mail oder Passwort' },
        { status: 401 },
      )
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
    console.error('[customer] Login error:', error)
    return NextResponse.json({ error: 'Interner Serverfehler' }, { status: 500 })
  }
}
