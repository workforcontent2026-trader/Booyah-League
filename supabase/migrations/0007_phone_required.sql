-- Phone number is required. Existing rows that have no phone are not checked until they are edited.
-- Run after 0006_admin_tools.sql.

alter table profiles
  add constraint profiles_phone_required check (phone is not null) not valid;

alter table profiles
  add constraint profiles_phone_indian_mobile check (phone ~ '^[6-9][0-9]{9}$') not valid;