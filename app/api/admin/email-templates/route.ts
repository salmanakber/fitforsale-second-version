import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, createClient } from '@/lib/neon-supabase-compat'
import { getDefaultPartialEvaluationTemplate } from '../../../../lib/partial-evaluation-email'

async function getSupabaseClient() {
  const cookieStore = await cookies()
  return createServerClient(
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
      },
    }
  )
}

async function requireAdminSession() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('admin_session')?.value
    if (!token) return null
    return JSON.parse(Buffer.from(token, 'base64').toString('utf-8'))
  } catch (err) {
    console.error('[Email Templates] Auth error:', err)
    return null
  }
}

export async function GET() {
  try {
    const session = await requireAdminSession()
    if (!session?.adminId) {
      console.error('[Email Templates] GET: Unauthorized - no session')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = await getSupabaseClient()
    const { data, error } = await supabase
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
        partial_email_signature,
        updated_at
      `
      )
      .maybeSingle()

    if (error) {
      console.error('[Email Templates] GET Supabase error:', error)
      // Fall through to return defaults
    }

    if (!data || error) {
      console.log('[Email Templates] GET: No data found, returning defaults')
      const d = getDefaultPartialEvaluationTemplate()
      const defaultEvaluationTexts = {
        recommendationHigh: 'Sehr gute Verkaufs-Readiness: Sie sind gut positioniert – nächste Optimierungen bringen schnell messbare Effekte.',
        recommendationMediumHigh: 'Gute Verkaufs-Readiness: Solide Basis – mit gezielten Anpassungen lässt sich der Abschluss- und Lead-Flow verbessern.',
        recommendationMedium: 'Mittlere Verkaufs-Readiness: Es gibt klare Hebel – strukturierte Maßnahmen erhöhen Conversion und Konsistenz.',
        recommendationLow: 'Niedrige Verkaufs-Readiness: Wir empfehlen, die Grundlagen (Angebot, Zielgruppe, Prozess) zuerst sauber zu definieren.',
        programPremium: 'Premium Verkaufsstrategie',
        programOptimized: 'Optimierte Verkaufsstrategie',
        programBasic: 'Grundlegende Verkaufsstrategie',
        programFoundation: 'Basis Verkaufsstrategie',
        intensityHigh: 'Hoch',
        intensityModerate: 'Moderat',
        intensityLowModerate: 'Niedrig-Moderat',
        intensityLow: 'Niedrig',
        duration16Weeks: '16 Wochen',
        duration12Weeks: '12 Wochen',
        duration8Weeks: '8 Wochen',
        safetyConcernsLow: 'Empfehlung: Grundlagen zuerst definieren (Angebot, Zielgruppe, Prozess)',
        benchmarkTextHigh: 'Die Grafik zeigt, wo Sie bereits stark sind – und wo sich mit kleinen Optimierungen schnell zusätzlicher Impact erzielen lässt.',
        benchmarkTextMedium: 'Die Grafik zeigt Ihren aktuellen Status (IST) im Vergleich zum Marktstandard (Potential). Nutzen Sie die Abstände (Delta) als Priorisierung für die nächsten Hebel.',
        benchmarkTextLow: 'Die Grafik hilft Ihnen, die größten Lücken (Delta) zum Marktstandard zu erkennen. Starten Sie mit den 1–2 Bereichen mit dem größten Abstand.',
        nextStepsHtml:
          '<li>Überprüfen Sie die grafische Analyse in der Anlage</li>' +
          '<li>Priorisieren Sie 1-2 Hebel mit dem größten Effekt</li>' +
          '<li>Setzen Sie die Empfehlungen um und messen Sie die Wirkung</li>' +
          '<li>Bei Rückfragen: Kontaktieren Sie unser Team</li>',
        nextStepsText:
          '1. Überprüfen Sie die grafische Analyse in der Anlage\n' +
          '2. Priorisieren Sie 1-2 Hebel mit dem größten Effekt\n' +
          '3. Setzen Sie die Empfehlungen um und messen Sie die Wirkung\n' +
          '4. Bei Rückfragen: Kontaktieren Sie unser Team',
        scoreThresholdHigh: 80,
        scoreThresholdMediumHigh: 60,
        scoreThresholdMedium: 40,
      }
      return NextResponse.json({
        partial: {
          enabled: d.enabled,
          subject: d.subject,
          preheader: d.preheader,
          logoUrl: d.logoUrl,
          companyName: d.companyName,
          primaryColor: d.primaryColor,
          headerTitle: d.headerTitle,
          headerSubtitle: d.headerSubtitle,
          greeting: d.greeting,
          bodyIntro: d.bodyIntro,
          bodyContent: d.bodyContent,
          closingText: d.closingText,
          signature: d.signature,
        },
        evaluation: defaultEvaluationTexts,
        updatedAt: new Date().toISOString(),
      })
    }

    const defaults = getDefaultPartialEvaluationTemplate()

    // Default evaluation texts
    const defaultEvaluationTexts = {
      recommendationHigh: 'Sehr gute Verkaufs-Readiness: Sie sind gut positioniert – nächste Optimierungen bringen schnell messbare Effekte.',
      recommendationMediumHigh: 'Gute Verkaufs-Readiness: Solide Basis – mit gezielten Anpassungen lässt sich der Abschluss- und Lead-Flow verbessern.',
      recommendationMedium: 'Mittlere Verkaufs-Readiness: Es gibt klare Hebel – strukturierte Maßnahmen erhöhen Conversion und Konsistenz.',
      recommendationLow: 'Niedrige Verkaufs-Readiness: Wir empfehlen, die Grundlagen (Angebot, Zielgruppe, Prozess) zuerst sauber zu definieren.',
      programPremium: 'Premium Verkaufsstrategie',
      programOptimized: 'Optimierte Verkaufsstrategie',
      programBasic: 'Grundlegende Verkaufsstrategie',
      programFoundation: 'Basis Verkaufsstrategie',
      intensityHigh: 'Hoch',
      intensityModerate: 'Moderat',
      intensityLowModerate: 'Niedrig-Moderat',
      intensityLow: 'Niedrig',
      duration16Weeks: '16 Wochen',
      duration12Weeks: '12 Wochen',
      duration8Weeks: '8 Wochen',
      safetyConcernsLow: 'Empfehlung: Grundlagen zuerst definieren (Angebot, Zielgruppe, Prozess)',
      benchmarkTextHigh: 'Die Grafik zeigt, wo Sie bereits stark sind – und wo sich mit kleinen Optimierungen schnell zusätzlicher Impact erzielen lässt.',
      benchmarkTextMedium: 'Die Grafik zeigt Ihren aktuellen Status (IST) im Vergleich zum Marktstandard (Potential). Nutzen Sie die Abstände (Delta) als Priorisierung für die nächsten Hebel.',
      benchmarkTextLow: 'Die Grafik hilft Ihnen, die größten Lücken (Delta) zum Marktstandard zu erkennen. Starten Sie mit den 1–2 Bereichen mit dem größten Abstand.',
      nextStepsHtml:
        '<li>Überprüfen Sie die grafische Analyse in der Anlage</li>' +
        '<li>Priorisieren Sie 1-2 Hebel mit dem größten Effekt</li>' +
        '<li>Setzen Sie die Empfehlungen um und messen Sie die Wirkung</li>' +
        '<li>Bei Rückfragen: Kontaktieren Sie unser Team</li>',
      nextStepsText:
        '1. Überprüfen Sie die grafische Analyse in der Anlage\n' +
        '2. Priorisieren Sie 1-2 Hebel mit dem größten Effekt\n' +
        '3. Setzen Sie die Empfehlungen um und messen Sie die Wirkung\n' +
        '4. Bei Rückfragen: Kontaktieren Sie unser Team',
      scoreThresholdHigh: 80,
      scoreThresholdMediumHigh: 60,
      scoreThresholdMedium: 40,
    }

    return NextResponse.json({
      partial: {
        enabled: data.partial_email_enabled ?? defaults.enabled,
        subject: data.partial_email_subject ?? defaults.subject,
        preheader: data.partial_email_preheader ?? defaults.preheader,
        logoUrl: data.partial_email_logo_url ?? defaults.logoUrl,
        companyName: data.partial_email_company_name ?? defaults.companyName,
        primaryColor: data.partial_email_primary_color ?? defaults.primaryColor,
        headerTitle: data.partial_email_header_title ?? defaults.headerTitle,
        headerSubtitle: data.partial_email_header_subtitle ?? defaults.headerSubtitle,
        greeting: data.partial_email_greeting ?? defaults.greeting,
        bodyIntro: data.partial_email_body_intro ?? defaults.bodyIntro,
        bodyContent: data.partial_email_body_content ?? defaults.bodyContent,
        closingText: data.partial_email_closing_text ?? defaults.closingText,
        signature: data.partial_email_signature ?? defaults.signature,
      },
      evaluation: {
        recommendationHigh: data.evaluation_recommendation_high ?? defaultEvaluationTexts.recommendationHigh,
        recommendationMediumHigh: data.evaluation_recommendation_medium_high ?? defaultEvaluationTexts.recommendationMediumHigh,
        recommendationMedium: data.evaluation_recommendation_medium ?? defaultEvaluationTexts.recommendationMedium,
        recommendationLow: data.evaluation_recommendation_low ?? defaultEvaluationTexts.recommendationLow,
        programPremium: data.evaluation_program_premium ?? defaultEvaluationTexts.programPremium,
        programOptimized: data.evaluation_program_optimized ?? defaultEvaluationTexts.programOptimized,
        programBasic: data.evaluation_program_basic ?? defaultEvaluationTexts.programBasic,
        programFoundation: data.evaluation_program_foundation ?? defaultEvaluationTexts.programFoundation,
        intensityHigh: data.evaluation_intensity_high ?? defaultEvaluationTexts.intensityHigh,
        intensityModerate: data.evaluation_intensity_moderate ?? defaultEvaluationTexts.intensityModerate,
        intensityLowModerate: data.evaluation_intensity_low_moderate ?? defaultEvaluationTexts.intensityLowModerate,
        intensityLow: data.evaluation_intensity_low ?? defaultEvaluationTexts.intensityLow,
        duration16Weeks: data.evaluation_duration_16_weeks ?? defaultEvaluationTexts.duration16Weeks,
        duration12Weeks: data.evaluation_duration_12_weeks ?? defaultEvaluationTexts.duration12Weeks,
        duration8Weeks: data.evaluation_duration_8_weeks ?? defaultEvaluationTexts.duration8Weeks,
        safetyConcernsLow: data.evaluation_safety_concerns_low ?? defaultEvaluationTexts.safetyConcernsLow,
        benchmarkTextHigh: data.evaluation_benchmark_text_high ?? defaultEvaluationTexts.benchmarkTextHigh,
        benchmarkTextMedium: data.evaluation_benchmark_text_medium ?? defaultEvaluationTexts.benchmarkTextMedium,
        benchmarkTextLow: data.evaluation_benchmark_text_low ?? defaultEvaluationTexts.benchmarkTextLow,
        nextStepsHtml: data.evaluation_next_steps_html ?? defaultEvaluationTexts.nextStepsHtml,
        nextStepsText: data.evaluation_next_steps_text ?? defaultEvaluationTexts.nextStepsText,
        scoreThresholdHigh: data.evaluation_score_threshold_high ?? defaultEvaluationTexts.scoreThresholdHigh,
        scoreThresholdMediumHigh: data.evaluation_score_threshold_medium_high ?? defaultEvaluationTexts.scoreThresholdMediumHigh,
        scoreThresholdMedium: data.evaluation_score_threshold_medium ?? defaultEvaluationTexts.scoreThresholdMedium,
      },
      updatedAt: data.updated_at ?? new Date().toISOString(),
    })
  } catch (err) {
    console.error('[Email Templates] GET error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireAdminSession()
    if (!session?.adminId) {
      console.error('[Email Templates] PUT: Unauthorized - no session')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = await getSupabaseClient()
    const body = await req.json()
    const partial = body?.partial || {}
    const evaluation = body?.evaluation || {}

    // If only enabled is provided (toggle), only update that field
    const isToggleOnly = Object.keys(partial).length === 1 && 'enabled' in partial && Object.keys(evaluation).length === 0

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (isToggleOnly) {
      // Only update enabled field when toggling
      updateData.partial_email_enabled = Boolean(partial.enabled)
    } else {
      // Update partial email fields when saving full template
      if (Object.keys(partial).length > 0) {
        updateData.partial_email_enabled = Boolean(partial.enabled)
        updateData.partial_email_subject = String(partial.subject || '')
        updateData.partial_email_preheader = String(partial.preheader || '')
        updateData.partial_email_logo_url = partial.logoUrl ? String(partial.logoUrl) : null
        updateData.partial_email_company_name = String(partial.companyName || '')
        updateData.partial_email_primary_color = String(partial.primaryColor || '')
        updateData.partial_email_header_title = String(partial.headerTitle || '')
        updateData.partial_email_header_subtitle = String(partial.headerSubtitle || '')
        updateData.partial_email_greeting = String(partial.greeting || '')
        updateData.partial_email_body_intro = String(partial.bodyIntro || '')
        updateData.partial_email_body_content = String(partial.bodyContent || '')
        updateData.partial_email_closing_text = String(partial.closingText || '')
        updateData.partial_email_signature = String(partial.signature || '')
      }

      // Update evaluation text fields
      if (Object.keys(evaluation).length > 0) {
        if ('recommendationHigh' in evaluation) updateData.evaluation_recommendation_high = String(evaluation.recommendationHigh || '')
        if ('recommendationMediumHigh' in evaluation) updateData.evaluation_recommendation_medium_high = String(evaluation.recommendationMediumHigh || '')
        if ('recommendationMedium' in evaluation) updateData.evaluation_recommendation_medium = String(evaluation.recommendationMedium || '')
        if ('recommendationLow' in evaluation) updateData.evaluation_recommendation_low = String(evaluation.recommendationLow || '')
        if ('programPremium' in evaluation) updateData.evaluation_program_premium = String(evaluation.programPremium || '')
        if ('programOptimized' in evaluation) updateData.evaluation_program_optimized = String(evaluation.programOptimized || '')
        if ('programBasic' in evaluation) updateData.evaluation_program_basic = String(evaluation.programBasic || '')
        if ('programFoundation' in evaluation) updateData.evaluation_program_foundation = String(evaluation.programFoundation || '')
        if ('intensityHigh' in evaluation) updateData.evaluation_intensity_high = String(evaluation.intensityHigh || '')
        if ('intensityModerate' in evaluation) updateData.evaluation_intensity_moderate = String(evaluation.intensityModerate || '')
        if ('intensityLowModerate' in evaluation) updateData.evaluation_intensity_low_moderate = String(evaluation.intensityLowModerate || '')
        if ('intensityLow' in evaluation) updateData.evaluation_intensity_low = String(evaluation.intensityLow || '')
        if ('duration16Weeks' in evaluation) updateData.evaluation_duration_16_weeks = String(evaluation.duration16Weeks || '')
        if ('duration12Weeks' in evaluation) updateData.evaluation_duration_12_weeks = String(evaluation.duration12Weeks || '')
        if ('duration8Weeks' in evaluation) updateData.evaluation_duration_8_weeks = String(evaluation.duration8Weeks || '')
        if ('safetyConcernsLow' in evaluation) updateData.evaluation_safety_concerns_low = String(evaluation.safetyConcernsLow || '')
        if ('benchmarkTextHigh' in evaluation) updateData.evaluation_benchmark_text_high = String(evaluation.benchmarkTextHigh || '')
        if ('benchmarkTextMedium' in evaluation) updateData.evaluation_benchmark_text_medium = String(evaluation.benchmarkTextMedium || '')
        if ('benchmarkTextLow' in evaluation) updateData.evaluation_benchmark_text_low = String(evaluation.benchmarkTextLow || '')
        if ('nextStepsHtml' in evaluation) updateData.evaluation_next_steps_html = String(evaluation.nextStepsHtml || '')
        if ('nextStepsText' in evaluation) updateData.evaluation_next_steps_text = String(evaluation.nextStepsText || '')
        if ('scoreThresholdHigh' in evaluation) updateData.evaluation_score_threshold_high = Number(evaluation.scoreThresholdHigh) || 80
        if ('scoreThresholdMediumHigh' in evaluation) updateData.evaluation_score_threshold_medium_high = Number(evaluation.scoreThresholdMediumHigh) || 60
        if ('scoreThresholdMedium' in evaluation) updateData.evaluation_score_threshold_medium = Number(evaluation.scoreThresholdMedium) || 40
      }
    }

    // Get current settings first (same pattern as /api/admin/settings)
    const { data: currentSettings, error: fetchError } = await supabase
      .from('admin_settings')
      .select('id')
      .maybeSingle()

    if (fetchError) {
      console.error('[Email Templates] PUT: Error fetching current settings:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch current settings' },
        { status: 500 }
      )
    }

    if (!currentSettings?.id) {
      console.log('[Email Templates] PUT: No existing settings found, attempting insert')
      // Include admin_id, setting_key, and setting_value when inserting (required by table schema)
      // The table has both old key-value structure and new direct columns
      const insertData = {
        ...updateData,
        admin_id: session.adminId,
        setting_key: 'email_template_partial', // Placeholder key for the old key-value structure
        setting_value: 'partial_evaluation_email', // Placeholder value
      }
      const { data: inserted, error: insertError } = await supabase
        .from('admin_settings')
        .insert(insertData)
        .select()
        .single()

      if (insertError) {
        console.error('[Email Templates] PUT: Insert error:', insertError)
        return NextResponse.json(
          { error: 'Failed to save template settings: ' + insertError.message },
          { status: 500 }
        )
      }

      return NextResponse.json({ success: true, data: inserted })
    }

    const { data, error } = await supabase
      .from('admin_settings')
      .update(updateData)
      .eq('id', currentSettings.id)
      .select()
      .single()

    if (error) {
      console.error('[Email Templates] PUT: Update error:', error)
      return NextResponse.json(
        { error: 'Failed to update template settings: ' + error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data })
  } catch (err) {
    console.error('[Email Templates] PUT error:', err)
    return NextResponse.json(
      { error: 'Internal server error: ' + String(err) },
      { status: 500 }
    )
  }
}

