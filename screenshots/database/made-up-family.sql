-- The pictures are public, so nobody here is real. Use fixed dates and ids: a picture must look the same every day.
-- The ids are also in screenshots/test.ts.
insert into members (id, name, phone, large_text, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'Robin Example', '+15555550101', false, '2026-01-01'),
  ('00000000-0000-4000-8000-000000000002', 'Robin Example', '+15555550102', true,  '2026-01-01');
insert into members (id, name, phone, is_admin, large_text, created_at) values
  ('00000000-0000-4000-8000-000000000003', 'Alex Example', '+15555550103', true, false, '2026-01-01'),
  ('00000000-0000-4000-8000-000000000004', 'Alex Example', '+15555550104', true, true,  '2026-01-01');
insert into recipes (id, title, uploader_id, created_at, deleted_at, deleted_by) values
  ('00000000-0000-4000-8000-000000000101', 'Made-up Chili', '00000000-0000-4000-8000-000000000001', '2026-01-01', '2026-01-02 12:00Z', '00000000-0000-4000-8000-000000000001');
