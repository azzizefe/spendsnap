-- SpendSnap: expenses table, one row per expense, owned by the signed-in user.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.

create table if not exists public.expenses (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  amount numeric(12, 2) not null check (amount > 0),
  category text not null
    check (category in ('food', 'transport', 'shopping', 'bills', 'health', 'entertainment', 'other')),
  date date not null,
  note text check (note is null or char_length(note) <= 1000),
  -- Path of the receipt photo on the device that added it.
  receipt_uri text,
  -- Milliseconds since epoch, set by the app; orders expenses on the same day.
  created_at bigint not null
);

create index if not exists expenses_user_date_idx on public.expenses (user_id, date desc);

-- Row Level Security: every user can only see and change their own expenses.
alter table public.expenses enable row level security;

create policy "Users read their own expenses"
  on public.expenses for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own expenses"
  on public.expenses for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update their own expenses"
  on public.expenses for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete their own expenses"
  on public.expenses for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.expenses to authenticated;
