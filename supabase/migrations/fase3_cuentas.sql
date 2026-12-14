-- =====================================================================
-- FASE 3 · Cuentas con Google, panel del propietario y exclusivas
-- Pegar completo en Supabase > SQL Editor > New query > Run
-- Se puede correr más de una vez sin problema. No borra datos existentes.
-- (Supabase puede avisar de "operaciones destructivas": son solo los
--  "drop policy if exists" de las reglas de las tablas nuevas.)
--
-- Orden del archivo (cada parte solo usa lo que ya se creó antes):
--   1. Columnas y tablas       2. Funciones de ayuda
--   3. Reglas de acceso (RLS)  4. Equipo inicial
-- =====================================================================


-- =====================================================================
-- 1. COLUMNAS Y TABLAS
-- =====================================================================

-- Propiedades: a qué cuenta pertenece (y el correo de Google del dueño)
alter table propiedades add column if not exists propietario_id uuid references auth.users (id) on delete set null;
alter table propiedades add column if not exists propietario_correo_google text;
create index if not exists propiedades_propietario_idx on propiedades (propietario_id);

-- Perfiles: una fila por cuenta. El rol 'equipo' solo se asigna a mano
-- (y aun así, el panel se abre únicamente con la tabla "equipo" y contraseña).
create table if not exists perfiles (
  id        uuid primary key references auth.users (id) on delete cascade,
  nombre    text,
  correo    text,
  telefono  text,
  rol       text not null default 'cliente' check (rol in ('cliente', 'equipo')),
  creado    timestamptz not null default now()
);

-- Eventos de cada propiedad (vistas, clics a WhatsApp, etc.)
create table if not exists eventos_propiedad (
  id            bigint generated always as identity primary key,
  propiedad_id  text not null references propiedades (id) on delete cascade,
  tipo          text not null check (tipo in ('vista', 'whatsapp', 'agendar', 'precalificacion', 'cotizacion')),
  fecha         timestamptz not null default now()
);
create index if not exists eventos_propiedad_idx on eventos_propiedad (propiedad_id, tipo, fecha desc);

-- Solicitudes de propiedades exclusivas ("Me interesa")
create table if not exists solicitudes_exclusivas (
  id            uuid primary key default gen_random_uuid(),
  usuario_id    uuid not null references auth.users (id) on delete cascade,
  propiedad_id  text not null references propiedades (id) on delete cascade,
  mensaje       text,
  estado        text not null default 'nueva' check (estado in ('nueva', 'contactado', 'descartada')),
  fecha         timestamptz not null default now(),
  estado_fecha  timestamptz
);
create index if not exists solicitudes_exclusivas_estado_idx on solicitudes_exclusivas (estado, fecha desc);
create index if not exists solicitudes_exclusivas_usuario_idx on solicitudes_exclusivas (usuario_id, propiedad_id);


-- =====================================================================
-- 2. FUNCIONES DE AYUDA PARA LAS REGLAS DE ACCESO
-- Son "security definer" porque las tablas propiedades y equipo no tienen
-- reglas públicas: así la regla puede preguntar sin abrirlas.
-- (Usan propiedades.propietario_id, por eso van después de la parte 1.)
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
-- 3. REGLAS DE ACCESO (RLS)
-- =====================================================================

-- Perfiles: cada quien lee el suyo; el equipo lee todos. Nadie escribe desde el navegador.
alter table perfiles enable row level security;
revoke all on perfiles from anon, authenticated;
grant select on perfiles to authenticated;

drop policy if exists "perfil propio lee" on perfiles;
create policy "perfil propio lee" on perfiles for select to authenticated
  using (id = auth.uid() or es_equipo());

-- Eventos: el público solo puede INSERTAR. Leer: el dueño de esa propiedad y el equipo.
alter table eventos_propiedad enable row level security;
revoke all on eventos_propiedad from anon, authenticated;
grant insert on eventos_propiedad to anon, authenticated;
grant select on eventos_propiedad to authenticated;

drop policy if exists "publico inserta eventos" on eventos_propiedad;
create policy "publico inserta eventos" on eventos_propiedad for insert to anon, authenticated
  with check (tipo in ('vista', 'whatsapp', 'agendar', 'precalificacion', 'cotizacion'));

drop policy if exists "dueno y equipo leen eventos" on eventos_propiedad;
create policy "dueno y equipo leen eventos" on eventos_propiedad for select to authenticated
  using (es_dueno_de(propiedad_id) or es_equipo());

-- Solicitudes de exclusivas: el cliente crea y lee las suyas; el equipo lee y edita todas.
alter table solicitudes_exclusivas enable row level security;
revoke all on solicitudes_exclusivas from anon, authenticated;
grant select, insert, update on solicitudes_exclusivas to authenticated;

drop policy if exists "cliente crea su solicitud" on solicitudes_exclusivas;
create policy "cliente crea su solicitud" on solicitudes_exclusivas for insert to authenticated
  with check (usuario_id = auth.uid() and estado = 'nueva');

drop policy if exists "cliente y equipo leen solicitudes" on solicitudes_exclusivas;
create policy "cliente y equipo leen solicitudes" on solicitudes_exclusivas for select to authenticated
  using (usuario_id = auth.uid() or es_equipo());

drop policy if exists "equipo edita solicitudes" on solicitudes_exclusivas;
create policy "equipo edita solicitudes" on solicitudes_exclusivas for update to authenticated
  using (es_equipo()) with check (es_equipo());


-- =====================================================================
-- 4. EQUIPO INICIAL
-- Quien hoy entra al panel con correo y contraseña.
-- Mete a "equipo" a todos los usuarios de Authentication que tienen identidad de correo y contraseña
-- (los que entran solo con Google no tienen esa identidad, así que no se agregan).
-- Si ya estaban en "equipo", no se toca nada. Correr esto UNA vez, antes de que los clientes empiecen a entrar:
-- si más adelante alguien se registra con correo y contraseña y vuelve a correr este archivo, quedaría en el equipo.
-- =====================================================================
insert into equipo (user_id, nombre, rol)
select u.id, coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), split_part(u.email, '@', 1)), 'asesor'
from auth.users u
where u.email is not null
  and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email')
on conflict (user_id) do nothing;
