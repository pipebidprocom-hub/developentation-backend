-- Run this in the Supabase SQL Editor (Dashboard > SQL Editor > New query)
-- This sets up everything the v1 backend needs.

-- ============================================
-- PROJECTS TABLE
-- ============================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Untitled site',
  prompt text not null,
  generated_html text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  subdomain text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index for fast lookups by user (used on the dashboard/sites list)
create index if not exists projects_user_id_idx on public.projects(user_id);

-- Index for fast lookups by subdomain (used when serving published sites)
create index if not exists projects_subdomain_idx on public.projects(subdomain);

-- ============================================
-- AUTO-UPDATE updated_at ON EVERY CHANGE
-- ============================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row
  execute function public.set_updated_at();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================
-- This ensures users can only see/edit their OWN projects when accessing
-- Supabase directly from the frontend with the anon key. Our backend uses
-- the service role key which bypasses RLS (that's expected and fine).
alter table public.projects enable row level security;

drop policy if exists "Users can view their own projects" on public.projects;
create policy "Users can view their own projects"
  on public.projects for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own projects" on public.projects;
create policy "Users can insert their own projects"
  on public.projects for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own projects" on public.projects;
create policy "Users can update their own projects"
  on public.projects for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own projects" on public.projects;
create policy "Users can delete their own projects"
  on public.projects for delete
  using (auth.uid() = user_id);

-- Published sites need to be readable by ANYONE (not just the owner) —
-- that's how visitors view a published site without logging in.
drop policy if exists "Anyone can view published projects" on public.projects;
create policy "Anyone can view published projects"
  on public.projects for select
  using (status = 'published');
