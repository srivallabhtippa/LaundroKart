create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  name text not null check (char_length(name) between 1 and 60),
  wash_date date not null,
  sets text[] not null check (cardinality(sets) between 1 and 2 and sets <@ array['alpha', 'beta']),
  own_coins boolean not null,
  own_detergent boolean not null,
  snacks text[] not null default '{}' check (snacks <@ array['yogurt', 'bananas', 'diet_coke']),
  lunch text check (lunch in ('veg', 'non_veg')),
  drinks text[] not null default '{}' check (drinks <@ array['whisky', 'vodka', 'gin']),
  of_age boolean not null default false,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  -- Set when an email is sent, so none is lost and none goes out twice.
  confirmation_sent_at timestamptz,
  owner_copy_sent_at timestamptz,
  day_before_sent_at timestamptz,
  same_day_sent_at timestamptz,
  owner_cancel_sent_at timestamptz,
  constraint drinks_need_legal_age check (cardinality(drinks) = 0 or of_age)
);

-- One person per day. Cancelled bookings free the date again.
create unique index one_booking_per_day on public.bookings (wash_date) where cancelled_at is null;
create index bookings_by_user on public.bookings (user_id);

-- Only the website's server may touch this table.
alter table public.bookings enable row level security;
revoke all on public.bookings from anon, authenticated;
grant select, insert, update on public.bookings to service_role;
