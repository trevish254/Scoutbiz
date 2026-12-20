create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_account_id text not null,
  username text,
  display_name text,
  profile_picture_url text,
  access_token_ciphertext text not null,
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint social_accounts_provider_check check (provider in ('instagram')),
  constraint social_accounts_owner_provider_account_key unique (owner_id, provider, provider_account_id)
);

create index if not exists social_accounts_owner_id_idx
  on public.social_accounts (owner_id);

alter table public.social_accounts enable row level security;

grant select, insert, update, delete on public.social_accounts to authenticated;

create policy "Users can view their social accounts"
  on public.social_accounts for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Users can create their social accounts"
  on public.social_accounts for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Users can update their social accounts"
  on public.social_accounts for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Users can delete their social accounts"
  on public.social_accounts for delete to authenticated
  using ((select auth.uid()) = owner_id);

create or replace function public.set_social_accounts_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_social_accounts_updated_at
before update on public.social_accounts
for each row execute function public.set_social_accounts_updated_at();
