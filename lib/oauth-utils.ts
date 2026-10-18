import { NextRequest } from 'next/server'

/** Trim env values; Vercel pastes often include quotes or trailing spaces */
export function cleanEnv(value: string | undefined | null): string {
  return String(value || '')
    .trim()
    .replace(/^["']|["']$/g, '')
}

/**
 * Resolve the public app URL used for OAuth redirect_uri.
 * Prefer NEXT_PUBLIC_APP_URL when set (stable on Vercel), then request host.
 */
export function getAppUrl(request: NextRequest): string {
  const fromEnv = cleanEnv(process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL)
  if (fromEnv) return fromEnv.replace(/\/$/, '')

  const forwardedHost = request.headers.get('x-forwarded-host')
  const host = (forwardedHost || request.headers.get('host') || '')
    .split(',')[0]
    .trim()
  const proto =
    request.headers.get('x-forwarded-proto') ||
    (host.includes('localhost') ? 'http' : 'https')

  if (host) {
    return `${proto}://${host}`.replace(/\/$/, '')
  }

  if (process.env.VERCEL_URL) {
    return `https://${cleanEnv(process.env.VERCEL_URL)}`.replace(/\/$/, '')
  }

  return request.nextUrl.origin.replace(/\/$/, '')
}

export function getGoogleRedirectUri(request: NextRequest): string {
  return `${getAppUrl(request)}/api/auth/google/callback`
}
