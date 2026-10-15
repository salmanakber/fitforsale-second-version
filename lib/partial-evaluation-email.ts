export type PartialEvaluationEmailTemplate = {
  enabled: boolean
  subject: string
  preheader: string
  logoUrl: string | null
  companyName: string
  primaryColor: string
  headerTitle: string
  headerSubtitle: string
  greeting: string
  bodyIntro: string
  bodyContent: string
  closingText: string
  signature: string
}

export type PartialEvaluationEmailDynamicData = {
  submissionId: string
  participantEmail: string
  title?: string | null
  firstName?: string | null
  lastName?: string | null
  participantName?: string | null
  greetingComputed: string
  totalScore: number
  recommendationText?: string | null
  byCategory?: Record<string, number> | null
}

function getDefaultPartialEvaluationTemplate(): PartialEvaluationEmailTemplate {
  return {
    enabled: true,
    subject: 'Fit4Sale – Vorläufige Auswertung',
    preheader: 'Danke für Ihre Teilnahme – hier ist Ihre vorläufige Auswertung.',
    logoUrl: null,
    companyName: 'Fit4Sale',
    primaryColor: '#0B1120',
    headerTitle: 'Fit4Sale – Vorläufige Auswertung',
    headerSubtitle: 'Erste Analyse Ihrer Angaben',
    greeting: '{Greeting},',
    bodyIntro:
      'vielen Dank für Ihre Teilnahme am Fit4Sale Sales-Check. Wir haben Ihre Angaben ausgewertet und eine vorläufige Auswertung erstellt.',
    bodyContent:
      'Unten finden Sie Ihren Score sowie eine Übersicht nach Bereichen. Die vollständige Auswertung wird nach manueller Freigabe versendet.',
    closingText: 'Fragen? Schreiben Sie uns an aschwanden@kmu-beratungen.ch',
    signature: 'KMU-Beratungen',
  }
}

function renderPartialEvaluationEmail(args: {
  template: PartialEvaluationEmailTemplate
  dynamic: PartialEvaluationEmailDynamicData
}): { subject: string; html: string; text: string } {
  const t = args.template
  const d = args.dynamic

  const safeCompanyName = escapeHtml(t.companyName || 'Fit4Sale')
  const primaryColor = isLikelyCssColor(t.primaryColor) ? t.primaryColor : '#0B1120'

  const categoryTableHtml = d.byCategory
    ? `
      <div style="margin: 18px 0 0 0;">
        <h3 style="margin: 0 0 10px 0; font-size: 14px; color: #0f172a;">Bereiche</h3>
        <table style="width: 100%; border-collapse: collapse;">
          ${Object.entries(d.byCategory)
      .map(
        ([cat, val]) => `
                <tr>
                  <td style="padding: 10px 8px; border-bottom: 1px solid #e2e8f0; color: #334155;">${escapeHtml(cat)}</td>
                  <td style="padding: 10px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #0f172a;"><strong>${escapeHtml(
          String(val)
        )}/100</strong></td>
                </tr>
              `
      )
      .join('')}
        </table>
      </div>
    `
    : ''

  const recommendationHtml = d.recommendationText
    ? `<p style="margin: 14px 0 0 0;"><strong>Kurze Einschätzung:</strong> ${escapeHtml(d.recommendationText)}</p>`
    : ''

  const vars: Record<string, string> = {
    SubmissionId: escapeHtml(d.submissionId),
    Email: escapeHtml(d.participantEmail),
    Title: escapeHtml(d.title || ''),
    FirstName: escapeHtml(d.firstName || ''),
    LastName: escapeHtml(d.lastName || ''),
    Name: escapeHtml(d.participantName || d.firstName || d.lastName || ''),
    Greeting: escapeHtml(d.greetingComputed || ''),
    Score: escapeHtml(String(d.totalScore)),
    ScoreMax: '100',
    Recommendation: escapeHtml(d.recommendationText || ''),
    CategoryTable: categoryTableHtml, // intentionally HTML
    Results: buildResultsBlockHtml({
      score: d.totalScore,
      recommendationHtml,
      categoryTableHtml,
    }),
  }

  const subject = applyVars(escapeHtml(t.subject || ''), vars) || 'Fit4Sale – Vorläufige Auswertung'
  const preheader = applyVars(escapeHtml(t.preheader || ''), vars)
  const greeting = applyVars(escapeHtml(t.greeting || ''), vars) || escapeHtml(d.greetingComputed || 'Hallo')
  const bodyIntro = applyVars(escapeHtml(t.bodyIntro || ''), vars)
  const bodyContent = applyVars(escapeHtml(t.bodyContent || ''), vars).replace(/\n/g, '<br/>')
  const closingText = applyVars(escapeHtml(t.closingText || ''), vars).replace(/\n/g, '<br/>')
  const signature = applyVars(escapeHtml(t.signature || ''), vars)

  const logoHtml =
    t.logoUrl && (t.logoUrl.startsWith('https://') || t.logoUrl.startsWith('http://') || t.logoUrl.startsWith('data:image/'))
      ? `<img src="${t.logoUrl.replace(/"/g, '&quot;')}" alt="${safeCompanyName} Logo" style="max-width: 140px; height: auto; margin: 0 auto 18px auto; display:block;" />`
      : ''

  const html = `
<!DOCTYPE html>
<html dir="ltr" lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin:0; padding:0; background:#f8fafc; color:#0f172a; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    ${preheader
      ? `<div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent; mso-hide:all;">${preheader}</div>`
      : ''
    }
    <div style="width:100%; padding:28px 0; background:#f8fafc;">
      <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 10px 15px -3px rgba(0,0,0,0.1);">
        <div style="background:${primaryColor}; color:#ffffff; padding:34px 28px; text-align:center;">
          ${logoHtml}
          <h1 style="margin:0; font-size:22px; line-height:1.2; font-weight:800;">${escapeHtml(
      t.headerTitle || 'Vorläufige Auswertung'
    )}</h1>
          <p style="margin:10px 0 0 0; opacity:0.9; font-size:14px;">${escapeHtml(t.headerSubtitle || '')}</p>
        </div>
        <div style="padding:32px 28px;">
          <p style="margin:0 0 14px 0; font-size:16px; color:#0f172a;"><strong>${greeting}</strong></p>
          ${bodyIntro ? `<p style="margin:0 0 14px 0; font-size:15px; color:#334155; line-height:1.7;">${bodyIntro}</p>` : ''}
          ${bodyContent
      ? `<div style="margin:0 0 18px 0; font-size:15px; color:#334155; line-height:1.7; white-space:normal;">${bodyContent}</div>`
      : ''
    }

          ${vars.Results}

          ${closingText
      ? `<p style="margin:18px 0 0 0; font-size:13px; color:#64748b; line-height:1.6;">${closingText}</p>`
      : ''
    }
          ${signature
      ? `<p style="margin:22px 0 0 0; font-size:14px; color:#0f172a; font-weight:700;">${signature}</p>`
      : ''
    }
          ${safeCompanyName
      ? `<p style="margin:4px 0 0 0; font-size:12px; color:#94a3b8;">${safeCompanyName}</p>`
      : ''
    }
        </div>
        <div style="background:#f1f5f9; padding:18px 28px; text-align:center; border-top:1px solid #e2e8f0;">
          <p style="margin:0; font-size:12px; color:#94a3b8;">© ${new Date().getFullYear()} ${safeCompanyName}. Alle Rechte vorbehalten.</p>
        </div>
      </div>
    </div>
  </body>
