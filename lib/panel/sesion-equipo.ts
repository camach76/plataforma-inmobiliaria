// Código puro: ¿esta sesión es de alguien que entró con correo y contraseña?
// Una cuenta de Google NUNCA debe abrir el panel, ni aunque su correo coincida con el de alguien del equipo
// (Supabase une las identidades con el mismo correo en un solo usuario; por eso se mira CÓMO entró, no solo QUIÉN es).

type Amr = { method?: string }[] | string[] | undefined;

export type UsuarioMinimo = { app_metadata?: { provider?: string } | null };

/** Lee la parte de datos de un token JWT (sin verificarlo: el token ya se validó con getUser). */
export function leerJwt(token: string | null | undefined): Record<string, unknown> | null {
  if (!token) return null;
  const partes = token.split('.');
  if (partes.length < 2) return null;
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const texto = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('binary');
    const json = decodeURIComponent(Array.from(texto, (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** true solo si la sesión se abrió con contraseña (y no con Google u otro proveedor). */
export function esSesionConContrasena(usuario: UsuarioMinimo | null | undefined, token: string | null | undefined): boolean {
  if (!usuario) return false;
  const jwt = leerJwt(token);
  const amr = jwt?.amr as Amr;
  if (Array.isArray(amr) && amr.length) {
    const metodos = (amr as (string | { method?: string })[]).map((a) => (typeof a === 'string' ? a : a?.method ?? ''));
    if (metodos.some((m) => m === 'oauth' || m === 'sso/saml' || m === 'otp' || m === 'magiclink')) return false;
    return metodos.includes('password');
  }
  // Sin dato de cómo entró: solo se acepta si la cuenta es de correo y contraseña
  return usuario.app_metadata?.provider === 'email';
}
