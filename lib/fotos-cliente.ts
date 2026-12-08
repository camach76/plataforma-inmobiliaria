import { confirmarFotos, prepararSubida } from '@/lib/acciones';
import { supabaseNavegador } from '@/lib/supabase/navegador';

export const LADO_MAXIMO = 1800;

/** Reduce la foto a 1800 px de lado mayor y la convierte a JPEG (corrige la rotación del celular). */
export async function reducirFoto(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bmp.width * escala));
  canvas.height = Math.max(1, Math.round(bmp.height * escala));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no pudo procesar la foto.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((ok, ko) =>
    canvas.toBlob((b) => (b ? ok(b) : ko(new Error('No se pudo convertir la foto.'))), 'image/jpeg', 0.85),
  );
}

export type EstadoFoto = 'pendiente' | 'subiendo' | 'ok' | 'falla';

/**
 * Sube las fotos: el servidor entrega URLs firmadas, el navegador sube cada foto ya reducida
 * directo a Supabase Storage y al final el servidor las registra (y publica si corresponde).
 */
export async function subirFotos(
  id: string,
  token: string,
  archivos: File[],
  alCambiar: (indice: number, estado: EstadoFoto) => void,
): Promise<{ ok: true; subidas: number; publicada: boolean; total: number } | { ok: false; error: string }> {
  const permiso = await prepararSubida(id, token, archivos.length);
  if (!permiso.ok) return permiso;

  const db = supabaseNavegador();
  const rutas: string[] = [];
  for (let k = 0; k < archivos.length; k++) {
    const p = permiso.permisos[k];
    if (!p) {
      alCambiar(k, 'falla'); // se pasó del máximo permitido
      continue;
    }
    alCambiar(k, 'subiendo');
    try {
      const blob = await reducirFoto(archivos[k]);
      const { error } = await db.storage.from('fotos').uploadToSignedUrl(p.path, p.token, blob, { contentType: 'image/jpeg' });
      if (error) throw error;
      rutas.push(p.path);
      alCambiar(k, 'ok');
    } catch {
      alCambiar(k, 'falla');
    }
  }
  if (!rutas.length) return { ok: false, error: 'No se pudo subir ninguna foto. Revise su conexión e intente de nuevo.' };
  const fin = await confirmarFotos(id, token, rutas);
  if (!fin.ok) return fin;
  return { ok: true, subidas: rutas.length, publicada: fin.publicada, total: fin.total };
}
