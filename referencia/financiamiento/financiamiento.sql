-- Pegar en Supabase > SQL Editor > New query > Run
-- Reemplaza la tabla "bancos" del paquete anterior, si ya la había creado.
drop table if exists bancos cascade;

-- Opciones de financiamiento que ve el cliente. La tasa NO la puede cambiar el cliente;
-- solo el equipo desde el panel, anotando fuente y fecha de verificación.
create table if not exists opciones_financiamiento (
  id                bigint generated always as identity primary key,
  orden             int not null default 0,
  entidad           text not null,                 -- Banco Industrial, BAM...
  producto          text not null,                 -- nombre del crédito
  tasa_q            numeric check (tasa_q between 0 and 40),    -- tasa anual en quetzales (null = no ofrece)
  tasa_usd          numeric check (tasa_usd between 0 and 40),  -- tasa anual en dólares (null = no ofrece)
  tipo_cuota        text not null default 'fija' check (tipo_cuota in ('fija', 'decreciente')),
  plazo_max_anios   int not null default 25,
  enganche_min_pct  numeric not null default 20,
  incluye_seguros   boolean not null default false,
  aplica_a          text[] not null default array['vivienda'],  -- vivienda | terreno | comercial
  nota              text,
  fuente_url        text,
  verificado        date not null,
  activo            boolean not null default true,
  unique (entidad, producto)
);

insert into opciones_financiamiento
  (orden, entidad, producto, tasa_q, tasa_usd, tipo_cuota, plazo_max_anios, enganche_min_pct, incluye_seguros, aplica_a, nota, fuente_url, verificado)
values
  (1, 'BAM', 'Bam Hogar', 7.20, 7.20, 'fija', 30, 20, true, array['vivienda','terreno'],
   'Tasa anual completa: incluye seguro de vida, incendio y daños. Moneda por confirmar con el banco.',
   'https://www.bam.com.gt/personas/prestamos/credito-hipotecario-bamhogar/', '2026-12-08'),
  (2, 'G&T Continental', 'Vivienda FHA', 7.26, null, 'fija', 30, 5, true, array['vivienda'],
   '6% variable + 1% seguro FHA + 0.26% desgravamen. Solo vivienda que califique para FHA.',
   'https://livinginguatemala.com/es/bancos/prestamo-hipotecario-guatemala-tasas-2026/', '2026-10-05'),
  (3, 'Banco Industrial', 'Crédito de vivienda · cuota nivelada', 8.50, 8.50, 'fija', 25, 20, false, array['vivienda'],
   'Tasa "desde". Hasta 80% del avalúo.',
   'https://www.corporacionbi.com/gt/bancoindustrial/creditos-banca-personal/credito-hipotecario/', '2026-12-08'),
  (4, 'Banco Industrial', 'Crédito de vivienda · cuota sobre saldos', 8.60, 8.60, 'decreciente', 25, 20, false, array['vivienda'],
   'Tasa "desde". La cuota baja cada mes.',
   'https://www.corporacionbi.com/gt/bancoindustrial/creditos-banca-personal/credito-hipotecario/', '2026-12-08'),
  (5, 'BAC Credomatic', 'Préstamo con garantía hipotecaria', 8.50, 8.50, 'fija', 30, 20, false, array['vivienda'],
   'Tasa "desde". Hasta 80% del avalúo comercial.',
   'https://www.baccredomatic.com/es-gt/personas/prestamos', '2026-12-08'),
  (6, 'Banco Promerica', 'Crédito hipotecario', 8.50, 8.00, 'fija', 25, 20, false, array['vivienda'],
   'Tasa "desde". Hasta 80% del avalúo.',
   'https://livinginguatemala.com/es/bancos/prestamo-hipotecario-guatemala-tasas-2026/', '2026-10-05'),
  (7, 'Promedio del sistema bancario', 'Promedio Banguat · préstamos de vivienda', 9.41, 7.61, 'fija', 25, 20, false, array['vivienda','terreno','comercial'],
   'Promedio de agosto 2026 (preliminar). Útil como referencia realista cuando el banco aún no ha dado su tasa.',
   'https://livinginguatemala.com/es/bancos/prestamo-hipotecario-guatemala-tasas-2026/', '2026-10-04')
on conflict (entidad, producto) do nothing;

alter table opciones_financiamiento enable row level security;

-- Estudio de mercado de rentas hecho por la AI (igual que en el paquete anterior)
create table if not exists estudios_renta (
  propiedad_id  text primary key references propiedades (id) on delete cascade,
  creado        timestamptz not null default now(),
  estado        text not null default 'listo' check (estado in ('en curso', 'listo', 'error')),
  comparables   jsonb not null default '[]',
  min_m2        numeric,
  max_m2        numeric,
  mediana_m2    numeric,
  resumen       text,
  busquedas     int not null default 0,
  error         text
);
alter table estudios_renta enable row level security;
