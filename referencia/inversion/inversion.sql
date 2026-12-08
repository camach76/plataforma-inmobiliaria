-- Pegar en Supabase > SQL Editor > New query > Run

-- Bancos y tasas que se ofrecen en la calculadora (editables desde el panel)
create table if not exists bancos (
  id          bigint generated always as identity primary key,
  nombre      text not null unique,
  tasa_anual  numeric not null check (tasa_anual >= 0 and tasa_anual <= 40),
  plazo_max   int not null default 25,
  activo      boolean not null default true,
  notas       text,
  actualizado timestamptz not null default now()
);
insert into bancos (nombre, tasa_anual, notas) values
  ('Banco Industrial', 7, 'Tasa de la pizarra: confirmar con el banco'),
  ('BAM', 8, 'Tasa de la pizarra: confirmar con el banco'),
  ('Otro banco', 10, 'Tasa de la pizarra: confirmar')
on conflict (nombre) do nothing;

-- Estudio de mercado de rentas hecho por la AI, uno por propiedad, se renueva cada 7 días
create table if not exists estudios_renta (
  propiedad_id  text primary key references propiedades (id) on delete cascade,
  creado        timestamptz not null default now(),
  estado        text not null default 'listo' check (estado in ('en curso', 'listo', 'error')),
  comparables   jsonb not null default '[]',   -- [{url, fuente, titulo, renta, moneda, m2, renta_m2}]
  min_m2        numeric,
  max_m2        numeric,
  mediana_m2    numeric,
  resumen       text,                          -- 2 o 3 frases de la AI sobre el mercado de la zona
  busquedas     int not null default 0,
  error         text
);

alter table bancos enable row level security;
alter table estudios_renta enable row level security;
