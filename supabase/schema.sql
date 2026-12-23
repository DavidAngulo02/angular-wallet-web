-- ============================================================================
-- Angular Wallet Personal Web — Esquema Zero-Knowledge (E2EE) para Supabase
-- ============================================================================
-- Compatible con Supabase Free Tier (PostgreSQL + Auth + RLS + Storage).
--
-- Principio de privacidad:
--   El servidor NUNCA ve saldos, gastos, medicinas, lavandería, rutas Ko'ox,
--   contactos ni tickets en texto plano. Todo se cifra en el navegador con
--   AES-256-GCM (Web Crypto API) usando una DEK envuelta derivada de la
--   frase maestra mediante PBKDF2-SHA256 (600,000 iteraciones).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Bóveda de llaves por usuario (Envelope Encryption)
-- ----------------------------------------------------------------------------
create table if not exists public.user_vaults (
  user_id uuid primary key references auth.users(id) on delete cascade,
  crypto_version smallint not null default 1,

  kdf_salt text not null,
  kdf_iterations integer not null default 600000 check (kdf_iterations >= 100000),

  wrapped_dek text not null,
  wrapped_dek_iv text not null,

  recovery_salt text not null,
  recovery_wrapped_dek text not null,
  recovery_wrapped_dek_iv text not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_vaults enable row level security;

create policy "user_vaults_select_own"
  on public.user_vaults for select
  using ((select auth.uid()) = user_id);

create policy "user_vaults_insert_own"
  on public.user_vaults for insert
  with check ((select auth.uid()) = user_id);

create policy "user_vaults_update_own"
  on public.user_vaults for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_vaults_delete_own"
  on public.user_vaults for delete
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 2. Snapshot cifrado de la cartera completa (todas las 22 tablas E2EE)
--    Mantiene atomicidad total entre saldos, movimientos, reembolsos y undo.
-- ----------------------------------------------------------------------------
create table if not exists public.encrypted_wallet_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ciphertext text not null,
  iv text not null,
  schema_version smallint not null default 4,
  revision bigint not null default 1,
  client_updated_ms bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.encrypted_wallet_snapshots enable row level security;

create policy "wallet_snapshots_select_own"
  on public.encrypted_wallet_snapshots for select
  using ((select auth.uid()) = user_id);

create policy "wallet_snapshots_insert_own"
  on public.encrypted_wallet_snapshots for insert
  with check ((select auth.uid()) = user_id);

create policy "wallet_snapshots_update_own"
  on public.encrypted_wallet_snapshots for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "wallet_snapshots_delete_own"
  on public.encrypted_wallet_snapshots for delete
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 3. Trigger automático de updated_at
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_vaults_updated_at on public.user_vaults;
create trigger trg_user_vaults_updated_at
  before update on public.user_vaults
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_wallet_snapshots_updated_at on public.encrypted_wallet_snapshots;
create trigger trg_wallet_snapshots_updated_at
  before update on public.encrypted_wallet_snapshots
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Bucket privado para fotos de tickets cifradas (opcional)
--    Cada objeto se guarda en: <user_id>/<receipt_id>.bin (AES-256-GCM)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('encrypted_receipts', 'encrypted_receipts', false, 2097152)
on conflict (id) do nothing;

create policy "receipts_select_own"
  on storage.objects for select
  using (
    bucket_id = 'encrypted_receipts'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "receipts_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'encrypted_receipts'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "receipts_update_own"
  on storage.objects for update
  using (
    bucket_id = 'encrypted_receipts'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "receipts_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'encrypted_receipts'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

-- ----------------------------------------------------------------------------
-- 5. Supabase Realtime (sincronización instantánea multi-dispositivo)
--    Solo emite cambios del snapshot cifrado (AES-256-GCM) bajo RLS.
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'encrypted_wallet_snapshots'
    ) then
      alter publication supabase_realtime add table public.encrypted_wallet_snapshots;
    end if;
  end if;
end;
$$;

