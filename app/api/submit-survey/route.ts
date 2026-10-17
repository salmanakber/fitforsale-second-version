import { createServerClient, createClient } from '@/lib/neon-supabase-compat'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { sendResendEmail } from '@/lib/resend'
import {
  getDefaultPartialEvaluationTemplate,
  renderPartialEvaluationEmail,
  type PartialEvaluationEmailTemplate,
} from '@/lib/partial-evaluation-email'
import {
  getEvaluationTexts,
  getRecommendationByScore,
  getProgramByScore,
  getSafetyConcerns,
} from '@/lib/evaluation-texts'
import { getCustomerFromSession } from '@/lib/customer-auth'

// --- Helper Functions ---

async function calculateEvaluation(supabase: any, submissionId: string, answers: any) {
  // Fetch benchmarks for all questions
  const { data: benchmarks } = await supabase
    .from('benchmarks')
    .select('question_id, answer_value, score, category')

  // Calculate total score based on answers and benchmarks
  let totalAchievedScore = 0
  let totalBenchmarkScore = 0
  const questionScores: Record<string, number> = {}
  const questionBreakdown: Array<{
    question_id: string
    benchmark_score: number
    achieved_score: number
    deviation: number
    answer_value: string | string[]
  }> = []
  const categoryScores: Record<string, { total: number; count: number }> = {}

  // First, calculate benchmark scores (max possible score) per question
  const questionBenchmarks: Record<string, number> = {}
  if (benchmarks) {
    for (const benchmark of benchmarks) {
      const qId = benchmark.question_id
      if (!questionBenchmarks[qId] || benchmark.score > questionBenchmarks[qId]) {
        questionBenchmarks[qId] = benchmark.score
      }
    }
  }

  // Process each answer and validate against benchmarks
  for (const [questionId, answer] of Object.entries(answers)) {
    if (questionId === 'participant_email') continue

    const relevantBenchmarks = benchmarks?.filter(
      (b: any) => b.question_id === questionId
    ) || []

    // Log if no benchmarks found for this question (for debugging)
    if (relevantBenchmarks.length === 0) {
      console.warn(`[v0] No benchmarks found for question ${questionId}`)
    }

    // Get benchmark score (max possible for this question)
    const benchmarkScore = questionBenchmarks[questionId] || 0
    totalBenchmarkScore += benchmarkScore

    let achievedScore = 0
    let answerValue: string | string[] = ''
    let matchedBenchmark: any = null

    if (Array.isArray(answer)) {
      // Multiple choice - average the scores
      const scores = answer
        .map((a: string) => {
          const benchmark = relevantBenchmarks.find((b: any) => b.answer_value === a)
          if (benchmark) {
            matchedBenchmark = benchmark
          } else {
            console.warn(`[v0] No benchmark found for answer value "${a}" in question ${questionId}`)
          }
          return benchmark?.score || 0
        })
        .filter((s: number) => s > 0)

      achievedScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
      answerValue = answer
    } else {
      // Single answer
      const benchmark = relevantBenchmarks.find((b: any) => b.answer_value === answer)
      if (benchmark) {
        matchedBenchmark = benchmark
        achievedScore = benchmark.score
      } else {
        console.warn(`[v0] No benchmark found for answer value "${answer}" in question ${questionId}. Available benchmarks:`,
          relevantBenchmarks.map((b: any) => b.answer_value))
        achievedScore = 0
      }
      answerValue = answer as string
    }

    // Calculate deviation (benchmark - achieved)
    const deviation = benchmarkScore - achievedScore

    // Store per-question result
    totalAchievedScore += achievedScore
    questionScores[questionId] = achievedScore

    questionBreakdown.push({
      question_id: questionId,
      benchmark_score: benchmarkScore,
      achieved_score: achievedScore,
      deviation: deviation,
      answer_value: answerValue,
    })

    // Store in database for per-question tracking
    const answerValueForDb = Array.isArray(answerValue)
      ? JSON.stringify(answerValue)
      : (answerValue || '')

    await supabase
      .from('question_benchmark_results')
      .upsert({
        submission_id: submissionId,
        question_id: questionId,
        answer_value: answerValueForDb,
        benchmark_score: benchmarkScore,
        achieved_score: achievedScore,
        deviation: deviation,
        updated_at: new Date().toISOString(),
      })

    // Category/section rollup
    const category = relevantBenchmarks.find((b: any) => b?.category)?.category
    if (category) {
      if (!categoryScores[category]) categoryScores[category] = { total: 0, count: 0 }
      categoryScores[category].total += achievedScore
      categoryScores[category].count += 1
    }
  }

  // Calculate final average score
  const questionCount = Object.keys(questionScores).length
  const finalScore = questionCount > 0 ? Math.round(totalAchievedScore / questionCount) : 0

  // Calculate overall deviation
  const overallDeviation = totalBenchmarkScore - totalAchievedScore

  // Calculate category averages
  const categoryAverages: Record<string, number> = {}
  for (const [cat, agg] of Object.entries(categoryScores)) {
    categoryAverages[cat] = agg.count ? Math.round(agg.total / agg.count) : 0
  }

  // Store evaluation results in cache
  const recommendationText = await generateRecommendations(finalScore)
  const { error: cacheError } = await supabase
    .from('evaluation_results_cache')
    .upsert({
      submission_id: submissionId,
      total_score: finalScore,
      total_benchmark_score: totalBenchmarkScore,
      total_achieved_score: totalAchievedScore,
      overall_deviation: overallDeviation,
      section_scores: { byQuestion: questionScores, byCategory: categoryAverages },
      question_breakdown: questionBreakdown,
      recommendations: recommendationText,
      updated_at: new Date().toISOString(),
    })

  if (cacheError) {
    console.error('[v0] Error caching evaluation:', cacheError)
  }

  return {
    totalScore: finalScore,
    totalBenchmarkScore,
    totalAchievedScore,
    overallDeviation,
    questionScores,
    questionBreakdown,
    categoryScores: categoryAverages,
  }
}

