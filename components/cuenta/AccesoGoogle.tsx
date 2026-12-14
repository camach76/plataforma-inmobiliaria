import { BotonGoogle } from '@/components/cuenta/BotonGoogle';

/** Pantalla de "entre con su cuenta" para /mi-cuenta y /exclusivas. */
export function AccesoGoogle({ disponible, siguiente, eyebrow, titulo, texto, boton, errorLogin }: {
  disponible: boolean; siguiente: string; eyebrow: string; titulo: string; texto: string; boton: string; errorLogin?: boolean;
}) {
  return (
    <div className="acceso">
      <div className="caja">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{titulo}</h1>
        <p>{texto}</p>
        {errorLogin && <div className="err" role="alert" style={{ marginBottom: 12 }}>No pudimos entrar con Google. Intente de nuevo.</div>}
        <BotonGoogle disponible={disponible} siguiente={siguiente} texto={boton} />
      </div>
    </div>
  );
}
