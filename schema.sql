create table if not exists rooms (
  code text primary key,
  state jsonb not null,
  version integer not null default 1,
  next_at bigint,
  created_at timestamptz not null default now()
);
create table if not exists seen (
  code text not null references rooms(code) on delete cascade,
  pid text not null,
  at bigint not null,
  primary key (code, pid)
);
create table if not exists photos (
  code text not null references rooms(code) on delete cascade,
  pid text not null,
  data text not null,
  primary key (code, pid)
);
