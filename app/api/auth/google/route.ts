import { NextRequest, NextResponse } from 'next/server'

function getAppUrl(request: NextRequest): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    request.nextUrl.origin
  ).replace(/\/$/, '')
}

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) {
    return NextResponse.json(
      {
        error:
          'Google OAuth ist nicht konfiguriert. Bitte GOOGLE_CLIENT_ID setzen.',
      },
      { status: 500 },
    )
  }

  const returnTo = request.nextUrl.searchParams.get('returnTo') || '/'
  const state = Buffer.from(JSON.stringify({ returnTo })).toString('base64url')
  const redirectUri = `${getAppUrl(request)}/api/auth/google/callback`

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
