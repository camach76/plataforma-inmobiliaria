-- =====================================================================
-- FASE 2 · Precalificaciones y buzón de propiedades nuevas
-- Pegar completo en Supabase > SQL Editor > New query > Run
-- Se puede correr más de una vez sin problema y no borra nada.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Precalificaciones: solicitudes de clientes para que un banco les diga hasta cuánto podría prestarles.
-- El NIT y los ingresos son datos sensibles: el público solo puede INSERTAR; nunca leer ni editar.
-- ---------------------------------------------------------------------
create table if not exists precalificaciones (
  id                 uuid primary key default gen_random_uuid(),
  creado             timestamptz not null default now(),
  propiedad_id       text references propiedades (id) on delete set null,
  banco              text not null,
  nombre             text not null,
  nit                text not null,
  ingresos           numeric not null check (ingresos > 0),
  moneda_ingresos    text not null default 'Quetzales (Q)' check (moneda_ingresos in ('Quetzales (Q)', 'Dólares (US$)')),
  telefono           text not null,
  correo             text not null,
  autoriza_compartir boolean not null check (autoriza_compartir),
  estado             text not null default 'nueva'
                     check (estado in ('nueva', 'enviada_al_banco', 'precalificado', 'no_califica')),
  estado_fecha       timestamptz
);
create index if not exists precalificaciones_estado_idx on precalificaciones (estado, creado desc);
create index if not exists precalificaciones_propiedad_idx on precalificaciones (propiedad_id);

alter table precalificaciones enable row level security;

-- Permisos de tabla: el público (anon) solo inserta; el equipo (con sesión) lee y edita.
revoke all on precalificaciones from anon, authenticated;
grant insert on precalificaciones to anon, authenticated;
grant select, update on precalificaciones to authenticated;

drop policy if exists "publico inserta precalificaciones" on precalificaciones;
create policy "publico inserta precalificaciones" on precalificaciones
  for insert to anon, authenticated
  with check (estado = 'nueva' and autoriza_compartir);

drop policy if exists "equipo lee precalificaciones" on precalificaciones;
create policy "equipo lee precalificaciones" on precalificaciones
  for select to authenticated
  using (exists (select 1 from equipo e where e.user_id = auth.uid()));

drop policy if exists "equipo edita precalificaciones" on precalificaciones;
create policy "equipo edita precalificaciones" on precalificaciones
  for update to authenticated
  using (exists (select 1 from equipo e where e.user_id = auth.uid()))
  with check (exists (select 1 from equipo e where e.user_id = auth.uid()));

-- (La página guarda con la llave de servicio, que está solo en el servidor; estas reglas protegen la tabla
--  aunque alguien use la llave pública directamente.)

-- ---------------------------------------------------------------------
-- Buzón "Nuevas propiedades": las que llegan por /vender y el equipo aún no revisa.
-- Las que ya existían quedan como revisadas; las nuevas entran como pendientes.
-- ---------------------------------------------------------------------
alter table propiedades add column if not exists revisada boolean not null default true;
alter table propiedades alter column revisada set default false;
