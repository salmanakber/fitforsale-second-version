import { createServerClient, createClient } from '@/lib/neon-supabase-compat'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { sendResendEmail } from '@/lib/resend'
import {
  getDefaultPartialEvaluationTemplate,
  renderPartialEvaluationEmail,
  type PartialEvaluationEmailTemplate,
} from '@/lib/partial-evaluation-email'

export async function POST(request: NextRequest) {
  try {
    const { submissionId, participantEmail, score } = await request.json()

    if (!submissionId || !participantEmail || score === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Load cached evaluation details for richer email content (category breakdown + recommendation)
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: cached } = await supabase
      .from('evaluation_results_cache')
      .select('total_score, section_scores, recommendations')
      .eq('submission_id', submissionId)
      .single()

    // Fetch submission to get user info for proper greeting
    const { data: submissionData } = await supabase
      .from('quiz_submissions')
      .select('title, first_name, last_name')
      .eq('id', submissionId)
      .single()

    const totalScore = cached?.total_score ?? score
    const byCategory = (cached?.section_scores as any)?.byCategory as Record<string, number> | undefined
    const recommendationText = cached?.recommendations as string | undefined

    // Generate proper German greeting
    const title = submissionData?.title || null
    const firstName = submissionData?.first_name || null
    const lastName = submissionData?.last_name || null
    const greeting = title && lastName
      ? `Sehr ${title === 'Herr' ? 'geehrter' : 'geehrte'} ${lastName}`
      : firstName
        ? `Hallo ${firstName}`
        : 'Hallo'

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
      return NextResponse.json({ error: 'Partial email disabled in settings' }, { status: 400 })
    }

    const rendered = renderPartialEvaluationEmail({
      template,
      dynamic: {
        submissionId,
        participantEmail,
        title,
        firstName,
        lastName,
        participantName: null,
        greetingComputed: greeting,
        totalScore,
        recommendationText,
        byCategory: byCategory || null,
      },
    })

    // Send the email (participant)
    const emailResult = await sendResendEmail({
      to: participantEmail,
      subject: rendered.subject,
      html: rendered.html,
    })

    if (!emailResult.success) {
      console.error('[v0] Failed to send partial evaluation email:', emailResult.error)
      // audit failed attempt as well (so dashboard shows it)
      await supabase.from('email_audit_logs').insert({
        submission_id: submissionId,
        recipient_email: participantEmail,
        email_type: 'partial',
        subject: rendered.subject,
        sender_email: 'aschwanden@kmu-beratungen.ch',
        status: 'failed',
        admin_notified: true,
      })

      return NextResponse.json({ error: emailResult.error || 'Failed to send email' }, { status: 500 })
    }

    // Update submission status
    await supabase
      .from('quiz_submissions')
      .update({ partial_evaluation_sent: true })
      .eq('id', submissionId)

    // Log email in audit
    await supabase.from('email_audit_logs').insert({
      submission_id: submissionId,
      recipient_email: participantEmail,
      email_type: 'partial',
      subject: rendered.subject,
      sender_email: 'aschwanden@kmu-beratungen.ch',
      status: 'sent',
      admin_notified: true,
    })

    // Admin log entry (notification trail)
    await supabase.from('admin_logs').insert({
      admin_id: null,
      action: `Vorläufige Auswertung per E-Mail versendet (${participantEmail})`,
      submission_id: submissionId,
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Partial evaluation email sent successfully',
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('[v0] Error sending partial evaluation email:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
