import fs from 'node:fs'
import pg from 'pg'

const { Pool } = pg
const source = JSON.parse(fs.readFileSync(new URL('../data/Fit4Sale_proper_grouped_import.json', import.meta.url), 'utf8'))
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })

const slug = (value) => value ? value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : null

try {
  let orderIndex = 0
  const questions = source.top_level_groups.flatMap((group) => [
    ...(group.questions || []).map((question) => ({ group, question })),
    ...(group.subgroups || []).flatMap((subgroup) => (subgroup.questions || []).map((question) => ({
      group,
      question: { ...question, subgroup_id: question.subgroup_id || subgroup.group_id, subgroup_name: question.subgroup_name || subgroup.group_name },
    }))),
  ])

  for (const { group, question } of questions) {
    const subgroup = question.subgroup_name || null
    const subgroupCode = question.subgroup_id || (subgroup ? `${group.group_code}-${slug(subgroup)}` : null)
    const existing = await pool.query('SELECT id FROM quiz_questions WHERE question_text = $1 ORDER BY created_at DESC LIMIT 1', [question.question_text])
    const result = existing.rows[0]
      ? { rows: existing.rows }
      : await pool.query(`
          INSERT INTO quiz_questions (question_text, question_type, order_index, group_code, group_name, subgroup_code, subgroup_name)
          VALUES ($1, 'radio', $2, $3, $4, $5, $6)
          RETURNING id
        `, [question.question_text, orderIndex, group.group_code, group.group_name, subgroupCode, subgroup])
    const questionId = result.rows[0]?.id
    orderIndex += 1
    if (!questionId) continue

    await pool.query(`
      UPDATE quiz_questions
      SET order_index = $2, group_code = $3, group_name = $4, subgroup_code = $5, subgroup_name = $6
      WHERE id = $1
    `, [questionId, orderIndex - 1, group.group_code, group.group_name, subgroupCode, subgroup])

    for (const [index, option] of question.answer_options.entries()) {
      if (!option.is_present || !option.label?.trim()) continue
      await pool.query(`
        INSERT INTO quiz_answer_options (question_id, option_text, option_value, order_index)
        SELECT $1, $2, $3, $4
        WHERE NOT EXISTS (SELECT 1 FROM quiz_answer_options WHERE question_id = $1 AND lower(regexp_replace(trim(option_text), '\\s+', ' ', 'g')) = lower(regexp_replace(trim($2), '\\s+', ' ', 'g')))
      `, [questionId, option.label.trim(), String(option.score), index])
    }
  }
  console.log(`Grouped quiz seed completed: ${questions.length} questions`)
} finally {
  await pool.end()
}
