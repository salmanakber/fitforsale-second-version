-- Seed the default Fit4Sale administrator.
-- Password: admin1234
INSERT INTO admin_users (email, password_hash, full_name)
VALUES (
  'admin@fit4sale.com',
  '$2b$10$yfULKm.MJ74W51iYzOaQVO.YLiQofYvwVBItX8vVLwvQtmm3LWPT.',
  'Fit4Sale Admin'
)
ON CONFLICT (email) DO UPDATE
SET password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    updated_at = NOW();

INSERT INTO admin_settings (admin_id, setting_key, setting_value)
SELECT id, 'resend_api_key', ''
FROM admin_users
WHERE email = 'admin@fit4sale.com'
ON CONFLICT (admin_id, setting_key) DO NOTHING;
