import fs from 'node:fs'
import pg from 'pg'

const { Pool } = pg
const source = JSON.parse(fs.readFileSync(new URL('../data/Fit4Sale_proper_grouped_import.json', import.meta.url), 'utf8'))
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })

const slug = (value) => value ? value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : null

try {
  let orderIndex = 0
  for (const group of source.top_level_groups) {
    for (const question of group.questions) {
      const subgroup = question.subgroup_name || null
      const result = await pool.query(`
        INSERT INTO quiz_questions (question_text, question_type, order_index, group_code, group_name, subgroup_code, subgroup_name)
        VALUES ($1, 'radio', $2, $3, $4, $5, $6)
        ON CONFLICT DO NOTHING
        RETURNING id
      `, [question.question_text, orderIndex++, group.group_code, group.group_name, question.subgroup_id || (subgroup ? `${group.group_code}-${slug(subgroup)}` : null), subgroup])
      const questionId = result.rows[0]?.id ?? (await pool.query('SELECT id FROM quiz_questions WHERE question_text = $1 ORDER BY created_at DESC LIMIT 1', [question.question_text])).rows[0]?.id
      if (!questionId) continue
      for (const [index, option] of question.answer_options.entries()) {
        if (!option.is_present || !option.label?.trim()) continue
        await pool.query(`
          INSERT INTO quiz_answer_options (question_id, option_text, option_value, order_index)
          SELECT $1, $2, $3, $4
          WHERE NOT EXISTS (SELECT 1 FROM quiz_answer_options WHERE question_id = $1 AND lower(regexp_replace(trim(option_text), '\\s+', ' ', 'g')) = lower(regexp_replace(trim($2), '\\s+', ' ', 'g')))
        `, [questionId, option.label.trim(), String(option.score), index])
      }
    }
  }
  console.log('Grouped quiz seed completed')
} finally {
  await pool.end()
}
