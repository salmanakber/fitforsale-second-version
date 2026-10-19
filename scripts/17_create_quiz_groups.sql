-- Dedicated quiz groups table for admin management
-- Safe to run multiple times

CREATE TABLE IF NOT EXISTS quiz_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_groups_order ON quiz_groups (order_index ASC);

-- Seed from existing question group fields
INSERT INTO quiz_groups (code, name, order_index)
SELECT
  group_code,
  COALESCE(MAX(group_name), group_code),
  MIN(order_index)
FROM quiz_questions
WHERE group_code IS NOT NULL AND trim(group_code) <> ''
GROUP BY group_code
ON CONFLICT (code) DO NOTHING;

-- Normalize order_index to 0..n-1
WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY order_index ASC, code ASC) - 1 AS new_index
  FROM quiz_groups
)
UPDATE quiz_groups g
SET order_index = ordered.new_index
FROM ordered
WHERE g.id = ordered.id;
