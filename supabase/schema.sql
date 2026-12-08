-- =====================================================================
-- PLATAFORMA INMOBILIARIA · Esquema de base de datos (Supabase / Postgres)
-- Pegar completo en Supabase > SQL Editor > New query > Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- Equipo: personas con acceso al panel (deben existir en Authentication)
-- ---------------------------------------------------------------------
create table if not exists equipo (
  user_id    uuid primary key references auth.users on delete cascade,
  nombre     text not null,
  rol        text not null default 'asesor' check (rol in ('admin', 'asesor')),
  creado     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Propiedades registradas por propietarios
-- "respuestas" guarda el formulario completo con las preguntas exactas
-- como llaves; el motor de Sintonía lee de ahí. Las demás columnas son
-- copias para filtrar y ordenar rápido.
-- ---------------------------------------------------------------------
create table if not exists propiedades (
  id                   text primary key
                       default ('P' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  creado               timestamptz not null default now(),
  estado               text not null default 'Esperando fotos'
                       check (estado in ('Esperando fotos', 'Publicada', 'Pausada', 'Vendida', 'Rentada', 'Retirada')),
  estado_fecha         timestamptz,
  privado              boolean not null default false,
  respuestas           jsonb not null,
  operacion            text,
  tipo                 text,
  zona                 text,
  condominio           text,
  moneda               text,
  precio               numeric,
  precio_q             numeric,
  dormitorios          int,
  banos                int,
  parqueos             int,
  m2_construccion      numeric,
  m2_terreno           numeric,
  propietario_nombre   text,
  propietario_telefono text,
  propietario_correo   text,
  token_fotos          text not null default replace(gen_random_uuid()::text, '-', ''),
  asesor               uuid references equipo (user_id)
);
create index if not exists propiedades_estado_idx on propiedades (estado);

create table if not exists fotos (
  id            uuid primary key default gen_random_uuid(),
  propiedad_id  text not null references propiedades (id) on delete cascade,
  ruta          text not null,           -- ruta dentro del bucket "fotos"
  orden         int not null default 0,
  creado        timestamptz not null default now()
);
create index if not exists fotos_propiedad_idx on fotos (propiedad_id, orden);

-- ---------------------------------------------------------------------
-- Compradores (perfiles de búsqueda)
-- ---------------------------------------------------------------------
create table if not exists compradores (
  id                 uuid primary key default gen_random_uuid(),
  creado             timestamptz not null default now(),
  estado             text not null default 'Activo'
                     check (estado in ('Activo', 'En negociación', 'Compró / rentó', 'Inactivo')),
  estado_fecha       timestamptz,
  respuestas         jsonb not null,
  nombre             text,
  telefono           text,
  correo             text,
  operacion          text,
  presupuesto_max_q  numeric,
  asesor             uuid references equipo (user_id)
);
create index if not exists compradores_estado_idx on compradores (estado);
create index if not exists compradores_telefono_idx on compradores (telefono);

-- ---------------------------------------------------------------------
-- Historial de cambios de estado (para "quién entra y quién sale")
-- ---------------------------------------------------------------------
create table if not exists historial (
  id               bigint generated always as identity primary key,
  creado           timestamptz not null default now(),
  tipo             text not null check (tipo in ('propiedad', 'comprador', 'externa')),
  ref_id           text not null,
  estado_anterior  text,
  estado_nuevo     text not null,
  usuario          uuid references equipo (user_id)
);
create index if not exists historial_creado_idx on historial (creado);

-- ---------------------------------------------------------------------
-- RADAR: búsqueda con inteligencia artificial en otras páginas
-- ---------------------------------------------------------------------
create table if not exists fuentes_radar (
  id       bigint generated always as identity primary key,
  nombre   text not null,
  dominio  text not null unique,     -- sin https://, por ejemplo encuentra24.com
  activo   boolean not null default true,
  notas    text
);

-- Fuentes iniciales. encuentra24.com está confirmado; el resto, verificar
-- el dominio exacto antes de activarlo (por eso empiezan desactivadas).
insert into fuentes_radar (nombre, dominio, activo, notas) values
  ('Encuentra24', 'encuentra24.com', true, 'Confirmado'),
  ('RE/MAX Guatemala', 'remax-guatemala.com', true, 'Dominio confirmado'),
  ('Century 21 Antigua Fine Homes', 'c21antiguafinehomes.com', true, 'Dominio confirmado'),
  ('Mappi', 'mappi.gt', true, 'Dominio confirmado'),
  ('Facebook (páginas públicas)', 'facebook.com', false, 'Solo publicaciones públicas indexadas'),
  ('Instagram (perfiles públicos)', 'instagram.com', false, 'Solo publicaciones públicas indexadas')
on conflict (dominio) do nothing;

create table if not exists propiedades_externas (
  id             uuid primary key default gen_random_uuid(),
  creado         timestamptz not null default now(),
  ultima_vista   timestamptz not null default now(),
  fuente         text not null,                 -- nombre de la fuente o "Agregada a mano"
  url            text not null unique,
  titulo         text,
  datos          jsonb not null,                -- mismas llaves que el formulario del propietario
  precio         numeric,
  moneda         text,
  zona           text,
  contacto       text,                          -- nombre/teléfono publicados en el anuncio, si hay
  resumen        text,
  estado         text not null default 'Nueva'
                 check (estado in ('Nueva', 'Contactada', 'Operación compartida', 'Descartada', 'Ya no disponible'))
);

create table if not exists sintonias_externas (
  comprador_id  uuid not null references compradores (id) on delete cascade,
  externa_id    uuid not null references propiedades_externas (id) on delete cascade,
  score         int not null,
  tipo          text not null,                  -- 'Sintonía' o 'Casi'
  explicacion   text,
  creado        timestamptz not null default now(),
  primary key (comprador_id, externa_id)
);

create table if not exists busquedas_radar (
  id             bigint generated always as identity primary key,
  creado         timestamptz not null default now(),
  comprador_id   uuid references compradores (id) on delete cascade,
  origen         text not null default 'registro',   -- registro | manual | diario
  estado         text not null default 'en curso' check (estado in ('en curso', 'lista', 'error')),
  busquedas      int not null default 0,              -- búsquedas web usadas (cada una cuesta)
  encontrados    int not null default 0,
  en_sintonia    int not null default 0,
  error          text
);

-- ---------------------------------------------------------------------
-- Seguridad: el navegador NUNCA lee ni escribe tablas directo.
-- Todo pasa por el servidor de Next.js con la service role key.
-- Activamos RLS sin políticas públicas para que la llave pública no vea nada.
-- ---------------------------------------------------------------------
alter table equipo               enable row level security;
alter table propiedades          enable row level security;
alter table fotos                enable row level security;
alter table compradores          enable row level security;
alter table historial            enable row level security;
alter table fuentes_radar        enable row level security;
alter table propiedades_externas enable row level security;
alter table sintonias_externas   enable row level security;
alter table busquedas_radar      enable row level security;

-- Cada miembro del equipo puede leer su propia fila (lo usa el login).
drop policy if exists "equipo lee su fila" on equipo;
create policy "equipo lee su fila" on equipo for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Fotos: bucket público de solo lectura (las imágenes se muestran en el
-- catálogo). Subir y borrar solo desde el servidor.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;
