export interface EmailTemplate {
  subject: string
  html: string
  text: string
}

export interface SubmissionConfirmationData {
  patientName: string
  patientEmail: string
  submissionId: string
}

export interface EvaluationEmailData {
  greeting?: string
  patientName: string
  patientEmail: string
  recommendedProgram: string
  intensityLevel: string
  programDuration: string
  personalizedRecommendations: string
  safetyConcerns: string
  specialModifications: string
  score?: number
  customization?: {
    logo?: string | null
    companyName?: string
    headerTitle?: string
    headerSubtitle?: string
    bodyIntro?: string
    closingText?: string
    signatureText?: string
    nextStepsHtml?: string
    nextStepsText?: string
    benchmarkTextHigh?: string
    benchmarkTextMedium?: string
    benchmarkTextLow?: string
    scoreThresholdHigh?: number
    scoreThresholdMedium?: number
  }
}

const BRAND_COLORS = {
  primary: '#1e293b',
  accent: '#f97316',
  success: '#84cc16',
  lightBg: '#f8fafc',
  border: '#e2e8f0',
}

const emailStyles = `
  body { 
    font-family: 'Segoe UI', Arial, sans-serif; 
    line-height: 1.6; 
    color: #334155;
    background-color: #f8fafc;
  }
  .container { 
    max-width: 600px; 
    margin: 0 auto; 
    background-color: white;
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  }
  .header { 
    background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
    color: white; 
    padding: 40px 20px; 
    text-align: center;
  }
  .header h1 {
    margin: 0;
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.5px;
  }
  .header-subtitle {
    margin: 8px 0 0 0;
    font-size: 14px;
    color: #cbd5e1;
    font-weight: 500;
  }
  .content { 
    padding: 40px;
  }
  .section { 
    margin: 24px 0;
  }
  .section-title { 
    color: #1e293b; 
    font-weight: 700;
    font-size: 16px;
    margin-bottom: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-size: 12px;
    color: #64748b;
  }
  .info-box { 
    background-color: #f1f5f9; 
    padding: 20px; 
    border-left: 4px solid #f97316; 
    margin: 16px 0;
    border-radius: 4px;
  }
  .info-box p {
    margin: 8px 0;
  }
  .success-box {
    background-color: #f0fdf4;
    border-left-color: #84cc16;
  }
  .highlight {
    color: #f97316;
    font-weight: 600;
  }
  .cta-button {
    display: inline-block;
    background-color: #f97316;
    color: white;
    padding: 12px 28px;
    text-decoration: none;
    border-radius: 6px;
    font-weight: 600;
    margin: 20px 0;
    font-size: 14px;
  }
  .footer { 
    margin-top: 40px; 
    padding-top: 20px; 
    border-top: 1px solid #e2e8f0;
    font-size: 12px; 
    color: #94a3b8;
    text-align: center;
  }
  .divider {
    height: 1px;
    background-color: #e2e8f0;
    margin: 24px 0;
  }
  ul {
    margin: 12px 0;
    padding-left: 24px;
  }
  li {
    margin: 8px 0;
  }
  a {
    color: #f97316;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline;
  }
`

