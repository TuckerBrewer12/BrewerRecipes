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

-- The feed.
insert into members (id, name, phone, created_at) values
  ('00000000-0000-4000-8000-000000000005', 'Aunt Example', '+15555550105', '2026-01-01'),
  ('00000000-0000-4000-8000-000000000006', 'Uncle Example', '+15555550106', '2026-01-01');

insert into people (id, name, member_id) values
  ('00000000-0000-4000-8000-000000000051', 'Aunt Example', '00000000-0000-4000-8000-000000000005'),
  ('00000000-0000-4000-8000-000000000052', 'Grandma Example', null);

-- The newest recipes, so ones added for other pages don't change the home page's list. Keep those before December.
insert into recipes (id, title, owner_person_id, uploader_id, category, created_at, updated_at) values
  ('00000000-0000-4000-8000-000000000111', 'Example Berry Pie', '00000000-0000-4000-8000-000000000052', '00000000-0000-4000-8000-000000000005', 'Dessert', '2026-12-04', '2026-12-04'),
  ('00000000-0000-4000-8000-000000000112', 'Example Tomato Soup', '00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000005', 'Soup', '2026-12-03', '2026-12-03'),
  ('00000000-0000-4000-8000-000000000113', 'Example Green Beans', null, '00000000-0000-4000-8000-000000000006', 'Side', '2026-12-02', '2026-12-02'),
  ('00000000-0000-4000-8000-000000000114', 'Example Lemon Cookies', '00000000-0000-4000-8000-000000000052', '00000000-0000-4000-8000-000000000006', 'Dessert', '2026-12-01', '2026-12-01');

-- Robin 01 wrote the second post, so only that one has Options, and not for the Large text Robin.
insert into posts (id, author_id, caption, created_at, edited_at) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000005', 'Grandma’s berry pie for a made-up birthday. Used a little less sugar this time and nobody noticed.', '2026-06-14 20:00Z', null),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000001', 'First try at the tomato soup. Needed more basil, otherwise right on.', '2026-06-13 20:00Z', '2026-06-13 21:00Z'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000006', 'Sunday dinner. Pie, soup and the green beans.', '2026-06-07 20:00Z', null);

insert into post_photos (post_id, path, position) values
  ('00000000-0000-4000-8000-000000000301', 'pie.jpg', 0),
  ('00000000-0000-4000-8000-000000000301', 'slice.jpg', 1),
  ('00000000-0000-4000-8000-000000000302', 'soup.jpg', 0),
  ('00000000-0000-4000-8000-000000000303', 'beans.jpg', 0),
  ('00000000-0000-4000-8000-000000000303', 'soup.jpg', 1),
  ('00000000-0000-4000-8000-000000000303', 'pie.jpg', 2);

insert into post_recipes (post_id, recipe_id) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000111'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000112'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000111'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000113');

insert into reactions (post_id, member_id, emoji) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', '❤️'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000002', '❤️'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000006', '❤️'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000006', '😋'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000005', '👏'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000005', '😋');

insert into comments (post_id, author_id, body, created_at) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000006', 'Save me a corner piece.', '2026-06-14 21:00Z'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', 'A round pie has no corners, but I will see what I can do.', '2026-06-14 22:00Z'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000006', 'Then the biggest slice.', '2026-06-14 23:00Z'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000002', 'Happy made-up birthday!', '2026-06-14 23:30Z'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000005', 'Try it with a little cream next time.', '2026-06-13 22:00Z');

-- The one date that isn't fixed: the home page lists only this week, and the day a test runs is always "Today".
insert into cook_logs (recipe_id, member_id) values
  ('00000000-0000-4000-8000-000000000111', '00000000-0000-4000-8000-000000000005');

-- Something for the Large text Robin to edit. Only authors can.
insert into posts (id, author_id, caption, created_at) values
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000002', 'Soup again, because it was that good.', '2026-06-01 20:00Z');
insert into post_photos (post_id, path) values ('00000000-0000-4000-8000-000000000304', 'soup.jpg');
insert into post_recipes (post_id, recipe_id) values ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000112');

-- The cook log and profiles. Each Robin has just made the lemon bars, for the "Added to the cook log" picture.
insert into cook_logs (id, recipe_id, member_id, cooked_on, note, created_at) values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000001', '2026-02-07', 'Used a little less sugar. Still plenty sweet.', '2026-02-07 20:00Z'),
  ('00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000002', '2026-02-07', E'Doubled it.\nNo leftovers.', '2026-02-07 21:00Z'),
  ('00000000-0000-4000-8000-000000000403', '00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000003', '2026-02-01', null, '2026-02-01 20:00Z');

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

-- Comments on a recipe.
insert into comments (recipe_id, author_id, body, created_at) values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000006', 'Are these the ones from the made-up picnic?', '2026-01-05 20:00Z'),
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000001', 'Yes. I always double it.', '2026-01-05 21:00Z');

-- Signing in with a password. Uncle Example is the only one who has one.
select set_password('00000000-0000-4000-8000-000000000006', 'made-up password');
