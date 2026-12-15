/** Anillo del Índice de Sintonía (0 a 100). Con `signo` muestra un símbolo (por ejemplo "?") en vez del número. */
export function Anillo({ score, size = 52, blanco = false, signo }: { score: number; size?: number; blanco?: boolean; signo?: string }) {
  const grosor = size >= 90 ? 10 : size >= 60 ? 7 : 6;
  const r = size / 2 - grosor / 2;
  const c = 2 * Math.PI * r;
  const lleno = signo ? 0.22 : score / 100;
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={signo ? 'Sintonía' : `${score} de Sintonía`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--inmobo-line-strong)" strokeWidth={grosor} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--inmobo-cta)" strokeWidth={grosor} strokeLinecap="round"
        strokeDasharray={`${c * lleno} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="52%" textAnchor="middle" dominantBaseline="middle" fontSize={Math.round(size * 0.27)} fontWeight="700"
        fill={blanco ? '#ffffff' : 'var(--inmobo-text)'}>{signo ?? score}</text>
    </svg>
  );
}
