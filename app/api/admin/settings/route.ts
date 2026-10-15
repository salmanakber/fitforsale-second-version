import { NextRequest, NextResponse } from 'next/server'
import * as bcrypt from 'bcrypt'
import { neonQuery } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const { rows } = await neonQuery(
      `SELECT
         u.id,
         u.full_name AS admin_name,
         MAX(CASE WHEN s.setting_key = 'resend_api_key' THEN s.setting_value END) AS resend_api_key,
         GREATEST(u.updated_at, COALESCE(MAX(s.updated_at), u.updated_at)) AS updated_at
       FROM admin_users u
       LEFT JOIN admin_settings s ON s.admin_id = u.id
       GROUP BY u.id, u.full_name, u.updated_at
       ORDER BY u.created_at
       LIMIT 1`,
    )

    if (!rows[0]) {
      return NextResponse.json({ error: 'Settings not found' }, { status: 404 })
    }

    return NextResponse.json(rows[0])
  } catch (error) {
    console.error('[v0] Error fetching settings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { admin_name, password, resend_api_key } = body

    const currentResult = await neonQuery<{ id: string; full_name: string | null }>(
      'SELECT id, full_name FROM admin_users ORDER BY created_at LIMIT 1',
    )
    const currentUser = currentResult.rows[0]

    if (!currentUser) {
      return NextResponse.json({ error: 'Settings not found' }, { status: 404 })
    }

    if (admin_name !== undefined || (password && password.trim())) {
      const updates: string[] = []
      const values: unknown[] = []
      if (admin_name !== undefined) {
        values.push(admin_name)
        updates.push(`full_name = $${values.length}`)
      }
      if (password && password.trim()) {
        values.push(await bcrypt.hash(password, 10))
        updates.push(`password_hash = $${values.length}`)
      }
      values.push(new Date())
      updates.push(`updated_at = $${values.length}`)
      values.push(currentUser.id)
      await neonQuery(
        `UPDATE admin_users SET ${updates.join(', ')} WHERE id = $${values.length}`,
        values,
      )
    }

    if (resend_api_key !== undefined) {
      await neonQuery(
        `INSERT INTO admin_settings (admin_id, setting_key, setting_value)
         VALUES ($1, 'resend_api_key', $2)
         ON CONFLICT (admin_id, setting_key)
         DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = NOW()`,
        [currentUser.id, resend_api_key],
      )
    }

    const result = await neonQuery(
      `SELECT
         u.id,
         u.full_name AS admin_name,
         MAX(CASE WHEN s.setting_key = 'resend_api_key' THEN s.setting_value END) AS resend_api_key,
         GREATEST(u.updated_at, COALESCE(MAX(s.updated_at), u.updated_at)) AS updated_at
       FROM admin_users u
       LEFT JOIN admin_settings s ON s.admin_id = u.id
       WHERE u.id = $1
       GROUP BY u.id, u.full_name, u.updated_at`,
      [currentUser.id],
    )

    return NextResponse.json({ success: true, data: result.rows[0] })
  } catch (error) {
    console.error('[v0] Error updating settings:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