export function generateSubmissionConfirmationEmail(
  data: SubmissionConfirmationData
): EmailTemplate {
  const text = `
Hallo ${data.patientName},

Vielen Dank für Ihre Teilnahme am FIT4SALE Sales-Check.

Wir haben Ihre Angaben erhalten und werden diese jetzt analysieren.

Wie geht es weiter?
- Wir erstellen automatisch eine vorläufige Auswertung auf Basis definierter Benchmarks
- Die vollständige Auswertung wird nach manueller Freigabe versendet

Ihre Eingabenummer: ${data.submissionId}

Bei Fragen erreichen Sie uns unter support@fit4sale.de

Freundliche Grüße
FIT4SALE Team
  `.trim()

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${emailStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>FIT4SALE</h1>
      <p class="header-subtitle">Ihr Sales-Check wurde erfolgreich eingereicht</p>
    </div>
    
    <div class="content">
      <p>Hallo <strong>${data.patientName}</strong>,</p>
      
      <p>vielen Dank für Ihre Teilnahme am <strong>FIT4SALE Sales-Check</strong>.</p>
      
      <p>Wir haben Ihre Angaben erhalten und werden diese jetzt analysieren.</p>
      
      <div class="divider"></div>
      
      <div class="section">
        <p class="section-title">Wie geht es weiter?</p>
        <ul>
          <li>Wir erstellen automatisch eine <strong>vorläufige Auswertung</strong> auf Basis definierter Benchmarks</li>
          <li>Die <strong>vollständige Auswertung</strong> wird nach manueller Freigabe versendet</li>
          <li>Sie erhalten eine grafische Analyse mit Ihren Ergebnissen vs. Marktstandard</li>
        </ul>
      </div>
      
      <div class="info-box success-box">
        <p><strong>Ihre Referenznummer:</strong><br>
        <span class="highlight">${data.submissionId}</span></p>
        <p style="font-size: 12px; margin-top: 12px; color: #64748b;">Bitte bewahren Sie diese Nummer auf – Sie benötigen sie möglicherweise für Rückfragen.</p>
      </div>
      
      <div class="divider"></div>
      
      <p>Bei Fragen oder technischen Problemen erreichen Sie uns unter <a href="mailto:support@fit4sale.de">support@fit4sale.de</a></p>
      
      <p>Viele Grüße<br><strong>Ihr FIT4SALE Team</strong></p>
    </div>
    
    <div class="footer">
      <p>Dies ist eine automatische E-Mail. Bitte antworten Sie nicht direkt auf diese Nachricht.</p>
      <p>© 2026 FIT4SALE. Alle Rechte vorbehalten.</p>
    </div>
  </div>
</body>
</html>
  `.trim()

  return {
    subject: 'FIT4SALE - Ihr Sales-Check wurde eingereicht',
    html,
    text,
  }
}

export function generateEvaluationEmail(
  data: EvaluationEmailData
): EmailTemplate {
  const recommendationsList = data.personalizedRecommendations
    .split(' | ')
    .filter(rec => rec.trim())
    .map(rec => `<li>${rec.trim()}</li>`)
    .join('')

  const greeting = data.greeting || `Hallo ${data.patientName}`

  const scoreValue = typeof data.score === 'number' ? data.score : null
  const scoreThresholdHigh = data.customization?.scoreThresholdHigh ?? 80
  const scoreThresholdMedium = data.customization?.scoreThresholdMedium ?? 40
  const benchmarkTextHigh =
    data.customization?.benchmarkTextHigh ||
    'Die Grafik zeigt, wo Sie bereits stark sind – und wo sich mit kleinen Optimierungen schnell zusätzlicher Impact erzielen lässt.'
  const benchmarkTextMedium =
    data.customization?.benchmarkTextMedium ||
    'Die Grafik zeigt Ihren aktuellen Status (IST) im Vergleich zum Marktstandard (Potential). Nutzen Sie die Abstände (Delta) als Priorisierung für die nächsten Hebel.'
  const benchmarkTextLow =
    data.customization?.benchmarkTextLow ||
    'Die Grafik hilft Ihnen, die größten Lücken (Delta) zum Marktstandard zu erkennen. Starten Sie mit den 1–2 Bereichen mit dem größten Abstand.'

  const benchmarkExplanation =
    scoreValue === null
      ? 'Die beigefügte Grafik zeigt Ihren aktuellen Status (IST) im Vergleich zum Marktstandard (Potential):'
      : scoreValue >= scoreThresholdHigh
        ? benchmarkTextHigh
        : scoreValue >= scoreThresholdMedium
          ? benchmarkTextMedium
          : benchmarkTextLow

  const nextStepsText =
    data.customization?.nextStepsText ||
    `1. Überprüfen Sie die grafische Analyse in der Anlage
2. Priorisieren Sie 1-2 Hebel mit dem größten Effekt
3. Setzen Sie die Empfehlungen um und messen Sie die Wirkung
4. Bei Rückfragen: Kontaktieren Sie unser Team`

  const nextStepsHtml =
    data.customization?.nextStepsHtml ||
    `<li>Überprüfen Sie die grafische Analyse in der Anlage</li>
<li>Priorisieren Sie 1-2 Hebel mit dem größten Effekt</li>
<li>Setzen Sie die Empfehlungen um und messen Sie die Wirkung</li>
<li>Bei Rückfragen: Kontaktieren Sie unser Team</li>`

  const text = `
${greeting},

Ihre FIT4SALE Verkaufsattraktivität Analyse ist fertig!

Hier ist eine Zusammenfassung Ihrer Ergebnisse:

ZUSAMMENFASSUNG
Empfohlene Strategie: ${data.recommendedProgram}
Intensitätslevel: ${data.intensityLevel}
Zeitrahmen: ${data.programDuration}

${data.specialModifications ? `Spezielle Anmerkungen: ${data.specialModifications}` : ''}
${data.safetyConcerns ? `Bereiche für Aufmerksamkeit: ${data.safetyConcerns}` : ''}

HANDLUNGSEMPFEHLUNGEN
${data.personalizedRecommendations}

NÄCHSTE SCHRITTE
${nextStepsText}

Viele Grüße
FIT4SALE Team
  `.trim()

  // Use customization values or defaults
  let customLogo = data.customization?.logo
  const customCompanyName = data.customization?.companyName || 'FIT4SALE'
  const customHeaderTitle = data.customization?.headerTitle || 'Verkaufsattraktivität Analyse'
  const customHeaderSubtitle = data.customization?.headerSubtitle || 'Ihre persönliche Auswertung'
  const customBodyIntro = data.customization?.bodyIntro || `Ihre <strong>${customCompanyName} Verkaufsattraktivität Analyse</strong> ist fertig! Anbei finden Sie Ihre detaillierte Auswertung.`
  const customClosingText = data.customization?.closingText || 'Bei Fragen stehen wir gerne zur Verfügung.'
  const customSignature = data.customization?.signatureText || `Ihr ${customCompanyName} Team`

  // Validate logo - should be a URL (from Supabase) or data URL
  if (customLogo && typeof customLogo !== 'string') {
    customLogo = null
  }
  // Accept both HTTP(S) URLs (from Supabase) and data URLs
  if (customLogo && !customLogo.startsWith('http://') && !customLogo.startsWith('https://') && !customLogo.startsWith('data:image/')) {
    customLogo = null
  }

  // Build logo HTML safely - escapes any quotes in the URL
  const logoHtml = customLogo ? `<img src="${customLogo.replace(/"/g, '&quot;')}" alt="Logo" style="max-width: 150px; margin-bottom: 15px; display: block;">` : ''

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${emailStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      ${logoHtml}
      <h1>${customHeaderTitle}</h1>
      <p class="header-subtitle">${customHeaderSubtitle}</p>
    </div>
    
    <div class="content">
      <p>${greeting},</p>
      
      <p>${customBodyIntro}</p>
      
      <div class="divider"></div>
      
      <div class="section">
        <p class="section-title">Ihre Ergebnisse</p>
        <div class="info-box">
          <p><strong>Empfohlene Strategie:</strong><br>${data.recommendedProgram}</p>
          <p style="margin-top: 12px;"><strong>Intensitätslevel:</strong><br>${data.intensityLevel}</p>
          <p style="margin-top: 12px;"><strong>Zeitrahmen:</strong><br>${data.programDuration}</p>
        </div>
      </div>
      
      ${data.specialModifications ? `
      <div class="section">
        <p class="section-title">Spezielle Anmerkungen</p>
        <p>${data.specialModifications}</p>
      </div>
      ` : ''}
      
      ${data.safetyConcerns ? `
      <div class="section">
        <p class="section-title">Bereiche für Aufmerksamkeit</p>
        <div class="info-box">
          <p>${data.safetyConcerns}</p>
        </div>
      </div>
      ` : ''}
      
      <div class="divider"></div>
      
      <div class="section">
        <p class="section-title">Grafische Analyse (Anlage)</p>
        <div class="info-box success-box">
          <p><strong>📊 Benchmark-Vergleich</strong></p>
          <p>${benchmarkExplanation}</p>
          <ul style="margin: 12px 0; padding-left: 20px;">
            <li><strong style="color: #f97316;">Orange Linie:</strong> Ihre aktuellen Werte</li>
            <li><strong style="color: #84cc16;">Grüne Linie:</strong> Marktstandard / Best Practice</li>
            <li><strong>Delta:</strong> Wo liegt Ihr Verbesserungspotenzial?</li>
          </ul>
        </div>
      </div>
      
      ${recommendationsList ? `
      <div class="section">
        <p class="section-title">Handlungsempfehlungen</p>
        <ol style="padding-left: 24px;">
          ${recommendationsList}
        </ol>
      </div>
      ` : ''}
      
      <div class="divider"></div>
      
      <div class="section">
        <p class="section-title">Nächste Schritte</p>
        <ol style="padding-left: 24px;">
          ${nextStepsHtml}
        </ol>
      </div>
      
      <p style="margin-top: 32px; padding-top: 24px; border-top: 2px solid #e2e8f0;">
        ${customClosingText}
      </p>
      
      <p style="margin-top: 24px; font-weight: 600; color: #1e293b;">Viele Grüße<br>${customSignature}</p>
    </div>
    
    <div class="footer">
      <p>Dies ist eine automatische E-Mail mit Ihren persönlichen Analyseergebnissen.</p>
      <p>© 2026 ${customCompanyName}. Alle Rechte vorbehalten.</p>
    </div>
  </div>
</body>
</html>
  `.trim()

  return {
    subject: 'FIT4SALE - Ihre Verkaufsattraktivität Analyse (vollständig)',
    html,
    text,
  }
}

export function generatePartialEvaluationEmail(
  data: EvaluationEmailData
): EmailTemplate {
  const text = `
${data.greeting || `Hallo ${data.patientName}`},

Ihre vorläufige Analyse ist verfügbar!

Wir haben die ersten Analyseergebnisse für Sie zusammengestellt. 

VORLÄUFIGE EINSCHÄTZUNG
Empfohlener Fokus: ${data.recommendedProgram}
Intensität: ${data.intensityLevel}

Die vollständige Auswertung mit detaillierten Empfehlungen wird in Kürze folgen.

Viele Grüße
FIT4SALE Team
  `.trim()

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${emailStyles}</style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>FIT4SALE</h1>
      <p class="header-subtitle">Ihre vorläufige Analyse ist verfügbar</p>
    </div>
    
    <div class="content">
      <p>${data.greeting || `Hallo ${data.patientName}`},</p>
      
      <p>Ihre <strong>vorläufige Analyse</strong> ist verfügbar! Wir haben die ersten Analyseergebnisse für Sie zusammengestellt.</p>
      
      <div class="divider"></div>
      
      <div class="section">
        <p class="section-title">Vorläufige Einschätzung</p>
        <div class="info-box">
          <p><strong>Empfohlener Fokus:</strong><br>${data.recommendedProgram}</p>
          <p style="margin-top: 12px;"><strong>Intensität:</strong><br>${data.intensityLevel}</p>
        </div>
      </div>
      
      <div class="info-box success-box">
        <p>ℹ️ <strong>Nächster Schritt</strong></p>
        <p>Die <strong>vollständige Auswertung</strong> mit detaillierten Empfehlungen und grafischer Analyse wird in Kürze folgen.</p>
      </div>
      
      <p style="text-align: center; margin-top: 32px;">Viele Grüße<br><strong>Ihr FIT4SALE Team</strong></p>
    </div>
    
    <div class="footer">
      <p>Dies ist eine automatische E-Mail. Bitte antworten Sie nicht direkt auf diese Nachricht.</p>
      <p>© 2026 FIT4SALE. Alle Rechte vorbehalten.</p>
    </div>
  </div>
</body>
</html>
  `.trim()

  return {
    subject: 'FIT4SALE - Ihre vorläufige Analyse ist verfügbar',
    html,
    text,
  }
}
