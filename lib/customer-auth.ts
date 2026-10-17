import { cookies } from 'next/headers'
import { neonQuery } from '@/lib/db'

export interface CustomerSessionPayload {
  customerId: string
  email: string
  iat: number
}

export interface CustomerRecord {
  id: string
  email: string
  title: string | null
  first_name: string | null
  last_name: string | null
  full_name: string | null
  auth_provider: string
  is_active: boolean
  google_id: string | null
  created_at: string
  updated_at: string
}

export const CUSTOMER_SESSION_COOKIE = 'customer_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

export function encodeCustomerSession(payload: CustomerSessionPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64')
}

export function decodeCustomerSession(token: string): CustomerSessionPayload | null {
  try {
    const parsed = JSON.parse(Buffer.from(token, 'base64').toString('utf8'))
    if (!parsed?.customerId || !parsed?.email) return null
    return parsed as CustomerSessionPayload
  } catch {
    return null
  }
}

export function customerSessionCookieOptions(value: string) {
  return {
    name: CUSTOMER_SESSION_COOKIE,
    value,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: '/',
  }
}

export function createCustomerSessionToken(customer: {
  id: string
  email: string
}): string {
  return encodeCustomerSession({
    customerId: customer.id,
    email: customer.email,
    iat: Date.now(),
  })
}

export async function getCustomerFromSession(): Promise<CustomerRecord | null> {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(CUSTOMER_SESSION_COOKIE)
  if (!sessionCookie?.value) return null

  const payload = decodeCustomerSession(sessionCookie.value)
  if (!payload) return null

  const result = await neonQuery<CustomerRecord>(
    `SELECT id, email, title, first_name, last_name, full_name, auth_provider, is_active, google_id, created_at, updated_at
     FROM customers
     WHERE id = $1
     LIMIT 1`,
    [payload.customerId],
  )

  const customer = result.rows[0]
  if (!customer || !customer.is_active) return null
  return customer
}

export function buildCustomerDisplayName(customer: {
  title?: string | null
  first_name?: string | null
  last_name?: string | null
  full_name?: string | null
  email?: string | null
}): string {
  if (customer.full_name?.trim()) return customer.full_name.trim()
  const parts = [customer.first_name, customer.last_name].filter(Boolean)
  if (parts.length) return parts.join(' ')
  return customer.email || 'Unbekannt'
}
  
// add function to create a new customer session