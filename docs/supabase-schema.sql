create extension if not exists pgcrypto;

create table if not exists app_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  password_hash text not null,
  role text not null check (role in ('investor', 'entrepreneur')),
  is_two_factor_enabled boolean default true,
  profile jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  host_id uuid not null references app_users(id) on delete cascade,
  participant_id uuid not null references app_users(id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  agenda text default '',
  room_id uuid default gen_random_uuid(),
  created_at timestamptz default now()
);

create index if not exists meetings_host_time_idx on meetings(host_id, start_time, end_time);
create index if not exists meetings_participant_time_idx on meetings(participant_id, start_time, end_time);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  uploaded_by uuid not null references app_users(id) on delete cascade,
  original_name text not null,
  stored_name text not null,
  mime_type text not null,
  size integer not null,
  version integer default 1,
  status text default 'review' check (status in ('draft', 'review', 'signed', 'archived')),
  signatures jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create index if not exists documents_uploaded_by_idx on documents(uploaded_by, created_at desc);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  counterparty_id uuid references app_users(id),
  type text not null check (type in ('deposit', 'withdraw', 'transfer')),
  amount numeric not null check (amount >= 1),
  currency text default 'USD',
  provider text default 'stripe_sandbox',
  status text default 'completed' check (status in ('pending', 'completed', 'failed')),
  reference text not null,
  note text default '',
  created_at timestamptz default now()
);

create index if not exists transactions_user_idx on transactions(user_id, created_at desc);

create table if not exists otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  used boolean default false,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

create index if not exists otps_email_idx on otps(email, created_at desc);

alter table app_users enable row level security;
alter table meetings enable row level security;
alter table documents enable row level security;
alter table transactions enable row level security;
alter table otps enable row level security;
