-- ============================================================================
-- NOCTRA CLOUD SYNC — SUPABASE DATABASE SETUP
-- ============================================================================
-- Инструкция:
-- 1. Открой свой проект в Supabase -> слева выбери "SQL Editor" -> "New query".
-- 2. Полностью вставь этот файл и нажми "Run".
-- 3. (По желанию) Если хочешь мгновенную регистрацию без подтверждения почты:
--    Authentication -> Providers -> Email -> выключи "Confirm email" -> Save.
-- 4. Скопируй Project URL и anon (publishable) key в
--    Project Settings -> API и вставь их в Noctra -> Настройки -> Интеграции -> Supabase.
-- ============================================================================

-- 1. Основная таблица состояния аккаунта (избранное, плейлисты, альбомы, артисты,
--    история, профиль, XP, достижения, Encore-статистика, настройки и tombstones)
create table if not exists public.noctra_user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  device_id text not null default '',
  payload jsonb not null default '{}'::jsonb,
  media_hash text not null default '',
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);

-- 2. Отдельная таблица тяжёлых медиа (аватарка, баннер, кастомный фон)
--    Скачивается и загружается ТОЛЬКО когда меняется media_hash!
create table if not exists public.noctra_user_media (
  user_id uuid primary key references auth.users(id) on delete cascade,
  media_hash text not null default '',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Индексы для быстрых проверок
create index if not exists idx_noctra_user_state_updated_at
  on public.noctra_user_state (updated_at desc);

create index if not exists idx_noctra_user_media_updated_at
  on public.noctra_user_media (updated_at desc);

-- 3. Триггер автоматического обновления updated_at и счётчика revision
create or replace function public.noctra_touch_sync_row()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if tg_table_name = 'noctra_user_state' then
    if tg_op = 'UPDATE' then
      new.revision := coalesce(old.revision, 0) + 1;
    else
      new.revision := greatest(coalesce(new.revision, 1), 1);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_noctra_user_state_touch on public.noctra_user_state;
create trigger trg_noctra_user_state_touch
  before insert or update on public.noctra_user_state
  for each row execute function public.noctra_touch_sync_row();

drop trigger if exists trg_noctra_user_media_touch on public.noctra_user_media;
create trigger trg_noctra_user_media_touch
  before insert or update on public.noctra_user_media
  for each row execute function public.noctra_touch_sync_row();

-- 4. Выдаём права на схему и таблицы роли authenticated (обязательно в новых проектах Postgres/Supabase!)
--    А для анонимных пользователей (anon) доступ к таблицам полностью закрыт.
grant usage on schema public to authenticated;
revoke all on table public.noctra_user_state from anon;
revoke all on table public.noctra_user_media from anon;
grant select, insert, update, delete on table public.noctra_user_state to authenticated;
grant select, insert, update, delete on table public.noctra_user_media to authenticated;

-- 5. Row Level Security (RLS) — каждый пользователь видит и меняет ТОЛЬКО свои данные
alter table public.noctra_user_state enable row level security;
alter table public.noctra_user_media enable row level security;

-- Политики для noctra_user_state
drop policy if exists "Users can select own noctra state" on public.noctra_user_state;
create policy "Users can select own noctra state"
  on public.noctra_user_state
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own noctra state" on public.noctra_user_state;
create policy "Users can insert own noctra state"
  on public.noctra_user_state
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own noctra state" on public.noctra_user_state;
create policy "Users can update own noctra state"
  on public.noctra_user_state
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own noctra state" on public.noctra_user_state;
create policy "Users can delete own noctra state"
  on public.noctra_user_state
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Политики для noctra_user_media
drop policy if exists "Users can select own noctra media" on public.noctra_user_media;
create policy "Users can select own noctra media"
  on public.noctra_user_media
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own noctra media" on public.noctra_user_media;
create policy "Users can insert own noctra media"
  on public.noctra_user_media
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own noctra media" on public.noctra_user_media;
create policy "Users can update own noctra media"
  on public.noctra_user_media
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own noctra media" on public.noctra_user_media;
create policy "Users can delete own noctra media"
  on public.noctra_user_media
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Включаем мгновенную синхронизацию через Supabase Realtime
alter table public.noctra_user_state replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'noctra_user_state'
  ) then
    alter publication supabase_realtime add table public.noctra_user_state;
  end if;
end $$;

-- Готово! Теперь можно входить и синхронизировать Noctra через Supabase.