</html>
  `.trim()

  const text = buildTextVersion({ template: t, dynamic: d })

  return { subject: unescapeBasicHtmlEntities(subject), html, text }
}

function buildResultsBlockHtml(args: { score: number; recommendationHtml: string; categoryTableHtml: string }) {
  return `
    <div style="margin: 18px 0 0 0; padding: 18px; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc;">
      <div style="text-align:center;">
        <div style="font-size: 12px; color:#64748b; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;">Ihr Score</div>
        <div style="font-size: 44px; line-height: 1; font-weight: 900; color:#0f172a; margin-top: 8px;">${escapeHtml(
    String(args.score)
  )}/100</div>
      </div>
      ${args.recommendationHtml || ''}
      ${args.categoryTableHtml || ''}
    </div>
  `.trim()
}

function buildTextVersion(args: { template: PartialEvaluationEmailTemplate; dynamic: PartialEvaluationEmailDynamicData }) {
  const t = args.template
  const d = args.dynamic
  const lines: string[] = []
  const greeting = applyVars(t.greeting || '{Greeting},', {
    Greeting: d.greetingComputed,
    Name: d.participantName || d.firstName || d.lastName || '',
  })

  lines.push(greeting)
  lines.push('')
  if (t.bodyIntro) lines.push(applyVars(t.bodyIntro, { Score: String(d.totalScore) }))
  if (t.bodyContent) {
    lines.push('')
    lines.push(applyVars(t.bodyContent, { Score: String(d.totalScore) }))
  }
  lines.push('')
  lines.push(`Ihr Score: ${d.totalScore}/100`)
  if (d.recommendationText) lines.push(`Kurze Einschätzung: ${d.recommendationText}`)
  if (d.byCategory && Object.keys(d.byCategory).length) {
    lines.push('')
    lines.push('Bereiche:')
    for (const [cat, val] of Object.entries(d.byCategory)) {
      lines.push(`- ${cat}: ${val}/100`)
    }
  }
  if (t.closingText) {
    lines.push('')
    lines.push(t.closingText)
  }
  if (t.signature) {
    lines.push('')
    lines.push(t.signature)
  }
  return lines.join('\n')
}

function applyVars(input: string, vars: Record<string, string>) {
  return String(input || '').replace(/\{([A-Za-z0-9_]+)\}/g, (_m, key: string) => {
    const v = vars[key]
    return v === undefined ? `{${key}}` : v
  })
}

function escapeHtml(input: string) {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// The subject is escaped for template processing, but email subjects should not contain HTML entities.
function unescapeBasicHtmlEntities(input: string) {
  return String(input ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function isLikelyCssColor(input: string) {
  const s = String(input || '').trim()
  if (!s) return false
  if (s.startsWith('#') && (s.length === 4 || s.length === 7 || s.length === 9)) return true
  if (/^rgb\(/i.test(s) || /^rgba\(/i.test(s) || /^hsl\(/i.test(s) || /^hsla\(/i.test(s)) return true
  // allow basic color keywords
  return /^[a-z]+$/i.test(s)
}

export { getDefaultPartialEvaluationTemplate, renderPartialEvaluationEmail }
