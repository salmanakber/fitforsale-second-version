import { NextRequest, NextResponse } from 'next/server'
import { cleanEnv, getGoogleRedirectUri } from '@/lib/oauth-utils'

export async function GET(request: NextRequest) {
  const clientId = cleanEnv(process.env.GOOGLE_CLIENT_ID)
  if (!clientId) {
    return NextResponse.redirect(
      new URL(
        `/login?error=${encodeURIComponent('GOOGLE_CLIENT_ID fehlt in Vercel Env')}`,
        request.url,
      ),
    )
  }

  const returnTo = request.nextUrl.searchParams.get('returnTo') || '/'
  const safeReturnTo = returnTo.startsWith('/') ? returnTo : '/'
  const state = Buffer.from(JSON.stringify({ returnTo: safeReturnTo })).toString(
    'base64url',
  )
  const redirectUri = getGoogleRedirectUri(request)

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  })

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  )
}
