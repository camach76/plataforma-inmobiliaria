'use client';
import { useEffect } from 'react';
import { registrarEvento } from '@/lib/cuenta/eventos';

/** No dibuja nada: al abrir la página anota una vista (o una cotización) de la propiedad. */
export function RegistroEvento({ id, tipo }: { id: string; tipo: 'vista' | 'cotizacion' }) {
  useEffect(() => { void registrarEvento(id, tipo); }, [id, tipo]);
  return null;
}

/** Enlace que anota el clic (WhatsApp o agendar) y luego abre el enlace normalmente. */
export function EnlaceEvento({ id, tipo, className, href, children }: { id: string; tipo: 'whatsapp' | 'agendar'; className?: string; href: string; children: React.ReactNode }) {
  return (
    <a className={className} target="_blank" rel="noopener noreferrer" href={href} onClick={() => { void registrarEvento(id, tipo); }}>{children}</a>
  );
}
