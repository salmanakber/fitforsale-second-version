import { NextRequest, NextResponse } from 'next/server'
import { neonQuery } from '@/lib/db'
import {
  createCustomerSessionToken,
  customerSessionCookieOptions,
} from '@/lib/customer-auth'
import { cleanEnv, getAppUrl, getGoogleRedirectUri } from '@/lib/oauth-utils'

export async function GET(request: NextRequest) {
  const appUrl = getAppUrl(request)

  try {
    const code = request.nextUrl.searchParams.get('code')
    const stateParam = request.nextUrl.searchParams.get('state')
    const oauthError = request.nextUrl.searchParams.get('error')

    if (oauthError) {
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent(
          `Google: ${oauthError}. Prüfen Sie die Redirect-URI in der Google Console.`,
        )}`,
      )
    }

    if (!code) {
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent('Google-Anmeldung fehlgeschlagen')}`,
      )
    }

    const clientId = cleanEnv(process.env.GOOGLE_CLIENT_ID)
    const clientSecret = cleanEnv(process.env.GOOGLE_CLIENT_SECRET)

    if (!clientId || !clientSecret) {
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent('Google OAuth Env-Variablen fehlen')}`,
      )
    }

    let returnTo = '/'
    if (stateParam) {
      try {
        const state = JSON.parse(
          Buffer.from(stateParam, 'base64url').toString('utf8'),
        )
        if (typeof state?.returnTo === 'string' && state.returnTo.startsWith('/')) {
          returnTo = state.returnTo
        }
      } catch {
        // ignore invalid state
      }
    }

    // MUST match exactly the redirect_uri used in /api/auth/google
    const redirectUri = getGoogleRedirectUri(request)

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text()
      console.error('[google] token exchange failed', errText, { redirectUri })
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent(
          `Token-Austausch fehlgeschlagen. Redirect-URI muss exakt sein: ${redirectUri}`,
        )}`,
      )
    }

    const tokenData = await tokenResponse.json()
    const accessToken = tokenData.access_token as string | undefined

    if (!accessToken) {
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent('Kein Google Access Token')}`,
      )
    }

    const profileResponse = await fetch(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    )

    if (!profileResponse.ok) {
      console.error('[google] profile fetch failed', await profileResponse.text())
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent(
          'Google-Profil konnte nicht geladen werden',
        )}`,
      )
    }

    const profile = await profileResponse.json()
    const email = String(profile.email || '')
      .toLowerCase()
      .trim()
    const googleId = String(profile.sub || '')
    const firstName = profile.given_name ? String(profile.given_name) : null
    const lastName = profile.family_name ? String(profile.family_name) : null
    const fullName = profile.name
      ? String(profile.name)
      : [firstName, lastName].filter(Boolean).join(' ') || null

    if (!email || !googleId) {
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent('Google-Konto ohne E-Mail')}`,
      )
    }

    let customerResult = await neonQuery<{
      id: string
      email: string
      is_active: boolean
    }>(
      `SELECT id, email, is_active FROM customers
       WHERE google_id = $1 OR lower(email) = $2
       ORDER BY CASE WHEN google_id = $1 THEN 0 ELSE 1 END
       LIMIT 1`,
      [googleId, email],
    )

    let customer = customerResult.rows[0]

    if (customer) {
      if (!customer.is_active) {
        return NextResponse.redirect(
          `${appUrl}/login?error=${encodeURIComponent('Ihr Konto ist deaktiviert')}`,
        )
      }

      await neonQuery(
        `UPDATE customers
         SET google_id = COALESCE(google_id, $1),
             auth_provider = CASE WHEN auth_provider = 'email' THEN 'google' ELSE auth_provider END,
             first_name = COALESCE(first_name, $2),
             last_name = COALESCE(last_name, $3),
             full_name = COALESCE(full_name, $4),
             updated_at = NOW()
         WHERE id = $5`,
        [googleId, firstName, lastName, fullName, customer.id],
      )
    } else {
      const inserted = await neonQuery<{ id: string; email: string }>(
        `INSERT INTO customers (email, google_id, first_name, last_name, full_name, auth_provider, password_hash)
         VALUES ($1, $2, $3, $4, $5, 'google', NULL)
         RETURNING id, email`,
        [email, googleId, firstName, lastName, fullName],
      )
      customer = inserted.rows[0] as {
        id: string
        email: string
        is_active: boolean
      }
    }

    if (!customer) {
      return NextResponse.redirect(
        `${appUrl}/login?error=${encodeURIComponent(
          'Konto konnte nicht erstellt werden',
        )}`,
      )
    }

    const response = NextResponse.redirect(`${appUrl}${returnTo}`)
    response.cookies.set(
      customerSessionCookieOptions(createCustomerSessionToken(customer)),
    )
    return response
  } catch (error) {
    console.error('[google] callback error:', error)
    return NextResponse.redirect(
      `${appUrl}/login?error=${encodeURIComponent('Google-Anmeldung fehlgeschlagen')}`,
    )
  }
}
