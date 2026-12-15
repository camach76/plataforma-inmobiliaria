/** Mini gráfico de barras: vistas de la ficha por semana (de la más vieja a la actual). Se dibuja en el servidor. */
export function GraficoSemanas({ valores }: { valores: number[] }) {
  const max = Math.max(1, ...valores);
  const ancho = 320;
  const alto = 110;
  const base = 92;
  const paso = ancho / valores.length;
  const barra = paso * 0.62;
  const resumen = `Vistas por semana, de la más antigua a la actual: ${valores.join(', ')}`;
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={resumen}>
      <line x1="0" x2={ancho} y1={base} y2={base} stroke="var(--inmobo-line-strong)" />
      {valores.map((v, k) => {
        const h = v === 0 ? 2 : Math.max(4, (v / max) * (base - 22));
        const x = k * paso + (paso - barra) / 2;
        const actual = k === valores.length - 1;
        return (
          <g key={k}>
            <rect x={x} y={base - h} width={barra} height={h} rx="4" fill={actual ? 'var(--inmobo-cta)' : 'var(--inmobo-jade-2)'} opacity={actual ? 1 : 0.55} />
            <text x={x + barra / 2} y={base - h - 5} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--inmobo-text)">{v}</text>
            <text x={x + barra / 2} y={alto - 3} textAnchor="middle" fontSize="9.5" fill="var(--inmobo-muted)">{actual ? 'Esta' : `-${valores.length - 1 - k}`}</text>
          </g>
        );
      })}
    </svg>
  );
}
