-- Seed script to create benchmarks for all existing quiz questions and their answer options
-- This script will iterate through all quiz questions and their answer options,
-- creating default benchmark entries with score values that can be customized later

-- First, delete existing benchmarks to ensure clean state (optional - comment out if you want to preserve existing benchmarks)
-- TRUNCATE TABLE benchmarks;

-- Create benchmarks for each question and its answer options
-- The script dynamically fetches questions and their options from the database

-- Step 1: Create a temporary table to store the question-option combinations
CREATE TEMPORARY TABLE temp_benchmark_seed AS
SELECT 
  qq.id as question_id,
  qq.question_text,
  qao.id as option_id,
  qao.option_text,
  qao.option_value,
  qao.order_index,
  qq.order_index as question_order,
  'General' as category
FROM quiz_questions qq
LEFT JOIN quiz_answer_options qao ON qq.id = qao.question_id
ORDER BY qq.order_index, qao.order_index;

-- Step 2: Insert benchmarks for all question-option combinations
-- Default scores: First option gets higher score, subsequent options get progressively lower scores
INSERT INTO benchmarks (question_id, benchmark_name, description, answer_value, score, category, created_at, updated_at)
SELECT 
  tbs.question_id,
  'Q' || tbs.question_order || ' - Option ' || (row_number() OVER (PARTITION BY tbs.question_id ORDER BY tbs.order_index)) || ': ' || COALESCE(tbs.option_text, 'No Answer'),
  'Benchmark score for question: ' || tbs.question_text || ' | Answer: ' || COALESCE(tbs.option_text, 'No Answer'),
  COALESCE(tbs.option_value, 'NO_ANSWER'),
  -- Calculate default scores based on option order (first option = 100, then decreasing)
  CASE 
    WHEN tbs.option_value IS NULL THEN 0
    ELSE GREATEST(0, 100 - ((row_number() OVER (PARTITION BY tbs.question_id ORDER BY tbs.order_index) - 1) * 25))
  END,
  tbs.category,
  NOW(),
  NOW()
FROM temp_benchmark_seed tbs
WHERE NOT EXISTS (
  -- Only insert if benchmark doesn't already exist for this question and answer value
  SELECT 1 FROM benchmarks b 
  WHERE b.question_id = tbs.question_id 
  AND b.answer_value = COALESCE(tbs.option_value, 'NO_ANSWER')
);

-- Step 3: Display summary of created benchmarks
SELECT 
  'Benchmarks seeded successfully!' as status,
  COUNT(*) as total_benchmarks,
  COUNT(DISTINCT question_id) as questions_covered,
  MIN(score) as min_score,
  MAX(score) as max_score
FROM benchmarks;

-- Step 4: Show detailed breakdown by question
SELECT 
  qq.question_text,
  COUNT(b.id) as benchmark_count,
  STRING_AGG(b.answer_value || ' (' || b.score || ' pts)', ', ' ORDER BY b.score DESC) as answer_scores
FROM quiz_questions qq
LEFT JOIN benchmarks b ON qq.id = b.question_id
GROUP BY qq.id, qq.question_text
ORDER BY qq.order_index;

-- Clean up temporary table
DROP TABLE IF EXISTS temp_benchmark_seed;
