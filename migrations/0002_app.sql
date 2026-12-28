-- Humdum app tables. Times are Unix milliseconds (integer).

-- Beta invites: one code lets one person (and then their partner) into the test.
create table beta_invite (
  id text primary key,
  code_hash text not null unique,        -- SHA-256 of the code; the code itself is never stored
  note text,                             -- who it is for, for the admin's reference
  email text,                            -- optional: only this email may claim it (lowercase)
  created_by text not null,              -- admin user id
  created_at integer not null,
  expires_at integer not null,
  used_at integer,
  used_by_email text,
  revoked_at integer
);

-- Emails allowed to create an account. Filled by claiming a beta invite or a partner invite,
-- and checked by Better Auth before any new user is created.
create table beta_access (
  email text primary key,                -- lowercase
  source text not null check (source in ('beta', 'partner', 'admin')),
  ref_id text,                           -- beta_invite.id or partner_invite.id
  created_at integer not null
);

create table couple (
  id text primary key,
  status text not null default 'active' check (status in ('active', 'unlinked')),
  created_at integer not null,
  unlinked_at integer
);

create table couple_member (
  couple_id text not null references couple (id),
  user_id text not null references "user" (id) on delete cascade,
  joined_at integer not null,
  left_at integer,
  primary key (couple_id, user_id)
);
-- One active couple per person.
create unique index couple_member_one_active on couple_member (user_id) where left_at is null;
create index couple_member_couple on couple_member (couple_id);

-- Partner invites: single-use, expiring link to join an existing couple.
create table partner_invite (
  id text primary key,
  couple_id text not null references couple (id),
  token_hash text not null unique,
  created_by text not null,
  created_at integer not null,
  expires_at integer not null,
  claimed_email text,                    -- email the partner said they will sign in with
  consumed_at integer,
  consumed_by text,
  revoked_at integer
);
create index partner_invite_couple on partner_invite (couple_id);

-- Daily analytics rollup: one row per couple, day and metric. No content, only counts.
create table couple_daily_stats (
  couple_id text not null,
  day text not null,                     -- YYYY-MM-DD in IST
  metric text not null,                  -- e.g. msg, sticker, activity_done
  n integer not null,
  primary key (couple_id, day, metric)
);
create index couple_daily_stats_day on couple_daily_stats (day);
