// Ubicación APROXIMADA por zona o colonia, solo para el mapa esquemático del PDF. Nunca direcciones exactas.

const ZONAS: Record<string, [number, number]> = {
  'zona 1': [14.6407, -90.5133], 'zona 2': [14.66, -90.515], 'zona 3': [14.628, -90.533], 'zona 4': [14.625, -90.515],
  'zona 5': [14.623, -90.5], 'zona 6': [14.656, -90.495], 'zona 7': [14.613, -90.553], 'zona 8': [14.62, -90.537],
  'zona 9': [14.603, -90.518], 'zona 10': [14.595, -90.506], 'zona 11': [14.6, -90.553], 'zona 12': [14.58, -90.54],
  'zona 13': [14.582, -90.52], 'zona 14': [14.583, -90.495], 'zona 15': [14.598, -90.488], 'zona 16': [14.605, -90.465],
  'zona 17': [14.64, -90.48], 'zona 18': [14.665, -90.495], 'zona 19': [14.65, -90.465], 'zona 21': [14.575, -90.56],
  'zona 24': [14.65, -90.533], 'zona 25': [14.633, -90.475],
  'carretera a el salvador': [14.555, -90.45], 'santa catarina pinula': [14.56, -90.49], 'san jose pinula': [14.545, -90.41],
  'fraijanes': [14.51, -90.43], 'muxbal': [14.55, -90.43], 'mixco': [14.63, -90.606], 'san cristobal': [14.615, -90.61],
  'villa nueva': [14.525, -90.588], 'antigua guatemala': [14.5586, -90.7345], 'sacatepequez': [14.5586, -90.7345],
};

const limpiar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** [latitud, longitud] aproximadas de una zona, o null si no se conoce con confianza. */
export function ubicarZona(zona: string): [number, number] | null {
  const z = limpiar(zona);
  if (!z) return null;
  const m = z.match(/zona\s*(\d{1,2})\b/);
  if (m && ZONAS[`zona ${Number(m[1])}`] && !/mixco|villa|pinula/.test(z)) return ZONAS[`zona ${Number(m[1])}`];
  for (const [k, v] of Object.entries(ZONAS)) if (!k.startsWith('zona ') && z.includes(k)) return v;
  return null;
}

export type PuntoMapa = { zona: string; x: number; y: number; cantidad: number; esSujeto: boolean };

/** Puntos en un rectángulo (ancho × alto) con margen. Devuelve [] si hay menos de 2 zonas conocidas (el mapa no serviría). */
export function puntosDeMapa(zonas: { zona: string; esSujeto?: boolean }[], ancho: number, alto: number, margen = 40): PuntoMapa[] {
  const por = new Map<string, { zona: string; pos: [number, number]; cantidad: number; esSujeto: boolean }>();
  for (const z of zonas) {
    const pos = ubicarZona(z.zona);
    if (!pos) continue;
    const llave = limpiar(z.zona);
    const e = por.get(llave) ?? { zona: z.zona, pos, cantidad: 0, esSujeto: false };
    e.cantidad++;
    e.esSujeto = e.esSujeto || !!z.esSujeto;
    por.set(llave, e);
  }
  const lista = [...por.values()];
  if (lista.length < 2) return [];
  const lats = lista.map((p) => p.pos[0]);
  const lons = lista.map((p) => p.pos[1]);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const rLat = Math.max(maxLat - minLat, 0.004);
  const rLon = Math.max(maxLon - minLon, 0.004);
  const escala = Math.min((ancho - 2 * margen) / rLon, (alto - 2 * margen) / rLat); // misma escala en x e y: no se deforma
  const offX = (ancho - rLon * escala) / 2;
  const offY = (alto - rLat * escala) / 2;
  return lista.map((p) => ({
    zona: p.zona, cantidad: p.cantidad, esSujeto: p.esSujeto,
    x: offX + (p.pos[1] - minLon) * escala,
    y: offY + (maxLat - p.pos[0]) * escala, // el norte queda arriba
  }));
}
