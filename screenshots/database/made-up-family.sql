-- The pictures are public, so nobody here is real. Use fixed dates and ids: a picture must look the same every day.
-- The ids are also in screenshots/test.ts.
insert into members (id, name, phone, large_text, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'Robin Example', '+15555550101', false, '2026-01-01'),
  ('00000000-0000-4000-8000-000000000002', 'Robin Example', '+15555550102', true,  '2026-01-01');
