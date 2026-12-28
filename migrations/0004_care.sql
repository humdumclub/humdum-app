-- Notifications, reports and housekeeping. Times are Unix milliseconds.

-- Keys the server makes for itself on first use (the notification signing key).
create table server_key (
  name text primary key,
  value text not null,
  created_at integer not null
);

-- One row per browser that has notifications switched on.
create table push_sub (
  id text primary key,                   -- SHA-256 of the endpoint
  user_id text not null references "user" (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at integer not null
);
create index push_sub_user on push_sub (user_id);

-- Something a person asked us to look at. `content` is a copy made by the server when
-- they reported it, so it can still be looked into if the original goes.
create table report (
  id text primary key,
  reporter_id text,                      -- cleared if they delete their account
  about_id text,                         -- who made the reported thing
  couple_id text,
  kind text not null check (kind in ('message', 'canvas', 'letter', 'app')),
  reason text not null,
  note text,
  content text,
  media text,                            -- R2 key of a copied photo or video
  created_at integer not null,
  closed_at integer
);
create index report_created on report (created_at);

-- What the nightly job last warned about, so it doesn't warn every night.
create table alert_sent (
  name text primary key,
  sent_at integer not null
);

-- Restores done from the admin page, with the way back.
create table admin_log (
  id text primary key,
  admin_id text not null,
  what text not null,
  detail text,
  created_at integer not null
);
