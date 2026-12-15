import 'server-only';

export type ResultadoCorreo = { ok: true } | { ok: false; error: string; sinLlave?: boolean };

export const correoConfigurado = () => !!process.env.RESEND_API_KEY && !!process.env.CORREO_REMITENTE;

/** Envía el PDF por correo con Resend (API REST, sin librería). Sin llave no falla: avisa con sinLlave. */
export async function enviarEstudioPorCorreo(a: { para: string; nombre: string; titulo: string; pdf: Buffer; nombreArchivo: string }): Promise<ResultadoCorreo> {
  const llave = process.env.RESEND_API_KEY;
  const remitente = process.env.CORREO_REMITENTE;
  if (!llave || !remitente) return { ok: false, error: 'Falta RESEND_API_KEY o CORREO_REMITENTE.', sinLlave: true };
  const nombre = a.nombre.replace(/[<>&]/g, '').trim();
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#1C2321;max-width:560px;margin:auto">
  <div style="background:#0F3D3E;padding:18px 24px;border-radius:12px 12px 0 0"><span style="color:#F7F5F0;font-size:20px;font-weight:700;letter-spacing:2px">INMOBO</span></div>
  <div style="background:#F7F5F0;padding:24px;border-radius:0 0 12px 12px">
    <h2 style="color:#0F3D3E;margin:0 0 10px">Su estudio de mercado INMOBO está listo</h2>
    <p>Hola${nombre ? `, ${nombre}` : ''}.</p>
    <p>Preparamos el estudio de mercado de su propiedad (${a.titulo.replace(/[<>&]/g, '')}). Lo encuentra adjunto en PDF y también en su cuenta, en <b>Mi cuenta</b>.</p>
    <p style="color:#4A5A57;font-size:13px">Es un estudio de referencia basado en anuncios públicos y propiedades INMOBO. No es un avalúo.</p>
    <p>Si quiere conversarlo, responda este correo o escríbanos por WhatsApp.</p>
    <p style="color:#4A5A57">INMOBO · Bienes Raíces Guatemala<br>Tu próximo espacio en Guatemala.</p>
  </div></div>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: remitente, to: [a.para], subject: 'Su estudio de mercado INMOBO está listo', html,
        attachments: [{ filename: a.nombreArchivo, content: a.pdf.toString('base64') }],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) return { ok: false, error: `Resend respondió ${r.status}: ${(await r.text()).slice(0, 200)}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'No se pudo enviar el correo.' };
  }
}
