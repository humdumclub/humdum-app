-- Per-person app settings, so a new phone looks like the old one.
create table user_settings (
  user_id text primary key references "user" (id) on delete cascade,
  adult_at integer,                      -- when they confirmed they are 18 or older
  settings text not null default '{}',   -- JSON, shape checked in src/routes/settings.ts
  updated_at integer not null
);
