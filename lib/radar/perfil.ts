import { GRID, lista, num, simbolo, v, type Respuestas, AMBIENTES, formato } from '@/lib/sintonia';
import { CAMPOS_DATOS } from '@/lib/radar/anuncios';

/** Describe el perfil del comprador en lenguaje natural para pedirle a Claude que busque. */
export function describirComprador(c: Respuestas): string {
  const op = String(v(c, '¿Busca comprar o rentar?'));
  const s = simbolo(v(c, 'Moneda de su presupuesto'));
  const min = num(c, 'Presupuesto mínimo');
  const max = num(c, 'Presupuesto máximo');
  const L: string[] = [];
  L.push(`Operación: ${op === 'Cualquiera de las dos' ? 'compra o renta' : op === 'Rentar' ? 'renta (alquiler mensual)' : 'compra'}.`);
  const tipos = lista(c, '¿Qué tipo de propiedad busca?');
  if (tipos.length) L.push(`Tipos de propiedad: ${tipos.join(', ')}.`);
  const zonas = lista(c, '¿En qué zonas o municipios sí buscaría?');
  if (zonas.length) L.push(`Zonas o municipios: ${zonas.join(', ')}.`);
  const no = lista(c, '¿Hay zonas que descarta por completo?');
  if (no.length) L.push(`Zonas que descarta: ${no.join(', ')}.`);
  if (max != null) L.push(`Presupuesto: ${min != null ? `de ${s} ${formato(min)} a ` : 'hasta '}${s} ${formato(max)}${op === 'Rentar' ? ' al mes' : ''}.`);
  const d = num(c, 'Dormitorios (mínimo)'); if (d != null) L.push(`Dormitorios: al menos ${d}.`);
  const b = num(c, 'Baños completos (mínimo)'); if (b != null) L.push(`Baños completos: al menos ${b}.`);
  const p = num(c, 'Parqueos (mínimo)'); if (p != null) L.push(`Parqueos: al menos ${p}.`);
  const m2 = num(c, 'Metros cuadrados de construcción que busca (aproximado)'); if (m2) L.push(`Construcción aproximada: ${m2} m².`);
  const ub = String(v(c, '¿Qué tipo de ubicación busca?')); if (ub && ub !== 'Me es indiferente') L.push(`Ubicación: ${ub}.`);
  const indisp = AMBIENTES.filter((a) => v(c, `${GRID} [${a}]`) === 'Indispensable');
  if (indisp.length) L.push(`Indispensables: ${indisp.join(', ')}.`);
  const dese = AMBIENTES.filter((a) => v(c, `${GRID} [${a}]`) === 'Deseable');
  if (dese.length) L.push(`Deseables: ${dese.join(', ')}.`);
  const est = lista(c, '¿En qué estado aceptaría la propiedad?'); if (est.length) L.push(`Estado aceptado: ${est.join(', ')}.`);
  if (v(c, '¿Alguien en la familia necesita accesibilidad (sin gradas, elevador)?') === 'Sí') L.push('Necesita accesibilidad (sin gradas o con elevador).');
  const pago = String(v(c, '¿Cómo pagaría la propiedad?')); if (pago && op !== 'Rentar') L.push(`Forma de pago: ${pago}.`);
  return L.join('\n');
}

/** Llaves y opciones válidas de `datos`, para que Claude use exactamente el mismo texto del formulario. */
export function describirEsquemaDatos(): string {
  return CAMPOS_DATOS.map((c) => {
    if (c.tipo === 'numero') return `- "${c.t}": número`;
    if (c.tipo === 'una') return `- "${c.t}": uno de ${JSON.stringify(c.ops)}`;
    if (c.tipo === 'varias') return `- "${c.t}": texto con opciones separadas por ", " tomadas de ${JSON.stringify(c.ops)}`;
    if (c.tipo === 'escala') return `- "${c.t}": entero de 1 a 5`;
    return `- "${c.t}": texto corto`;
  }).join('\n');
}
