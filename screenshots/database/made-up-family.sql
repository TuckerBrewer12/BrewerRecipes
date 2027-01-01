-- The pictures are public, so nobody here is real. Use fixed dates and ids: a picture must look the same every day.
-- The ids are also in screenshots/test.ts.
insert into members (id, name, phone, large_text, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'Robin Example', '+15555550101', false, '2026-01-01'),
  ('00000000-0000-4000-8000-000000000002', 'Robin Example', '+15555550102', true,  '2026-01-01');

insert into members (id, name, phone, created_at) values
  ('00000000-0000-4000-8000-000000000003', 'Aunt Example', '+15555550103', '2026-01-01'),
  ('00000000-0000-4000-8000-000000000004', 'Uncle Example', '+15555550104', '2026-01-01');

insert into people (id, name, member_id) values
  ('00000000-0000-4000-8000-000000000051', 'Aunt Example', '00000000-0000-4000-8000-000000000003'),
  ('00000000-0000-4000-8000-000000000052', 'Grandma Example', null);

-- The newest recipes, so ones added for other pages don't change the home page's list. Keep those before December.
insert into recipes (id, title, owner_person_id, uploader_id, category, created_at, updated_at) values
  ('00000000-0000-4000-8000-000000000101', 'Example Berry Pie', '00000000-0000-4000-8000-000000000052', '00000000-0000-4000-8000-000000000003', 'Dessert', '2026-12-04', '2026-12-04'),
  ('00000000-0000-4000-8000-000000000102', 'Example Tomato Soup', '00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000003', 'Soup', '2026-12-03', '2026-12-03'),
  ('00000000-0000-4000-8000-000000000103', 'Example Green Beans', null, '00000000-0000-4000-8000-000000000004', 'Side', '2026-12-02', '2026-12-02'),
  ('00000000-0000-4000-8000-000000000104', 'Example Lemon Cookies', '00000000-0000-4000-8000-000000000052', '00000000-0000-4000-8000-000000000004', 'Dessert', '2026-12-01', '2026-12-01');

-- Robin 01 wrote the second post, so only that one has Options, and not for the Large text Robin.
insert into posts (id, author_id, caption, created_at, edited_at) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000003', 'Grandma’s berry pie for a made-up birthday. Used a little less sugar this time and nobody noticed.', '2026-06-14 20:00Z', null),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000001', 'First try at the tomato soup. Needed more basil, otherwise right on.', '2026-06-13 20:00Z', '2026-06-13 21:00Z'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000004', 'Sunday dinner. Pie, soup and the green beans.', '2026-06-07 20:00Z', null);

insert into post_photos (post_id, path, position) values
  ('00000000-0000-4000-8000-000000000301', 'pie.jpg', 0),
  ('00000000-0000-4000-8000-000000000301', 'slice.jpg', 1),
  ('00000000-0000-4000-8000-000000000302', 'soup.jpg', 0),
  ('00000000-0000-4000-8000-000000000303', 'beans.jpg', 0),
  ('00000000-0000-4000-8000-000000000303', 'soup.jpg', 1),
  ('00000000-0000-4000-8000-000000000303', 'pie.jpg', 2);

insert into post_recipes (post_id, recipe_id) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000101'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000102'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000101'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000103');

insert into reactions (post_id, member_id, emoji) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', '❤️'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000002', '❤️'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000004', '❤️'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000004', '😋'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000003', '👏'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000003', '😋');

insert into comments (post_id, author_id, body, created_at) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000004', 'Save me a corner piece.', '2026-06-14 21:00Z'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', 'A round pie has no corners, but I will see what I can do.', '2026-06-14 22:00Z'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000004', 'Then the biggest slice.', '2026-06-14 23:00Z'),
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000002', 'Happy made-up birthday!', '2026-06-14 23:30Z'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000003', 'Try it with a little cream next time.', '2026-06-13 22:00Z');

-- The one date that isn't fixed: the home page lists only this week, and the day a test runs is always "Today".
insert into cook_logs (recipe_id, member_id) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000003');

-- Something for the Large text Robin to edit. Only authors can.
insert into posts (id, author_id, caption, created_at) values
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000002', 'Soup again, because it was that good.', '2026-06-01 20:00Z');
insert into post_photos (post_id, path) values ('00000000-0000-4000-8000-000000000304', 'soup.jpg');
insert into post_recipes (post_id, recipe_id) values ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000102');
