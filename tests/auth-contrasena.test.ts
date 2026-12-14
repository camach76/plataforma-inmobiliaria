import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerEnlace, revisarContrasenas, traeEnlaceDeAuth } from '@/lib/auth/enlace';
import { esSesionConContrasena } from '@/lib/panel/sesion-equipo';

const leer = (r: string) => readFileSync(r, 'utf8');
const TOKEN = 'a'.repeat(30);

describe('Enlaces de invitación y recuperación de Supabase', () => {
  it('invitación del panel: la sesión viene en el #', () => {
    expect(leerEnlace('', `#access_token=${TOKEN}&refresh_token=abcde&expires_in=3600&token_type=bearer&type=invite`))
      .toEqual({ via: 'tokens', accessToken: TOKEN, refreshToken: 'abcde', tipo: 'invite' });
  });
  it('recuperación: en el # o con código', () => {
    expect(leerEnlace('', `#access_token=${TOKEN}&refresh_token=abcde&type=recovery`)).toMatchObject({ via: 'tokens', tipo: 'recovery' });
    expect(leerEnlace('?code=abc12345', '')).toEqual({ via: 'code', code: 'abc12345' });
  });
  it('plantilla personalizada con token_hash', () => {
    expect(leerEnlace('?token_hash=hash12345&type=recovery', '')).toEqual({ via: 'hash', tokenHash: 'hash12345', tipo: 'recovery' });
    expect(leerEnlace('?token_hash=hash12345&type=invite', '')).toMatchObject({ via: 'hash', tipo: 'invite' });
  });
  it('no sirve para otros tipos de enlace (magic link, registro, etc.)', () => {
    expect(leerEnlace('', `#access_token=${TOKEN}&refresh_token=abcde&type=magiclink`).via).toBe('error');
    expect(leerEnlace('?token_hash=hash12345&type=signup', '').via).toBe('error');
  });
  it('enlace vencido o usado', () => {
    const e = leerEnlace('', '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
    expect(e.via).toBe('error');
  });
  it('sin nada: ninguno', () => {
    expect(leerEnlace('', '')).toEqual({ via: 'ninguno' });
    expect(leerEnlace('?x=1', '#otra')).toEqual({ via: 'ninguno' });
  });
  it('la portada reconoce un enlace de Supabase y lo manda a la página correcta', () => {
    expect(traeEnlaceDeAuth(`#access_token=${TOKEN}&refresh_token=a&type=invite`)).toBe(true);
    expect(traeEnlaceDeAuth(`#access_token=${TOKEN}&refresh_token=a&type=recovery`)).toBe(true);
    expect(traeEnlaceDeAuth('#error=access_denied&error_code=otp_expired')).toBe(true);
    expect(traeEnlaceDeAuth(`#access_token=${TOKEN}&type=magiclink`)).toBe(false);
    expect(traeEnlaceDeAuth('')).toBe(false);
    expect(traeEnlaceDeAuth('#seccion')).toBe(false);
  });
});

describe('Contraseña nueva', () => {
  it('mínimo 8 caracteres, y las dos iguales', () => {
    expect(revisarContrasenas('1234567', '1234567')).toMatch(/al menos 8/);
    expect(revisarContrasenas('12345678', '12345678')).toBeNull();
    expect(revisarContrasenas('12345678', '12345679')).toMatch(/no son iguales/);
    expect(revisarContrasenas('x'.repeat(73), 'x'.repeat(73))).toMatch(/72/);
  });
});

describe('Páginas y acciones', () => {
  it('después de guardar entra con contraseña (la única sesión que abre /panel) y manda al panel', () => {
    const a = leer('lib/auth/acciones.ts');
    expect(a).toContain('signInWithPassword');
    expect(a).toContain("redirect(fila ? '/panel' : '/mi-cuenta')");
    expect(a).toContain('revisarContrasenas');
    // una sesión abierta solo por el enlace (otp) NO abre el panel
    expect(esSesionConContrasena({ app_metadata: { provider: 'email' } }, `x.${Buffer.from(JSON.stringify({ amr: [{ method: 'otp' }] })).toString('base64url')}.y`)).toBe(false);
  });
  it('la recuperación no revela si el correo es del equipo', () => {
    const a = leer('lib/auth/acciones.ts');
    expect(a).toContain("flowType: 'implicit'");
    expect(a).toMatch(/return \{ ok: true \};\s*\}\s*$/);
  });
  it('/login tiene el enlace y la portada deriva los enlaces de Supabase', () => {
    expect(leer('components/panel/FormLogin.tsx')).toContain('¿Olvidó su contraseña?');
    expect(leer('app/layout.tsx')).toContain('RedirigirEnlaceAuth');
    expect(leer('app/auth/nueva-contrasena/page.tsx')).toContain('FormNuevaContrasena');
  });
  it('el panel sigue exigiendo estar en la tabla equipo (definir contraseña no da acceso)', () => {
    expect(leer('lib/panel/auth.ts')).toContain(".from('equipo')");
  });
});
