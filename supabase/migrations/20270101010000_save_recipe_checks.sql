-- Same function as before, plus the checks at the top. writeRecipe in src/lib/recipe/save.ts fills these in.
create or replace function save_recipe(p_draft jsonb, p_member uuid, p_id uuid default null, p_based_on uuid default null)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_id     uuid := p_id;
  v_owner  uuid;
  v_name   text := btrim(coalesce(p_draft->>'ownerName', ''));
  v_ids    jsonb := '{}';
  v_seen   jsonb := '{}';
  v_row    uuid;
  v_item   jsonb;
  v_pos    int;
  v_use    text;
  v_next   int;
begin
  if p_draft->>'searchText' is null then
    raise exception 'save_recipe: searchText is missing';
  end if;
  for v_item in select value from jsonb_array_elements(p_draft->'ingredients') loop
    if not v_item ? 'amount' then
      raise exception 'save_recipe: amount is missing for "%" (send null when it has no number)', v_item->>'name';
    end if;
    if btrim(coalesce(v_item->>'originalText', '')) = '' then
      raise exception 'save_recipe: originalText is missing for "%"', v_item->>'name';
    end if;
  end loop;

  if v_name <> '' then
    insert into people (name) values (v_name) on conflict (lower(name)) do nothing;
    select id into v_owner from people where lower(name) = lower(v_name);
  end if;

  if v_id is null then
    insert into recipes (title, uploader_id, based_on_recipe_id)
    values (btrim(p_draft->>'title'), p_member, p_based_on)
    returning id into v_id;
  else
    perform 1 from recipes where id = v_id and deleted_at is null for update;
    if not found then raise exception 'recipe not found'; end if;
  end if;

  update recipes set
    title           = btrim(p_draft->>'title'),
    owner_person_id = v_owner,
    last_edited_by  = case when p_id is null then last_edited_by else p_member end,
    category        = p_draft->>'category',
    tags            = array(select btrim(t) from jsonb_array_elements_text(p_draft->'tags') t where btrim(t) <> ''),
    makes           = nullif(btrim(p_draft->>'makes'), ''),
    prep_time       = nullif(btrim(p_draft->>'prepTime'), ''),
    cook_time       = nullif(btrim(p_draft->>'cookTime'), ''),
    source          = nullif(btrim(p_draft->>'source'), ''),
    notes           = nullif(btrim(p_draft->>'notes'), ''),
    search_text     = coalesce(p_draft->>'searchText', ''),
    updated_at      = now()
  where id = v_id;

  delete from steps where recipe_id = v_id;
  delete from ingredients where recipe_id = v_id;

  v_pos := 0;
  for v_item in select value from jsonb_array_elements(p_draft->'ingredients') with ordinality order by ordinality loop
    insert into ingredients (recipe_id, position, section, quantity, quantity_text, unit, name, brand, note, original_text, linked_recipe_id)
    values (
      v_id, v_pos,
      nullif(btrim(v_item->>'section'), ''),
      (v_item->>'amount')::numeric,
      nullif(btrim(v_item->>'quantity'), ''),
      nullif(btrim(v_item->>'unit'), ''),
      btrim(v_item->>'name'),
      nullif(btrim(v_item->>'brand'), ''),
      nullif(btrim(v_item->>'note'), ''),
      v_item->>'originalText',
      nullif(v_item->>'linkedRecipeId', '')::uuid
    ) returning id into v_row;
    v_ids := v_ids || jsonb_build_object(v_item->>'key', v_row);
    v_pos := v_pos + 1;
  end loop;

  v_pos := 0;
  for v_item in select value from jsonb_array_elements(p_draft->'steps') with ordinality order by ordinality loop
    insert into steps (recipe_id, position, section, text)
    values (v_id, v_pos, nullif(btrim(v_item->>'section'), ''), btrim(v_item->>'text'))
    returning id into v_row;
    for v_use in select distinct value from jsonb_array_elements_text(v_item->'uses') loop
      if v_seen ? v_use then
        insert into step_inputs (step_id, input_step_id) values (v_row, (v_seen->>v_use)::uuid);
      elsif v_ids ? v_use then
        insert into step_inputs (step_id, ingredient_id) values (v_row, (v_ids->>v_use)::uuid);
      end if;
    end loop;
    v_seen := v_seen || jsonb_build_object(v_item->>'key', v_row);
    v_pos := v_pos + 1;
  end loop;

  select count(*) into v_next from recipe_images where recipe_id = v_id and kind = 'original';
  insert into recipe_images (recipe_id, path, kind, position, created_by)
  select v_id, p.path, 'original', v_next + p.n - 1, p_member
  from jsonb_array_elements_text(p_draft->'originalImagePaths') with ordinality as p(path, n)
  where not exists (select 1 from recipe_images i where i.recipe_id = v_id and i.path = p.path);

  insert into recipe_versions (recipe_id, saved_by, draft) values (v_id, p_member, p_draft);
  return v_id;
end $$;
