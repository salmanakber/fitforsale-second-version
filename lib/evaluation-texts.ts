import { createServerClient, createClient } from '@/lib/neon-supabase-compat'

function getSupabase() {
  return createClient(
    { auth: { persistSession: false } },
  )
}

export interface EvaluationTexts {
  recommendationHigh: string
  recommendationMediumHigh: string
  recommendationMedium: string
  recommendationLow: string
  programPremium: string
  programOptimized: string
  programBasic: string
  programFoundation: string
  intensityHigh: string
  intensityModerate: string
  intensityLowModerate: string
  intensityLow: string
  duration16Weeks: string
  duration12Weeks: string
  duration8Weeks: string
  safetyConcernsLow: string
  benchmarkTextHigh: string
  benchmarkTextMedium: string
  benchmarkTextLow: string
  nextStepsHtml: string
  nextStepsText: string
  scoreThresholdHigh: number
  scoreThresholdMediumHigh: number
  scoreThresholdMedium: number
}

const defaultEvaluationTexts: EvaluationTexts = {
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

export async function getEvaluationTexts(): Promise<EvaluationTexts> {
  try {
    const { data, error } = await getSupabase()
      .from('admin_settings')
      .select(
        `
        evaluation_recommendation_high,
        evaluation_recommendation_medium_high,
        evaluation_recommendation_medium,
        evaluation_recommendation_low,
        evaluation_program_premium,
        evaluation_program_optimized,
        evaluation_program_basic,
        evaluation_program_foundation,
        evaluation_intensity_high,
        evaluation_intensity_moderate,
        evaluation_intensity_low_moderate,
        evaluation_intensity_low,
        evaluation_duration_16_weeks,
        evaluation_duration_12_weeks,
        evaluation_duration_8_weeks,
        evaluation_safety_concerns_low,
        evaluation_benchmark_text_high,
        evaluation_benchmark_text_medium,
        evaluation_benchmark_text_low,
        evaluation_next_steps_html,
        evaluation_next_steps_text,
        evaluation_score_threshold_high,
        evaluation_score_threshold_medium_high,
        evaluation_score_threshold_medium
      `
      )
      .maybeSingle()

    if (error || !data) {
      return defaultEvaluationTexts
    }

    return {
      recommendationHigh: data.evaluation_recommendation_high || defaultEvaluationTexts.recommendationHigh,
      recommendationMediumHigh: data.evaluation_recommendation_medium_high || defaultEvaluationTexts.recommendationMediumHigh,
      recommendationMedium: data.evaluation_recommendation_medium || defaultEvaluationTexts.recommendationMedium,
      recommendationLow: data.evaluation_recommendation_low || defaultEvaluationTexts.recommendationLow,
      programPremium: data.evaluation_program_premium || defaultEvaluationTexts.programPremium,
      programOptimized: data.evaluation_program_optimized || defaultEvaluationTexts.programOptimized,
      programBasic: data.evaluation_program_basic || defaultEvaluationTexts.programBasic,
      programFoundation: data.evaluation_program_foundation || defaultEvaluationTexts.programFoundation,
      intensityHigh: data.evaluation_intensity_high || defaultEvaluationTexts.intensityHigh,
      intensityModerate: data.evaluation_intensity_moderate || defaultEvaluationTexts.intensityModerate,
      intensityLowModerate: data.evaluation_intensity_low_moderate || defaultEvaluationTexts.intensityLowModerate,
      intensityLow: data.evaluation_intensity_low || defaultEvaluationTexts.intensityLow,
      duration16Weeks: data.evaluation_duration_16_weeks || defaultEvaluationTexts.duration16Weeks,
      duration12Weeks: data.evaluation_duration_12_weeks || defaultEvaluationTexts.duration12Weeks,
      duration8Weeks: data.evaluation_duration_8_weeks || defaultEvaluationTexts.duration8Weeks,
      safetyConcernsLow: data.evaluation_safety_concerns_low || defaultEvaluationTexts.safetyConcernsLow,
      benchmarkTextHigh: data.evaluation_benchmark_text_high || defaultEvaluationTexts.benchmarkTextHigh,
      benchmarkTextMedium: data.evaluation_benchmark_text_medium || defaultEvaluationTexts.benchmarkTextMedium,
      benchmarkTextLow: data.evaluation_benchmark_text_low || defaultEvaluationTexts.benchmarkTextLow,
      nextStepsHtml: data.evaluation_next_steps_html || defaultEvaluationTexts.nextStepsHtml,
      nextStepsText: data.evaluation_next_steps_text || defaultEvaluationTexts.nextStepsText,
      scoreThresholdHigh: data.evaluation_score_threshold_high ?? defaultEvaluationTexts.scoreThresholdHigh,
      scoreThresholdMediumHigh: data.evaluation_score_threshold_medium_high ?? defaultEvaluationTexts.scoreThresholdMediumHigh,
      scoreThresholdMedium: data.evaluation_score_threshold_medium ?? defaultEvaluationTexts.scoreThresholdMedium,
    }
  } catch (error) {
    console.error('[Evaluation Texts] Error fetching:', error)
    return defaultEvaluationTexts
  }
}

export function getRecommendationByScore(score: number, texts: EvaluationTexts): string {
  if (score >= texts.scoreThresholdHigh) return texts.recommendationHigh
  if (score >= texts.scoreThresholdMediumHigh) return texts.recommendationMediumHigh
  if (score >= texts.scoreThresholdMedium) return texts.recommendationMedium
  return texts.recommendationLow
}

export function getProgramByScore(score: number, texts: EvaluationTexts): {
  program: string
  intensity: string
  duration: string
} {
  if (score >= texts.scoreThresholdHigh) {
    return {
      program: texts.programPremium,
      intensity: texts.intensityHigh,
      duration: texts.duration16Weeks,
    }
  } else if (score >= texts.scoreThresholdMediumHigh) {
    return {
      program: texts.programOptimized,
      intensity: texts.intensityModerate,
      duration: texts.duration12Weeks,
    }
  } else if (score >= texts.scoreThresholdMedium) {
    return {
      program: texts.programBasic,
      intensity: texts.intensityLowModerate,
      duration: texts.duration8Weeks,
    }
  } else {
    return {
      program: texts.programFoundation,
      intensity: texts.intensityLow,
      duration: texts.duration8Weeks,
    }
  }
}

export function getSafetyConcerns(score: number, texts: EvaluationTexts): string {
  if (score < texts.scoreThresholdMedium) {
    return texts.safetyConcernsLow
  }
  return ''
}

export function getBenchmarkTextByScore(score: number, texts: EvaluationTexts): string {
  if (score >= texts.scoreThresholdHigh) return texts.benchmarkTextHigh
  if (score >= texts.scoreThresholdMedium) return texts.benchmarkTextMedium
  return texts.benchmarkTextLow
}
