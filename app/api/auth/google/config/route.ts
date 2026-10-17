import { NextRequest, NextResponse } from 'next/server'
import { cleanEnv, getAppUrl, getGoogleRedirectUri } from '@/lib/oauth-utils'

/**
 * Public helper so you can verify the exact redirect URI Google must allow.
 * Open: https://your-app.vercel.app/api/auth/google/config
 */
export async function GET(request: NextRequest) {
  const clientId = cleanEnv(process.env.GOOGLE_CLIENT_ID)
  const hasSecret = Boolean(cleanEnv(process.env.GOOGLE_CLIENT_SECRET))
  const appUrl = getAppUrl(request)
  const redirectUri = getGoogleRedirectUri(request)

  return NextResponse.json({
    configured: Boolean(clientId && hasSecret),
    hasClientId: Boolean(clientId),
    hasClientSecret: hasSecret,
    appUrl,
    redirectUri,
    instructions: [
      'Google Cloud Console → APIs & Services → Credentials → your Web client',
      `Add this EXACT Authorized redirect URI: ${redirectUri}`,
      `Add Authorized JavaScript origin: ${appUrl}`,
      'Save, wait ~1 minute, then try Google login again',
      'Redeploy on Vercel after changing env vars',
    ],
  })
}
