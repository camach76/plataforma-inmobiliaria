/** Anillo del Índice de Sintonía (0 a 100). */
export function Anillo({ score, size = 52, blanco = false }: { score: number; size?: number; blanco?: boolean }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? 'var(--good)' : 'var(--brass)';
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
        strokeDasharray={`${(c * score) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" fontSize={Math.round(size * 0.27)}
        fill={blanco ? '#ffffff' : 'currentColor'}>{score}</text>
    </svg>
  );
}
