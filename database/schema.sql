-- Admin accounts
create table admins (
  id            bigint generated always as identity primary key,
  username      text not null unique,
  password_hash text not null,
  created_at    timestamptz not null default now()
);

-- Sensor units
create table sensors (
  id                 bigint generated always as identity primary key,
  name               text not null,
  location_name      text not null,
  latitude           double precision not null check (latitude between -90 and 90),
  longitude          double precision not null check (longitude between -180 and 180),
  mounting_height_cm numeric(6,2) not null check (mounting_height_cm > 0),
  advisory_cm        numeric(6,2) not null,
  warning_cm         numeric(6,2) not null,
  flood_cm           numeric(6,2) not null,
  flood_area         jsonb,                      -- polygon drawn by admin
  device_key_hash    text not null unique,
  status             text not null default 'offline'
                     check (status in ('normal','advisory','warning','flooded','offline')),
  last_seen_at       timestamptz,
  created_at         timestamptz not null default now(),
  check (advisory_cm < warning_cm and warning_cm < flood_cm
         and flood_cm < mounting_height_cm)
);

-- Water level readings
create table readings (
  id             bigint generated always as identity primary key,
  sensor_id      bigint not null references sensors(id) on delete cascade,
  distance_cm    numeric(6,2),                   -- null if the echo failed
  water_level_cm numeric(6,2),
  float_detected boolean not null default false,
  was_offline    boolean not null default false, -- synced after reconnect
  recorded_at    timestamptz not null,           -- time on the device
  received_at    timestamptz not null default now(),
  unique (sensor_id, recorded_at)                -- blocks duplicate uploads
);

-- Flood events
create table flood_events (
  id            bigint generated always as identity primary key,
  sensor_id     bigint not null references sensors(id) on delete cascade,
  severity      text not null check (severity in ('advisory','warning','flooded')),
  peak_level_cm numeric(6,2) not null,
  rain_mm       numeric(6,2),
  started_at    timestamptz not null,
  ended_at      timestamptz                      -- null while still active
);

-- Only one active event per sensor
create unique index one_active_event
  on flood_events (sensor_id) where ended_at is null;

create index events_by_time on flood_events (started_at desc);

-- App and weather settings
create table settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- Block direct public access; only the backend reads and writes
alter table admins       enable row level security;
alter table sensors      enable row level security;
alter table readings     enable row level security;
alter table flood_events enable row level security;
alter table settings     enable row level security;

grant usage on schema public to service_role;

grant select, insert, update, delete
  on all tables in schema public to service_role;

grant usage, select
  on all sequences in schema public to service_role;

-- applies the same to tables you create later
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;