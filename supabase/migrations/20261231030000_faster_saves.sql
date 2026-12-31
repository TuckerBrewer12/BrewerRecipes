-- Saving replaces a recipe's ingredients and steps. Each one removed made Postgres read all of step_inputs to find its links.
create index step_inputs_ingredient_idx on step_inputs (ingredient_id);
create index step_inputs_input_step_idx on step_inputs (input_step_id);
