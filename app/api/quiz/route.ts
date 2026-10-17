'use server';

import { neonQuery } from '@/lib/db'
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const introResult = await neonQuery('SELECT * FROM "quiz_intro_settings" LIMIT 1');
    const questionResult = await neonQuery(`
      SELECT
        q.id,
        q.question_text,
        q.question_type,
        q.order_index,
        q.is_required,
        q.group_code,
        q.group_name,
        q.subgroup_code,
        q.subgroup_name,
        COALESCE(
          json_agg(
            json_build_object(
              'id', o.id,
              'option_text', o.option_text,
              'option_value', o.option_value,
              'order_index', o.order_index
            ) ORDER BY o.order_index
          ) FILTER (WHERE o.id IS NOT NULL),
          '[]'::json
        ) AS quiz_answer_options
      FROM "quiz_questions" q
      LEFT JOIN (
        SELECT DISTINCT ON (question_id, lower(regexp_replace(trim(option_text), '\\s+', ' ', 'g')))
          id,
          question_id,
          option_text,
          option_value,
          order_index
        FROM "quiz_answer_options"
        ORDER BY
          question_id,
          lower(regexp_replace(trim(option_text), '\\s+', ' ', 'g')),
          order_index ASC,
          created_at ASC NULLS LAST,
          id ASC
      ) o ON o.question_id = q.id
      GROUP BY q.id, q.question_text, q.question_type, q.order_index, q.is_required, q.group_code, q.group_name, q.subgroup_code, q.subgroup_name
      ORDER BY q.order_index ASC
    `);

    const intro = introResult.rows[0] ?? null;
    const questions = questionResult.rows.map((question) => ({
      ...question,
      quiz_answer_options: Array.from(
        new Map(
          (question.quiz_answer_options ?? []).map((option: { id: string; option_text: string; option_value: string; order_index: number }) => [
            option.id || `${option.option_value}:${option.option_text.trim().toLowerCase()}`,
            option,
          ]),
        ).values(),
      ),
    }));

    return NextResponse.json({
      intro: intro || {
        title: 'Fit4Sale Sales-Check',
        description:
          'Beantworten Sie ein paar Fragen zu Ihrem Sales-Prozess – Sie erhalten eine vorläufige Auswertung per E-Mail.',
       
        estimated_time: '8-10 minutes',
        button_text: 'Start',
      },
      questions: questions || [],
    });
  } catch (error) {
    console.error('Error fetching quiz:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quiz' },
      { status: 500 }
    );
  }
}
