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

-- The recipe list and recipe page.
insert into people (id, name) values
  ('00000000-0000-4000-8000-000000000211', 'Nana Example'),
  ('00000000-0000-4000-8000-000000000212', 'Uncle Sample');
insert into recipes (id, title, owner_person_id, uploader_id, category, makes, prep_time, cook_time, notes, search_text, created_at, updated_at) values
  ('00000000-0000-4000-8000-000000000201', 'Made-up Lemon Bars', '00000000-0000-4000-8000-000000000211', '00000000-0000-4000-8000-000000000001', 'Dessert',
   'One 9×13 pan', '20 min', '35 to 40 min', E'Double it for a crowd.\nCut them cold.', 'Nana Example Dessert lemon flour sugar butter', '2026-01-03', '2026-01-03'),
  ('00000000-0000-4000-8000-000000000202', 'Made-up Green Beans with Garlic and Toasted Almonds', '00000000-0000-4000-8000-000000000212', '00000000-0000-4000-8000-000000000001', 'Side',
   null, null, null, null, 'Uncle Sample Side green beans garlic almonds', '2026-01-02', '2026-01-02'),
  ('00000000-0000-4000-8000-000000000203', 'Made-up Pancakes', null, '00000000-0000-4000-8000-000000000001', 'Breakfast',
   null, null, null, null, 'Breakfast pancakes buttermilk', '2026-01-01', '2026-01-01');
insert into ingredients (recipe_id, position, section, quantity, quantity_text, unit, name, brand, note, original_text) values
  ('00000000-0000-4000-8000-000000000201', 0, 'Crust', 2, '2', 'cups', 'flour', 'Sample Mill', null, '2 cups flour'),
  ('00000000-0000-4000-8000-000000000201', 1, 'Crust', 0.5, '1/2', 'lb', 'butter', null, 'cold, cut into small pieces', '1/2 lb butter'),
  ('00000000-0000-4000-8000-000000000201', 2, 'Filling', null, '3 to 4', null, 'lemons', null, 'juice only', '3 to 4 lemons'),
  ('00000000-0000-4000-8000-000000000201', 3, 'Filling', 1.5, '1 1/2', 'cups', 'sugar', null, null, '1 1/2 cups sugar');
insert into steps (recipe_id, position, section, text) values
  ('00000000-0000-4000-8000-000000000201', 0, 'Crust', 'Rub the butter into the flour and press it into the pan.'),
  ('00000000-0000-4000-8000-000000000201', 1, 'Crust', 'Bake at 350° for 20 minutes, until it just starts to brown at the edges.'),
  ('00000000-0000-4000-8000-000000000201', 2, 'Filling', 'Whisk the lemon juice and sugar, pour over the crust and bake 15 to 20 minutes more.');
insert into cook_logs (recipe_id, member_id, cooked_on) values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000001', '2026-01-04');

-- The grid. Steps say what they use, so this recipe has one.
insert into ingredients (id, recipe_id, position, quantity, quantity_text, unit, name, original_text) values
  ('00000000-0000-4000-8000-000000000221', '00000000-0000-4000-8000-000000000203', 0, 2, '2', 'cups', 'flour', '2 cups flour'),
  ('00000000-0000-4000-8000-000000000222', '00000000-0000-4000-8000-000000000203', 1, 2, '2', 'cups', 'buttermilk', '2 cups buttermilk'),
  ('00000000-0000-4000-8000-000000000223', '00000000-0000-4000-8000-000000000203', 2, 1, '1', 'tsp', 'baking soda', '1 tsp baking soda'),
  ('00000000-0000-4000-8000-000000000224', '00000000-0000-4000-8000-000000000203', 3, 2, '2', null, 'eggs', '2 eggs'),
  ('00000000-0000-4000-8000-000000000225', '00000000-0000-4000-8000-000000000203', 4, null, null, null, 'maple syrup', 'maple syrup');
insert into steps (id, recipe_id, position, text) values
  ('00000000-0000-4000-8000-000000000231', '00000000-0000-4000-8000-000000000203', 0, 'Heat a large pan over medium heat'),
  ('00000000-0000-4000-8000-000000000232', '00000000-0000-4000-8000-000000000203', 1, 'Mix'),
  ('00000000-0000-4000-8000-000000000233', '00000000-0000-4000-8000-000000000203', 2, 'Whisk'),
  ('00000000-0000-4000-8000-000000000234', '00000000-0000-4000-8000-000000000203', 3, 'Fold together until there are no dry spots. A few lumps are fine.'),
  ('00000000-0000-4000-8000-000000000235', '00000000-0000-4000-8000-000000000203', 4, 'Cook for 2 minutes on each side');
insert into step_inputs (step_id, ingredient_id, input_step_id) values
  ('00000000-0000-4000-8000-000000000232', '00000000-0000-4000-8000-000000000221', null),
  ('00000000-0000-4000-8000-000000000232', '00000000-0000-4000-8000-000000000223', null),
  ('00000000-0000-4000-8000-000000000233', '00000000-0000-4000-8000-000000000222', null),
  ('00000000-0000-4000-8000-000000000233', '00000000-0000-4000-8000-000000000224', null),
  ('00000000-0000-4000-8000-000000000234', null, '00000000-0000-4000-8000-000000000232'),
  ('00000000-0000-4000-8000-000000000234', null, '00000000-0000-4000-8000-000000000233'),
  ('00000000-0000-4000-8000-000000000235', null, '00000000-0000-4000-8000-000000000234');
