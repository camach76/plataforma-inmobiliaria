-- =====================================================================
-- FASE 1 · Formulario del propietario (cambios de la reunión con INMOBO)
-- Pegar completo en Supabase > SQL Editor > New query > Run
-- Se puede correr más de una vez sin problema (IF NOT EXISTS) y no borra nada.
-- =====================================================================

-- Cómo se publica: 'abierta' (sale en el catálogo) o 'exclusiva' (servicio completo INMOBO, no sale en lo público)
alter table propiedades
  add column if not exists visibilidad text not null default 'abierta';

-- Solo dos valores permitidos (se agrega una vez)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'propiedades_visibilidad_check') then
    alter table propiedades
      add constraint propiedades_visibilidad_check check (visibilidad in ('abierta', 'exclusiva'));
  end if;
end $$;

-- Renta mensual cuando la propiedad se vende y se renta ("Cualquiera de las dos")
alter table propiedades add column if not exists precio_renta   numeric;
alter table propiedades add column if not exists moneda_renta   text;

-- Fotos: el propietario eligió subirlas después / quiere que INMOBO tome fotos profesionales
alter table propiedades add column if not exists fotos_despues       boolean not null default false;
alter table propiedades add column if not exists fotos_profesionales boolean not null default false;

-- Documentos privados (ruta dentro del bucket "documentos"): avalúo y estudio de mercado
alter table propiedades add column if not exists avaluo_archivo  text;
alter table propiedades add column if not exists estudio_archivo text;

-- Las propiedades que ya estaban marcadas como "privada" con la pregunta vieja pasan a 'exclusiva'.
-- (Las demás quedan 'abierta'.) Es seguro correrlo otra vez.
update propiedades
   set visibilidad = 'exclusiva'
 where privado = true
   and visibilidad <> 'exclusiva';

create index if not exists propiedades_visibilidad_idx on propiedades (visibilidad);

-- Bucket PRIVADO para avalúos y estudios (no se ven en público; el panel los abre con enlace temporal)
insert into storage.buckets (id, name, public, file_size_limit)
values ('documentos', 'documentos', false, 15728640)
on conflict (id) do nothing;