async function generateRecommendations(score: number): Promise<string> {
  const texts = await getEvaluationTexts()
  return getRecommendationByScore(score, texts)
}

function generateGermanGreeting(title: string | null, firstName: string | null, lastName: string | null): string {
  if (title && lastName) {
    const titleText = title === 'Herr' ? 'geehrter' : 'geehrte'
    return `Sehr ${titleText} ${lastName}`
  }
  if (firstName) return `Hallo ${firstName}`
  return 'Hallo'
}

// --- Main API Handler ---

export async function POST(request: NextRequest) {
  try {
    // Customers must be logged in before submitting the quiz
    const customer = await getCustomerFromSession()
    if (!customer) {
      return NextResponse.json(
        {
          error: 'Bitte melden Sie sich an, bevor Sie den Sales-Check absenden.',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 },
      )
    }

    const body = await request.json()
    const participantEmail = (body.participant_email || customer.email || '').toLowerCase().trim()
    const title = body.title || customer.title || null
    const firstName = body.first_name || customer.first_name || null
    const lastName = body.last_name || customer.last_name || null
    const answers = body.answers || body

    const participantName = firstName && lastName
      ? `${firstName} ${lastName}`.trim()
      : body.participant_name || customer.full_name || null

    console.log(body)

    if (!participantEmail || !answers || Object.keys(answers).length === 0) {
      return NextResponse.json({ error: 'Email and answers are required' }, { status: 400 })
    }

    // Keep submission email aligned with the authenticated account
    if (participantEmail !== customer.email.toLowerCase()) {
      return NextResponse.json(
        {
          error:
            'Die E-Mail muss mit Ihrem Konto übereinstimmen. Bitte verwenden Sie die E-Mail Ihres Kontos.',
        },
        { status: 400 },
      )
    }

    // Create Supabase client
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet: any[]) {
            try {
              cookiesToSet.forEach(({ name, value, options }: any) => {
                cookieStore.set(name, value, options)
              })
            } catch (error) {
              console.error('[v0] Error setting cookies:', error)
            }
          },
        },
      }
    )

    // Check for existing submission to prevent duplicates
    const { data: existingSubmission } = await supabase
      .from('quiz_submissions')
      .select('id, submitted_at')
      .eq('participant_email', participantEmail)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (existingSubmission?.id) {
      return NextResponse.json({ error: 'A submission with this email already exists' }, { status: 409 })
    }

    // Insert new submission linked to customer account
    const { data: submission, error: submissionError } = await supabase
      .from('quiz_submissions')
      .insert({
        customer_id: customer.id,
        patient_name: participantName || null,
        patient_email: participantEmail,
        participant_email: participantEmail,
        title: title,
        first_name: firstName,
        last_name: lastName,
        answers: answers,
        submitted_at: new Date().toISOString(),
        partial_evaluation_sent: false,
        full_evaluation_pending: true,
      })
      .select()

    if (submissionError) {
      console.error('[v0] Database error:', submissionError)
      return NextResponse.json({ error: 'Failed to submit survey' }, { status: 500 })
    }

    const submissionId = submission?.[0]?.id
    if (!submissionId) {
      return NextResponse.json({ error: 'Failed to get submission ID' }, { status: 500 })
    }

    // Calculate evaluation
    const evaluation = await calculateEvaluation(supabase, submissionId, answers)

    // --- Send Partial Report Email ---
    try {
      // Load cached evaluation details
      const { data: cached } = await supabase
        .from('evaluation_results_cache')
        .select('total_score, section_scores, recommendations')
        .eq('submission_id', submissionId)
        .single()

      const totalScore = cached?.total_score ?? evaluation.totalScore
      const byCategory = (cached?.section_scores as any)?.byCategory as Record<string, number> | undefined
      const recommendationText = cached?.recommendations as string | undefined

      // Load template from admin_settings (fallback to defaults)
      const defaults = getDefaultPartialEvaluationTemplate()
      const { data: settings } = await supabase
        .from('admin_settings')
        .select(
          `
          partial_email_enabled,
          partial_email_subject,
          partial_email_preheader,
          partial_email_logo_url,
          partial_email_company_name,
          partial_email_primary_color,
          partial_email_header_title,
          partial_email_header_subtitle,
          partial_email_greeting,
          partial_email_body_intro,
          partial_email_body_content,
          partial_email_closing_text,
          partial_email_signature
        `
        )
        .single()

      const template: PartialEvaluationEmailTemplate = {
        enabled: settings?.partial_email_enabled ?? defaults.enabled,
        subject: settings?.partial_email_subject ?? defaults.subject,
        preheader: settings?.partial_email_preheader ?? defaults.preheader,
        logoUrl: settings?.partial_email_logo_url ?? defaults.logoUrl,
        companyName: settings?.partial_email_company_name ?? defaults.companyName,
        primaryColor: settings?.partial_email_primary_color ?? defaults.primaryColor,
        headerTitle: settings?.partial_email_header_title ?? defaults.headerTitle,
        headerSubtitle: settings?.partial_email_header_subtitle ?? defaults.headerSubtitle,
        greeting: settings?.partial_email_greeting ?? defaults.greeting,
        bodyIntro: settings?.partial_email_body_intro ?? defaults.bodyIntro,
        bodyContent: settings?.partial_email_body_content ?? defaults.bodyContent,
        closingText: settings?.partial_email_closing_text ?? defaults.closingText,
        signature: settings?.partial_email_signature ?? defaults.signature,
      }

      if (!template.enabled) {
        console.log('[v0] Partial evaluation email disabled by admin settings. Creating and sending full evaluation automatically.')

        // Automatically create full evaluation and send it
        try {
          // Get customizable evaluation texts from admin settings
          const evalTexts = await getEvaluationTexts()

          // Derive evaluation fields from score and recommendations using admin settings
          const fitnessLevelScore = totalScore
          const readinessScore = totalScore

          // Determine program based on score using admin settings
          const programData = getProgramByScore(totalScore, evalTexts)
          const recommendedProgram = programData.program
          const intensityLevel = programData.intensity
          const programDuration = programData.duration

          const safetyConcerns = getSafetyConcerns(totalScore, evalTexts)
          const specialModifications = ''
          const personalizedRecommendations = await generateRecommendations(totalScore)

          // Create evaluation record linked to customer
          const { data: evaluationData, error: evalError } = await supabase
            .from('evaluation_results')
            .insert({
              submission_id: submissionId,
              customer_id: customer.id,
              fitness_level_score: fitnessLevelScore,
              readiness_score: readinessScore,
              recommended_program: recommendedProgram,
              safety_concerns: safetyConcerns,
              personalized_recommendations: personalizedRecommendations,
              program_duration: programDuration,
              intensity_level: intensityLevel,
              special_modifications: specialModifications,
              evaluation_completed_at: new Date().toISOString(),
            })
            .select()
            .single()

          if (evalError) {
            console.error('[v0] Error creating automatic evaluation:', evalError)
          } else if (evaluationData) {
            // Generate chart image (same as manual full evaluation email)
            let attachments: Array<{ filename: string; content: Buffer }> = []

            try {
              // Fetch benchmark results for chart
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
                .eq('submission_id', submissionId)
                .order('question_id', { ascending: true })

              if (!resultsError && results && results.length > 0) {
                const benchmarkResults = results.map((item: any) => ({
                  question_id: item.question_id,
                  achieved_score: item.achieved_score,
                  benchmark_score: item.benchmark_score,
                  question_name: item.quiz_questions?.question_text || '—'
                }))

                const data = benchmarkResults.filter((d: any) => d.benchmark_score > 0 || d.achieved_score > 0)

                if (data.length > 0) {
                  // Prepare chart data
                  const labels = data.map((d: any) => {
                    const name = d.question_name || ''
                    return name.length > 30 ? name.substring(0, 30) + '...' : name
                  })
                  const userScores = data.map((d: any) => d.achieved_score)
                  const benchmarkScores = data.map((d: any) => d.benchmark_score)

                  // Chart.js configuration
                  const chartConfig = {
                    type: 'line',
                    data: {
                      labels: labels,
                      datasets: [
                        {
                          label: 'IST (Ihr Wert)',
                          data: userScores,
                          borderColor: '#f97316',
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
                          borderColor: '#84cc16',
                          backgroundColor: '#84cc16',
                          pointBackgroundColor: '#1e293b',
                          pointBorderColor: '#84cc16',
                          pointBorderWidth: 2,
                          pointRadius: 6,
                          borderWidth: 3,
                          fill: false,
                        },
                      ],
                    },
                    options: {
                      indexAxis: 'y',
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

                  // Generate chart via QuickChart API
                  const qcResponse = await fetch('https://quickchart.io/chart', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                      backgroundColor: '#1e293b',
                      width: 800,
                      height: 600,
                      format: 'png',
                      chart: chartConfig,
                    }),
                  })

                  if (qcResponse.ok) {
                    const arrayBuffer = await qcResponse.arrayBuffer()
                    const buffer = Buffer.from(arrayBuffer)
                    attachments.push({
                      filename: 'verkaufsattraktivitaet-analyse.png',
                      content: buffer,
                    })
                    console.log('[v0] Chart image generated successfully for automatic evaluation')
                  }
                }
              }
            } catch (chartError) {
              console.warn('[v0] Failed to generate chart for automatic evaluation:', chartError)
            }

            // Send full evaluation email using the existing email service
            const { generateEvaluationEmail } = await import('@/lib/email-service')

            const emailData = {
              patientName: participantName || 'Teilnehmer/in',
              patientEmail: participantEmail,
              recommendedProgram,
              intensityLevel,
              programDuration,
              personalizedRecommendations,
              safetyConcerns,
              specialModifications,
              score: totalScore,
              customization: {
                nextStepsHtml: evalTexts.nextStepsHtml,
                nextStepsText: evalTexts.nextStepsText,
                benchmarkTextHigh: evalTexts.benchmarkTextHigh,
                benchmarkTextMedium: evalTexts.benchmarkTextMedium,
                benchmarkTextLow: evalTexts.benchmarkTextLow,
                scoreThresholdHigh: evalTexts.scoreThresholdHigh,
                scoreThresholdMedium: evalTexts.scoreThresholdMedium,
              }
            }

            const emailTemplate = generateEvaluationEmail(emailData)

            const emailResult = await sendResendEmail({
              to: participantEmail,
              subject: emailTemplate.subject,
              html: emailTemplate.html,
              attachments: attachments.length > 0 ? attachments : undefined,
            })

            if (emailResult.success) {
              await supabase
                .from('quiz_submissions')
                .update({
                  partial_evaluation_sent: false,
                  full_evaluation_pending: false,
                  full_evaluation_approved: true
                })
                .eq('id', submissionId)

              await supabase.from('admin_logs').insert({
                admin_id: null,
                action: `Automatic full evaluation created and sent to participant (${participantEmail})`,
                submission_id: submissionId,
              })

              await supabase.from('email_audit_logs').insert({
                submission_id: submissionId,
                recipient_email: participantEmail,
                email_type: 'full',
                subject: emailTemplate.subject,
                sender_email: 'aschwanden@kmu-beratungen.ch',
                status: 'sent',
                admin_notified: true,
              })

              console.log('[v0] Automatic full evaluation created and sent successfully')
            } else {
              console.error('[v0] Failed to send automatic full evaluation email:', emailResult.error)

              await supabase.from('email_audit_logs').insert({
                submission_id: submissionId,
                recipient_email: participantEmail,
                email_type: 'full',
                subject: emailTemplate.subject,
                sender_email: 'aschwanden@kmu-beratungen.ch',
                status: 'failed',
                admin_notified: true,
              })
            }
          }
        } catch (autoEvalError) {
          console.error('[v0] Error in automatic full evaluation:', autoEvalError)
        }
      } else {
        const rendered = renderPartialEvaluationEmail({
          template,
          dynamic: {
            submissionId,
            participantEmail,
            title,
            firstName,
            lastName,
            participantName,
            greetingComputed: generateGermanGreeting(title, firstName, lastName),
            totalScore,
            recommendationText,
            byCategory: byCategory || null,
          },
        })

        const emailResult = await sendResendEmail({
          to: participantEmail,
          subject: rendered.subject,
          html: rendered.html,
        })

        console.log("Email results is here: ", emailResult);

        if (emailResult.success) {
          await supabase
            .from('quiz_submissions')
            .update({ partial_evaluation_sent: true })
            .eq('id', submissionId)

          await supabase.from('admin_logs').insert({
            admin_id: null,
            action: `Partial report email sent to participant (${participantEmail})`,
            submission_id: submissionId,
          })
        } else {
          console.error('[v0] Failed to send partial email:', emailResult.error)

          await supabase.from('admin_logs').insert({
            admin_id: null,
            action: `Fehler beim Versand der vorläufigen Auswertung (${participantEmail})`,
            submission_id: submissionId,
          })
        }

        // Audit log always happens
        await supabase.from('email_audit_logs').insert({
          submission_id: submissionId,
          recipient_email: participantEmail,
          email_type: 'partial',
          subject: rendered.subject,
          sender_email: 'aschwanden@kmu-beratungen.ch',
          status: emailResult.success ? 'sent' : 'failed',
          admin_notified: true,
        })
      }

    } catch (emailError) {
      console.error('[v0] Error sending partial email:', emailError)
    }

    // --- Send Confirmation Email (Simplified) ---
    try {
      // Check if partial email is enabled to adjust confirmation message
      const { data: emailSettings } = await supabase
        .from('admin_settings')
        .select('partial_email_enabled')
        .maybeSingle()

      const isPartialEmailEnabled = emailSettings?.partial_email_enabled ?? true
      const emailMessage = isPartialEmailEnabled
        ? 'Sie erhalten eine <strong>vorläufige Auswertung</strong> automatisch per E-Mail.'
        : 'Sie erhalten eine <strong>vollständige Auswertung</strong> automatisch per E-Mail.'

      const confirmationSubject = 'Fit4Sale – Sales-Check eingereicht'
      const confirmationHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background-color: #0B1120; color: white; padding: 20px; text-align: center; border-radius: 8px; }
              .content { padding: 20px 0; }
              .footer { color: #666; font-size: 12px; margin-top: 20px; border-top: 1px solid #ddd; padding-top: 10px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Fit4Sale – Eingabe erhalten</h1>
              </div>
              <div class="content">
                <p>${generateGermanGreeting(title, firstName, lastName)},</p>
                <p>vielen Dank für Ihre Teilnahme am Fit4Sale Sales-Check.</p>
                <p><strong>Ihre Eingabenummer:</strong> ${submissionId}</p>
                <p>${emailMessage}</p>
                <p>Freundliche Grüße<br>KMU-Beratungen</p>
              </div>
              <div class="footer">
                <p>Dies ist eine automatisierte Nachricht.</p>
              </div>
            </div>
          </body>
        </html>
      `

      const confResult = await sendResendEmail({
        to: participantEmail,
        subject: confirmationSubject,
        html: confirmationHtml,
      })

      await supabase.from('email_audit_logs').insert({
        submission_id: submissionId,
        recipient_email: participantEmail,
        email_type: 'confirmation',
        subject: confirmationSubject,
        sender_email: 'aschwanden@kmu-beratungen.ch',
        status: confResult.success ? 'sent' : 'failed',
        admin_notified: true,
      })
    } catch (emailError) {
      console.error('[v0] Error sending confirmation email:', emailError)
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Eingabe erfolgreich. Vorläufige Auswertung wurde per E-Mail versendet.',
        submissionId,
        email: participantEmail,
        evaluation,
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('[v0] Error processing survey:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
