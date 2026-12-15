import { confirmarDocumento, prepararDocumento } from '@/lib/acciones';
import { supabaseNavegador } from '@/lib/supabase/navegador';

export type ArchivosPropiedad = { avaluo?: File; estudio?: File };
export type EstadoDoc = 'subiendo' | 'ok' | 'falla';

const TIPOS_MIME: Record<string, string> = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/**
 * Sube el avalúo y el estudio de mercado a un almacenamiento privado (el servidor entrega URLs firmadas).
 * Solo el equipo INMOBO puede abrirlos desde el panel.
 */
export async function subirDocumentos(
  id: string,
  token: string,
  archivos: ArchivosPropiedad,
  alCambiar: (tipo: keyof ArchivosPropiedad, estado: EstadoDoc) => void,
): Promise<void> {
  const db = supabaseNavegador();
  for (const tipo of ['avaluo', 'estudio'] as const) {
    const f = archivos[tipo];
    if (!f) continue;
    alCambiar(tipo, 'subiendo');
    try {
      const permiso = await prepararDocumento(id, token, tipo, f.name, f.size);
      if (!permiso.ok) throw new Error(permiso.error);
      const ext = f.name.toLowerCase().split('.').pop() ?? '';
      const { error } = await db.storage.from('documentos').uploadToSignedUrl(permiso.path, permiso.token, f, { contentType: TIPOS_MIME[ext] ?? 'application/octet-stream' });
      if (error) throw error;
      const fin = await confirmarDocumento(id, token, tipo, permiso.path);
      if (!fin.ok) throw new Error(fin.error);
      alCambiar(tipo, 'ok');
    } catch {
      alCambiar(tipo, 'falla');
    }
  }
}
