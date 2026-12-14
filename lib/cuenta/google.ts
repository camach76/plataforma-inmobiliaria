import 'server-only';

let guardado: { valor: boolean; hasta: number } | null = null;

/**
 * ¿Ya está activado Google en Supabase (Authentication → Providers)? Se le pregunta a Supabase y se recuerda 1 minuto.
 * Si no se puede saber, se dice que no: el sitio sigue funcionando sin el botón.
 */
export async function googleDisponible(): Promise<boolean> {
  if (guardado && guardado.hasta > Date.now()) return guardado.valor;
  let valor = false;
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const llave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && llave) {
      const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: llave }, signal: AbortSignal.timeout(3000), cache: 'no-store' });
      if (r.ok) {
        const j = (await r.json()) as { external?: { google?: boolean } };
        valor = j.external?.google === true;
      }
    }
  } catch {
    valor = false;
  }
  guardado = { valor, hasta: Date.now() + 60_000 };
  return valor;
}
