-- DEVELOPMENT ONLY. Do not run against production.
-- Creates one draft tournament with the default published scoring table.
-- Organizer is left null, so set organizer_id after creating an admin profile.

insert into tournaments (
  slug, title, description, game_version, game_mode, format, map_name,
  max_entrants, min_age, registration_deadline, starts_at, rules_md, status
) values (
  'dev-sample-squad-cup',
  'DEV Sample Squad Cup',
  'Development sample. Not a real event.',
  'free_fire',
  'squad',
  'multi_round',
  'Bermuda',
  12,
  13,
  now() + interval '3 days',
  now() + interval '5 days',
  'Sample rules. Replace before publishing.',
  'draft'
) on conflict (slug) do nothing;

insert into scoring_rules (tournament_id, placement_points, kill_points, tiebreak)
select id, array[12,9,8,7,6,5,4,3,2,1], 1, array['total_points','wins','kills']
from tournaments where slug = 'dev-sample-squad-cup'
on conflict (tournament_id) do nothing;
