import { createServerClient } from '@/lib/neon-supabase-compat'
import { neonQuery } from '@/lib/db'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { ensureQuizGroupsTable } from '@/lib/ensure-quiz-groups'

async function getSupabaseClient(isServerAction = false) {
  const cookieStore = await cookies();
  return createServerClient(
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        ...(isServerAction && {
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          },
        }),
      },
    }
  );
}

export async function GET() {
  try {
    const { rows: questions } = await neonQuery(`
      SELECT
        q.id,
        q.question_text,
        q.question_type,
        q.order_index,
        q.created_at,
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
      FROM quiz_questions q
      LEFT JOIN quiz_answer_options o ON o.question_id = q.id
      GROUP BY q.id, q.question_text, q.question_type, q.order_index, q.created_at, q.group_code, q.group_name, q.subgroup_code, q.subgroup_name
      ORDER BY q.order_index ASC
    `)

    return NextResponse.json(questions);
  } catch (error) {
    console.error('Error fetching questions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch questions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();

    
    const adminSession = cookieStore.get('admin_session');

    if (!adminSession?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    const { question_text, question_type, options, group_code, group_name, subgroup_code, subgroup_name } = await request.json();

    await ensureQuizGroupsTable()

    // Ensure group exists in quiz_groups when assigned
    if (group_code) {
      const maxGroupOrder = await neonQuery<{ max: number | null }>(
        `SELECT MAX(order_index) AS max FROM quiz_groups`,
      )
      await neonQuery(
        `INSERT INTO quiz_groups (code, name, order_index)
         VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE SET name = COALESCE(EXCLUDED.name, quiz_groups.name)`,
        [
          group_code,
          group_name || group_code,
          (maxGroupOrder.rows[0]?.max ?? -1) + 1,
        ],
      )
    }

    // Get max order_index
    const { data: maxOrder } = await supabase
      .from('quiz_questions')
      .select('order_index')
      .order('order_index', { ascending: false })
      .limit(1)
      .single();

    const nextOrder = (maxOrder?.order_index ?? -1) + 1;

    // Insert question
    const { data: question, error: questionError } = await supabase
      .from('quiz_questions')
      .insert({
        question_text,
        question_type,
        group_code: group_code || null,
        group_name: group_name || null,
        subgroup_code: subgroup_code || null,
        subgroup_name: subgroup_name || null,
        order_index: nextOrder,
      })
      .select()
      .single();

    if (questionError) throw questionError;

    // Insert answer options
    if (options && options.length > 0) {
      const optionsData = options.map((opt: any, idx: number) => ({
        question_id: question.id,
        option_text: opt.option_text,
        option_value: opt.value || `option_${idx}`,
        order_index: idx,
      }));

      const { error: optionsError } = await supabase
        .from('quiz_answer_options')
        .insert(optionsData);

      if (optionsError) throw optionsError;
    }

    return NextResponse.json(question, { status: 201 });
  } catch (error) {
    console.error('Error creating question:', error);
    return NextResponse.json(
      { error: 'Failed to create question' },
      { status: 500 }
    );
  }
}
