-- =====================================================================
-- FASE 4 · Estudio de mercado automático
-- Pegar completo en Supabase > SQL Editor > New query > Run
-- Se puede correr más de una vez sin problema. No borra datos existentes.
-- Orden: 1) tablas y columnas  2) funciones  3) reglas de acceso (RLS y bucket).
-- (Supabase puede avisar de "operaciones destructivas": son solo los
--  "drop policy if exists" de la tabla nueva.)
-- =====================================================================


-- =====================================================================
-- 1. TABLAS Y COLUMNAS
-- =====================================================================

-- (Ya vienen de la fase 3; se repiten por si esta fase se corre primero. No cambia nada si existen.)
alter table propiedades add column if not exists propietario_id uuid references auth.users (id) on delete set null;

create table if not exists estudios_mercado (
  id            uuid primary key default gen_random_uuid(),
  propiedad_id  text references propiedades (id) on delete cascade,   -- null: estudio hecho a mano en el panel
  creado_por    text not null default 'auto',                          -- 'auto' o el id (texto) de quien lo hizo en el equipo
  estado        text not null default 'pendiente'
                check (estado in ('pendiente', 'generando', 'listo', 'revision', 'enviado', 'error')),
  entrada       jsonb,                                                 -- datos de la propiedad estudiada (sin dirección ni edificio)
  comparables   jsonb not null default '[]'::jsonb,
  resultados    jsonb,
  pdf_path      text,                                                  -- ruta dentro del bucket "estudios"
  enviado_a     text,
  fecha_envio   timestamptz,
  error         text,
  creado        timestamptz not null default now(),
  actualizado   timestamptz not null default now()
);
create index if not exists estudios_mercado_estado_idx on estudios_mercado (estado, creado desc);
create index if not exists estudios_mercado_propiedad_idx on estudios_mercado (propiedad_id);

-- Bucket PRIVADO para los PDF (el equipo y el dueño los abren con un enlace temporal)
insert into storage.buckets (id, name, public, file_size_limit)
values ('estudios', 'estudios', false, 20971520)
on conflict (id) do nothing;


-- =====================================================================
-- 2. FUNCIONES DE AYUDA (iguales a las de la fase 3)
-- =====================================================================
create or replace function es_equipo() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from equipo e where e.user_id = auth.uid());
$$;

create or replace function es_dueno_de(pid text) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from propiedades p where p.id = pid and p.propietario_id = auth.uid());
$$;

revoke all on function es_equipo() from public;
revoke all on function es_dueno_de(text) from public;
grant execute on function es_equipo() to authenticated;
grant execute on function es_dueno_de(text) to authenticated;


-- =====================================================================
-- 3. REGLAS DE ACCESO
-- El equipo lee y escribe todo. El dueño solo LEE los estudios ya listos de sus propiedades.
-- El público no ve nada. (El bucket "estudios" no tiene reglas públicas: solo el servidor firma enlaces.)
-- =====================================================================
alter table estudios_mercado enable row level security;
revoke all on estudios_mercado from anon, authenticated;
grant select, insert, update, delete on estudios_mercado to authenticated;

drop policy if exists "equipo gestiona estudios" on estudios_mercado;
create policy "equipo gestiona estudios" on estudios_mercado for all to authenticated
  using (es_equipo()) with check (es_equipo());

drop policy if exists "dueno lee sus estudios" on estudios_mercado;
create policy "dueno lee sus estudios" on estudios_mercado for select to authenticated
  using (propiedad_id is not null and estado in ('listo', 'enviado') and es_dueno_de(propiedad_id));
