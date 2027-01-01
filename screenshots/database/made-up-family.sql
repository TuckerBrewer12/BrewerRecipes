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
insert into recipes (id, title, uploader_id, category, makes, prep_time, notes, created_at, updated_at) values
  ('00000000-0000-4000-8000-000000000102', 'Made-up Biscuits', '00000000-0000-4000-8000-000000000001', 'Bread', '12', '15 min', 'Do not twist the cutter.', '2026-01-01', '2026-01-01');
insert into ingredients (id, recipe_id, position, quantity, quantity_text, unit, name, note, original_text) values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000102', 0, 2, '2', 'cups', 'flour', null, '2 cups flour'),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000102', 1, 0.75, '3/4', 'cup', 'buttermilk', 'cold', '3/4 cup buttermilk, cold');
insert into steps (id, recipe_id, position, text) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000102', 0, 'Stir the buttermilk into the flour with a fork.');
insert into step_inputs (step_id, ingredient_id) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000201'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000202');
