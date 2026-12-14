// Código puro: entender los enlaces de invitación y de recuperación que manda Supabase, y revisar la contraseña nueva.

export const MIN_CONTRASENA = 8;
export const MAX_CONTRASENA = 72; // límite real de Supabase (bcrypt)

export type TipoEnlace = 'invite' | 'recovery';
export type Enlace =
  | { via: 'tokens'; accessToken: string; refreshToken: string; tipo: TipoEnlace } // el enlace trae la sesión en el # (invitación del panel)
  | { via: 'code'; code: string } // flujo con código
  | { via: 'hash'; tokenHash: string; tipo: TipoEnlace } // plantilla de correo personalizada
  | { via: 'error'; mensaje: string }
  | { via: 'ninguno' };

const MENSAJE_VENCIDO = 'El enlace venció o ya se usó. Pida uno nuevo con «¿Olvidó su contraseña?» en la entrada del equipo.';

const esTipo = (t: string | null): t is TipoEnlace => t === 'invite' || t === 'recovery';

/** Lee ?query y #hash de la dirección. Solo acepta invitaciones y recuperaciones. */
export function leerEnlace(search: string, hash: string): Enlace {
  const q = new URLSearchParams(search.replace(/^\?/, ''));
  const h = new URLSearchParams(hash.replace(/^#/, ''));
  if (h.get('error') || h.get('error_code') || q.get('error') || q.get('error_code')) return { via: 'error', mensaje: MENSAJE_VENCIDO };

  const access = h.get('access_token');
  const refresh = h.get('refresh_token');
  if (access && refresh) {
    const tipo = h.get('type');
    return esTipo(tipo) ? { via: 'tokens', accessToken: access, refreshToken: refresh, tipo } : { via: 'error', mensaje: 'Este enlace no sirve para definir una contraseña.' };
  }
  const tokenHash = q.get('token_hash');
  const tipoQ = q.get('type');
  if (tokenHash) return esTipo(tipoQ) ? { via: 'hash', tokenHash, tipo: tipoQ } : { via: 'error', mensaje: 'Este enlace no sirve para definir una contraseña.' };
  const code = q.get('code');
  if (code) return { via: 'code', code };
  return { via: 'ninguno' };
}

/** ¿Esta dirección trae algo de un enlace de Supabase? (para llevarla desde la portada a la página correcta) */
export function traeEnlaceDeAuth(hash: string): boolean {
  const h = new URLSearchParams(hash.replace(/^#/, ''));
  if (h.get('access_token') && esTipo(h.get('type'))) return true;
  return !!h.get('error_code') && /otp|expired|access_denied/.test(`${h.get('error_code')} ${h.get('error')}`);
}

/** Texto del problema, o null si la contraseña está bien. */
export function revisarContrasenas(a: string, b: string): string | null {
  if (a.length < MIN_CONTRASENA) return `La contraseña debe tener al menos ${MIN_CONTRASENA} caracteres.`;
  if (a.length > MAX_CONTRASENA) return `La contraseña no puede pasar de ${MAX_CONTRASENA} caracteres.`;
  if (a !== b) return 'Las dos contraseñas no son iguales.';
  return null;
}
