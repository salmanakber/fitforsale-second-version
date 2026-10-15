import { createServerClient, createClient } from '@/lib/neon-supabase-compat'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { generateEvaluationEmail } from '@/lib/email-service'
import { sendResendEmail } from '@/lib/resend'
import { getEvaluationTexts } from '@/lib/evaluation-texts'

interface SendEvaluationEmailBody {
  evaluationId: string
  customization?: {
    logo?: string
    logoFile?: any
    companyName?: string
    subject?: string
    headerTitle?: string
    headerSubtitle?: string
    greetingText?: string
    bodyIntro?: string
    closingText?: string
    signatureText?: string
    compiledHtml?: string // <--- ADDED: Allow receiving the exact HTML from frontend
  }
}

// 1. HELPER: Generate HTML Table for Email Body
function generateScoreTableHtml(benchmarkData: any[]) {
  if (!benchmarkData || !Array.isArray(benchmarkData)) return ''

  const rows = benchmarkData
    .filter((item) => item.benchmark_score > 0 || item.achieved_score > 0)
    .map((item) => {
      const delta = (item.achieved_score - item.benchmark_score).toFixed(1)
      const isPositive = parseFloat(delta) >= 0
      const color = isPositive ? '#166534' : '#b91c1c'
      const bg = isPositive ? '#dcfce7' : '#fee2e2'
      const prefix = parseFloat(delta) > 0 ? '+' : ''

      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 10px; font-family: sans-serif; color: #334155; font-size: 13px;">${item.question_name}</td>
          <td style="padding: 10px; font-family: monospace; font-weight: bold; text-align: center; color: #ea580c; font-size: 13px;">${item.achieved_score}</td>
          <td style="padding: 10px; font-family: monospace; text-align: center; color: #64748b; font-size: 13px;">${item.benchmark_score}</td>
          <td style="padding: 10px; text-align: right;">
            <span style="background-color: ${bg}; color: ${color}; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-weight: bold; font-size: 12px;">
              ${prefix}${delta}
            </span>
          </td>
        </tr>
      `
    })
    .join('')

  return `
    <div style="margin-top: 25px; margin-bottom: 25px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #f8fafc; padding: 12px 15px; border-bottom: 1px solid #e2e8f0; font-family: sans-serif; font-weight: bold; color: #0f172a; font-size: 14px;">
        Ihre Detail-Ergebnisse
      </div>
      <table style="width: 100%; border-collapse: collapse; background-color: white;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 10px; text-align: left; font-family: sans-serif; font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600;">Kategorie</th>
            <th style="padding: 10px; text-align: center; font-family: sans-serif; font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600;">Ihr Wert</th>
            <th style="padding: 10px; text-align: center; font-family: sans-serif; font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600;">Markt</th>
            <th style="padding: 10px; text-align: right; font-family: sans-serif; font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600;">Abweichung</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  `
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const adminSession = cookieStore.get('admin_session')

    if (!adminSession?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: SendEvaluationEmailBody = await request.json()

    if (!body.evaluationId) {
      return NextResponse.json({ error: 'Missing evaluation ID' }, { status: 400 })
    }

    // --- A. Database Fetching ---
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) { },
        },
      }
    )

    const { data: evaluation, error: evalError } = await supabase
      .from('evaluation_results')
      .select(
        `id, recommended_program, intensity_level, program_duration, personalized_recommendations, 
         special_modifications, safety_concerns, submission_id, 
         quiz_submissions(patient_name, patient_email, participant_email, full_evaluation_approved)`
      )
      .eq('id', body.evaluationId)
      .maybeSingle()

    if (evalError) {
      console.error('[Email] Database error:', evalError)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    if (!evaluation) {
      return NextResponse.json({ error: 'Evaluation not found' }, { status: 404 })
    }

    const submission = evaluation.quiz_submissions as any
    if (!submission) {
      console.error('[Email] No related submission found for evaluation:', body.evaluationId)
      return NextResponse.json({ error: 'Related submission not found' }, { status: 404 })
    }

    const patientName = submission?.patient_name || 'Teilnehmer/in'
    const patientEmail = submission?.patient_email || submission?.participant_email

    if (!patientEmail) return NextResponse.json({ error: 'No email found' }, { status: 400 })

    const { data: submissionData } = await supabase
      .from('quiz_submissions')
      .select('title, first_name, last_name')
      .eq('id', evaluation.submission_id)
      .single()

    const title = submissionData?.title
    const firstName = submissionData?.first_name
    const lastName = submissionData?.last_name
    const greeting = title && lastName
      ? `Sehr ${title === 'Herr' ? 'geehrter' : 'geehrte'} ${lastName}`
      : firstName ? `Hallo ${firstName}` : 'Hallo'


    // --- B. Fetch Benchmark Results for Email Chart ---
    let attachments: Array<{ filename: string; content: Buffer }> = []
    let benchmarkResults: any[] = []

    try {
      console.log('[Email] Fetching benchmark results for email...')

      const { data: results, error: resultsError } = await supabase
        .from('question_benchmark_results')
        .select(`
          question_id,
          achieved_score,
          benchmark_score,
          quiz_questions (
            question_text
          )
        `)
        .eq('submission_id', evaluation.submission_id)
        .order('question_id', { ascending: true })


      if (resultsError) {
        console.error('[Email] Error fetching benchmark results:', resultsError)
      } else {
        benchmarkResults = (results || []).map((item: any) => ({
          question_id: item.question_id,
          achieved_score: item.achieved_score,
          benchmark_score: item.benchmark_score,
          question_name: item.quiz_questions?.question_text || '—'
        }))
      }

      // --- C. Generate Chart Image via QuickChart ---
      const rawData = benchmarkResults || []
      const data = rawData.filter((d: any) => d.benchmark_score > 0 || d.achieved_score > 0)

      if (data.length > 0) {
        // 1. Prepare data arrays
        const labels = data.map((d: any) => {
          // Truncate long labels so they fit on the chart side
          const name = d.question_name || ''
          return name.length > 30 ? name.substring(0, 30) + '...' : name
        })
        const userScores = data.map((d: any) => d.achieved_score)
        const benchmarkScores = data.map((d: any) => d.benchmark_score)

        // 2. Define Chart.js configuration
        const chartConfig = {
          type: 'line',
          data: {
            labels: labels,
            datasets: [
              {
                label: 'IST (Ihr Wert)',
                data: userScores,
                borderColor: '#f97316', // Orange
                backgroundColor: '#f97316',
                pointBackgroundColor: '#f97316',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 6,
                borderWidth: 3,
                fill: false,
              },
              {
                label: 'Potential (Markt)',
                data: benchmarkScores,
                borderColor: '#84cc16', // Green
                backgroundColor: '#84cc16',
                pointBackgroundColor: '#1e293b', // Match background
                pointBorderColor: '#84cc16',
                pointBorderWidth: 2,
                pointRadius: 6,
                borderWidth: 3,
                fill: false,
              },
            ],
          },
          options: {
            indexAxis: 'y', // This rotates the chart to be horizontal
            scales: {
              x: {
                beginAtZero: true,
                grid: {
                  color: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                },
                ticks: {
                  color: '#cbd5e1',
                  font: { size: 12 },
                },
              },
              y: {
                grid: {
                  color: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                },
                ticks: {
                  color: '#cbd5e1',
                  font: { size: 11, weight: 'bold' },
                  autoSkip: false,
                },
              },
            },
            plugins: {
              legend: {
                display: true,
                position: 'top',
                labels: {
                  color: '#cbd5e1',
                  font: { size: 12 },
                  usePointStyle: true,
                },
              },
              title: {
                display: true,
                text: 'Verkaufsattraktivität Analyse',
                color: '#ffffff',
                font: { size: 20, weight: 'bold' },
                padding: { bottom: 20 },
              },
            },
          },
        }

        // 3. Call QuickChart API
        const qcResponse = await fetch('https://quickchart.io/chart', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            backgroundColor: '#1e293b', // Dark Slate background
            width: 800,
            height: 600,
            format: 'png',
            chart: chartConfig,
          }),
        })

        if (!qcResponse.ok) {
          throw new Error(`QuickChart API error: ${qcResponse.statusText}`)
        }

        // 4. Convert response to Buffer
        const arrayBuffer = await qcResponse.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        attachments.push({
          filename: 'verkaufsattraktivitaet-analyse.png',
          content: buffer,
        })
      }
    } catch (err) {
      console.warn('[Email] Failed to generate chart image via QuickChart:', err)
    }

    // --- D. Construct Email & Send ---
    const existingRecs = evaluation.personalized_recommendations || ''
    const customization = body.customization
    const evalTexts = await getEvaluationTexts()

    console.log('[Email] Processing customization:', customization ? 'Yes' : 'No')
    if (customization?.logo) {
      console.log('[Email] Logo size:', (customization.logo as string).length, 'bytes')
    }

    // Extract customization or use defaults
    const emailSubject = customization?.subject || 'Ihre Verkaufsattraktivität Analyse'
    let finalHtml = ''

    // ---------------------------------------------------------
    // CHANGED: Use compiledHtml if available, otherwise generate it
    // ---------------------------------------------------------
    if (customization?.compiledHtml) {
      console.log('[Email] Using pre-compiled HTML from frontend editor')
      finalHtml = customization.compiledHtml
    } else {
      console.log('[Email] Generating email template on server (fallback)...')

      const emailLogo = customization?.logo || null
      const companyName = customization?.companyName || 'FIT4SALE'
      const headerTitle = customization?.headerTitle || 'Verkaufsattraktivität Analyse'
      const headerSubtitle = customization?.headerSubtitle || 'Ihre persönliche Auswertung'
      const customGreeting = customization?.greetingText || greeting
      const bodyIntro = customization?.bodyIntro || `Ihre <strong>FIT4SALE Verkaufsattraktivität Analyse</strong> ist fertig! Anbei finden Sie Ihre detaillierte Auswertung.`
      const closingText = customization?.closingText || 'Bei Fragen stehen wir gerne zur Verfügung.'
      const signatureText = customization?.signatureText || 'Ihr FIT4SALE Team'

      try {
        const emailTemplate = generateEvaluationEmail({
          greeting: customGreeting,
          patientName,
          patientEmail,
          recommendedProgram: evaluation.recommended_program || '',
          intensityLevel: evaluation.intensity_level || '',
          programDuration: evaluation.program_duration || '',
          personalizedRecommendations: existingRecs,
          safetyConcerns: evaluation.safety_concerns || '',
          specialModifications: evaluation.special_modifications || '',
          score: typeof evaluation.readiness_score === 'number' ? evaluation.readiness_score : evaluation.fitness_level_score,
          customization: {
            logo: emailLogo,
            companyName,
            headerTitle,
            headerSubtitle,
            bodyIntro,
            closingText,
            signatureText,
            nextStepsHtml: evalTexts.nextStepsHtml,
            nextStepsText: evalTexts.nextStepsText,
            benchmarkTextHigh: evalTexts.benchmarkTextHigh,
            benchmarkTextMedium: evalTexts.benchmarkTextMedium,
            benchmarkTextLow: evalTexts.benchmarkTextLow,
            scoreThresholdHigh: evalTexts.scoreThresholdHigh,
            scoreThresholdMedium: evalTexts.scoreThresholdMedium,
          }
        })
        finalHtml = emailTemplate.html
      } catch (templateErr) {
        console.error('[Email] Template generation failed:', templateErr)
        return NextResponse.json({ error: 'Failed to generate email template' }, { status: 500 })
      }
    }

    console.log('[Email] Final HTML length:', finalHtml.length, 'bytes')
    console.log('[Email] Attempting to send email via Resend...')

    let emailResult
    try {
      emailResult = await sendResendEmail({
        to: patientEmail,
        subject: emailSubject,
        html: finalHtml, // Use the finalized HTML
        attachments: attachments.length > 0 ? attachments : undefined,
      })
      console.log('[Email] Resend response:', emailResult)
    } catch (sendErr) {
      console.error('[Email] Resend exception:', sendErr)
      return NextResponse.json({ error: 'Failed to send: ' + String(sendErr) }, { status: 500 })
    }

    if (!emailResult.success) {
      await supabase.from('email_audit_logs').insert({
        submission_id: evaluation.submission_id,
        recipient_email: patientEmail,
        email_type: 'full',
        subject: emailSubject,
        sender_email: 'aschwanden@kmu-beratungen.ch',
        status: 'failed',
        admin_notified: true,
      })
      return NextResponse.json({ error: emailResult.error || 'Failed to send' }, { status: 500 })
    }

    await supabase.from('email_audit_logs').insert({
      submission_id: evaluation.submission_id,
      recipient_email: patientEmail,
      email_type: 'full',
      subject: emailSubject,
      sender_email: 'aschwanden@kmu-beratungen.ch',
      status: 'sent',
      admin_notified: true,
    })

    await supabase.from('admin_logs').insert({
      admin_id: adminSession.value,
      action: 'Sent full report email',
      submission_id: evaluation.submission_id,
    })

    return NextResponse.json({ success: true }, { status: 200 })

  } catch (error) {
    console.error('[Email] Internal Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}