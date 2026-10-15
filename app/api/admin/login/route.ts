import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import { verifyPassword } from '@/lib/password-utils'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    // Neon is the primary database for admin authentication.
    const result = await neonQuery<{ id: string; email: string; password_hash: string }>(
      'SELECT id, email, password_hash FROM admin_users WHERE lower(email) = $1 LIMIT 1',
      [email.toLowerCase().trim()],
    )
    const adminUser = result.rows[0]

    if (!adminUser) {
      console.error('[v0] Admin user not found for email:', email)
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Verify password against bcrypt hash
    const isPasswordValid = await verifyPassword(password, adminUser.password_hash)

    if (!isPasswordValid) {
      console.error('[v0] Password verification failed for:', email)
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Create session token (simple JWT-like approach)
    const sessionToken = Buffer.from(
      JSON.stringify({
        adminId: adminUser.id,
        email: adminUser.email,
        iat: Date.now(),
      })
    ).toString('base64')

    // Set secure session cookie
    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
    })

    response.cookies.set({
      name: 'admin_session',
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    })

    return response
  } catch (err) {
    console.error('[v0] Login error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
