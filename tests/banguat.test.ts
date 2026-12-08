import { describe, expect, it } from 'vitest';
import { type Guardado, leerTipoCambioDia, resolverTipoCambio } from '../lib/banguat';

// Respuesta simulada del servicio SOAP del Banguat (TipoCambioDia). No se usa internet.
const RESPUESTA = `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body>
<TipoCambioDiaResponse xmlns="http://www.banguat.gob.gt/variables/ws/"><TipoCambioDiaResult><CambioDolar><VarDolar>
<fecha>08/12/2026</fecha><referencia>7.6518</referencia></VarDolar></CambioDolar><TotalItems>1</TotalItems></TipoCambioDiaResult></TipoCambioDiaResponse></soap:Body></soap:Envelope>`;

describe('lectura de la respuesta del Banguat', () => {
  it('lee la fecha y la referencia', () => {
    expect(leerTipoCambioDia(RESPUESTA)).toEqual({ fecha: '2026-12-08', referencia: 7.6518 });
  });
  it('fecha con un solo dígito', () => {
    expect(leerTipoCambioDia(RESPUESTA.replace('08/12/2026', '8/1/2026'))?.fecha).toBe('2026-01-08');
  });
  it('rechaza respuestas rotas o con valores absurdos', () => {
    expect(leerTipoCambioDia('<html>error</html>')).toBeNull();
    expect(leerTipoCambioDia(RESPUESTA.replace('7.6518', '0'))).toBeNull();
    expect(leerTipoCambioDia(RESPUESTA.replace('7.6518', 'abc'))).toBeNull();
  });
});

const AHORA = Date.parse('2026-12-08T18:00:00Z');
const hace = (horas: number): Guardado => ({ fecha: '2026-12-08', referencia: 7.6, creado: new Date(AHORA - horas * 3600e3).toISOString() });

function deps(o: { ultimo?: Guardado | null; banguat?: 'ok' | 'falla' | 'vacio' }) {
  const llamadas = { consultar: 0, guardado: [] as unknown[] };
  return {
    llamadas,
    d: {
      ahora: AHORA, respaldo: 7.7,
      ultimo: async () => o.ultimo ?? null,
      consultar: async () => {
        llamadas.consultar++;
        if (o.banguat === 'falla') throw new Error('sin internet');
        return o.banguat === 'vacio' ? null : leerTipoCambioDia(RESPUESTA);
      },
      guardar: async (x: unknown) => { llamadas.guardado.push(x); },
    },
  };
}

describe('qué tipo de cambio se usa', () => {
  it('si lo guardado tiene menos de 12 horas, no pregunta al Banguat', async () => {
    const { d, llamadas } = deps({ ultimo: hace(5) });
    const r = await resolverTipoCambio(d);
    expect(r).toEqual({ valor: 7.6, fecha: '2026-12-08', origen: 'guardado' });
    expect(llamadas.consultar).toBe(0);
  });
  it('pasadas 12 horas, pregunta al Banguat y lo guarda', async () => {
    const { d, llamadas } = deps({ ultimo: hace(13) });
    const r = await resolverTipoCambio(d);
    expect(r).toEqual({ valor: 7.6518, fecha: '2026-12-08', origen: 'banguat' });
    expect(llamadas.consultar).toBe(1);
    expect(llamadas.guardado).toEqual([{ fecha: '2026-12-08', referencia: 7.6518 }]);
  });
  it('si el Banguat no responde, usa el último guardado', async () => {
    const { d } = deps({ ultimo: hace(30), banguat: 'falla' });
    expect((await resolverTipoCambio(d)).origen).toBe('guardado');
    const { d: d2 } = deps({ ultimo: hace(30), banguat: 'vacio' });
    expect((await resolverTipoCambio(d2)).valor).toBe(7.6);
  });
  it('si no hay nada guardado ni responde el Banguat, usa TIPO_CAMBIO de .env.local', async () => {
    const { d } = deps({ banguat: 'falla' });
    const r = await resolverTipoCambio(d);
    expect(r.valor).toBe(7.7);
    expect(r.origen).toBe('configuracion');
  });
  it('si no se puede guardar, igual usa el valor del Banguat', async () => {
    const { d } = deps({});
    const r = await resolverTipoCambio({ ...d, guardar: async () => { throw new Error('base caída'); } });
    expect(r.origen).toBe('banguat');
  });
});
