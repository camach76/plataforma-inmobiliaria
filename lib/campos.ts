// Utilidades puras de campos (sirven igual en el servidor y en el navegador, y se prueban solas).

/** 1 vara cuadrada = 0.6987 m². */
export const VARA2_A_M2 = 0.6987;

export const soloDigitos = (s: string): string => s.replace(/\D/g, '');

/** Teléfono de Guatemala: exactamente 8 dígitos (sin el +502). Devuelve los 8 dígitos o null. */
export function telefonoGT(s: string): string | null {
  const d = soloDigitos(String(s ?? ''));
  return d.length === 8 ? d : null;
}

export const esTelefonoGT = (s: string): boolean => telefonoGT(s) !== null;

/** Correo con @ y un dominio con punto (por ejemplo nombre@correo.com). */
export function esCorreoValido(s: string): boolean {
  const t = String(s ?? '').trim();
  return t.length <= 200 && /^[^\s@]+@([^\s@.]+\.)+[A-Za-z]{2,}$/.test(t);
}

/** "1250000" → "1,250,000"; deja hasta 2 decimales si hay punto. Solo para mostrar mientras se escribe. */
export function conComas(texto: string): string {
  const limpio = String(texto ?? '').replace(/[^0-9.]/g, '');
  const [ent, ...resto] = limpio.split('.');
  const entero = ent.slice(0, 13).replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (!limpio.includes('.')) return entero;
  return `${entero || '0'}.${resto.join('').slice(0, 2)}`;
}

/** "1,250,000" → 1250000 (el número limpio que se guarda). */
export function numeroDeTexto(texto: string): number | null {
  const s = String(texto ?? '').replace(/,/g, '').trim();
  if (!s || s === '.') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Convierte varas cuadradas a metros cuadrados (2 decimales). */
export function varasAM2(varas: number): number {
  return Math.round(varas * VARA2_A_M2 * 100) / 100;
}

/** Terreno en m² sin importar si el propietario lo escribió en m² o en varas². */
export function terrenoEnM2(valor: number | null | undefined, unidad: unknown): number | null {
  if (valor == null || !Number.isFinite(valor)) return null;
  return /vara/i.test(String(unidad ?? '')) ? varasAM2(valor) : valor;
}

export const EXTENSIONES_DOCUMENTO = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'] as const;
export const MAX_BYTES_DOCUMENTO = 15 * 1024 * 1024;

/** Extensión permitida para avalúo y estudio de mercado (o null si no sirve). */
export function extensionDocumento(nombre: string): string | null {
  const e = String(nombre ?? '').toLowerCase().split('.').pop() ?? '';
  return (EXTENSIONES_DOCUMENTO as readonly string[]).includes(e) ? e : null;
}
