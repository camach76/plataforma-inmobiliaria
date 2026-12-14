// Código puro: a dónde se vuelve después de entrar con Google.

/** Solo rutas internas del sitio. Cualquier otra cosa (otro dominio, //, \, /panel) cae en la ruta por defecto. */
export function rutaSegura(destino: unknown, porDefecto = '/mi-cuenta'): string {
  if (typeof destino !== 'string' || destino.length === 0 || destino.length > 300) return porDefecto;
  if (!destino.startsWith('/') || destino.startsWith('//') || destino.includes('\\') || /[\u0000-\u001f]/.test(destino)) return porDefecto;
  if (/^\/(panel|login)(\/|\?|#|$)/.test(destino)) return porDefecto; // la entrada del equipo es aparte
  return destino;
}

/** Agrega ?login=ok|error al destino, para que la página sepa que se vuelve de Google. */
export function conResultadoLogin(destino: string, resultado: 'ok' | 'error'): string {
  const [ruta, hash = ''] = destino.split('#');
  const sep = ruta.includes('?') ? '&' : '?';
  return `${ruta}${sep}login=${resultado}${hash ? `#${hash}` : ''}`;
}

/** Escapa % _ \\ para usar un correo dentro de un "like" sin que sus guiones bajos cuenten como comodín. */
export function escaparLike(texto: string): string {
  return texto.replace(/[\\%_]/g, (c) => '\\' + c);
}
