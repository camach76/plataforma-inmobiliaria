'use client';
import { useEffect, useRef } from 'react';

type Serie = { label: string; data: number[]; color: string };

/** Gráfica de barras con Chart.js (mismo estilo de la demo). */
export function Grafica({ etiquetas, series, horizontal = false, alto = 260, apilada = false, formato }:
  { etiquetas: string[]; series: Serie[]; horizontal?: boolean; alto?: number; apilada?: boolean; formato?: (n: number) => string }) {
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let grafica: import('chart.js').Chart | undefined;
    let vivo = true;
    (async () => {
      const { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } = await import('chart.js');
      if (!vivo || !lienzo.current) return;
      Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);
      const ejeValor = { beginAtZero: true, stacked: apilada, ticks: { precision: 0, callback: formato ? (v: string | number) => formato(Number(v)) : undefined, color: '#4A5A57', font: { size: 12 } }, grid: { color: '#E6E1D7' }, border: { display: false } };
      const ejeCat = { stacked: apilada, ticks: { color: '#4A5A57', font: { size: 12 } }, grid: { display: false }, border: { color: '#DCD6CA' } };
      grafica = new Chart(lienzo.current, {
        type: 'bar',
        data: {
          labels: etiquetas,
          datasets: series.map((s) => ({
            label: s.label, data: s.data, backgroundColor: s.color, borderRadius: 4, borderSkipped: 'start' as const,
            borderColor: '#ffffff', borderWidth: 2, barPercentage: 0.8, categoryPercentage: 0.62, maxBarThickness: 22,
          })),
        },
        options: {
          indexAxis: horizontal ? 'y' : 'x', responsive: true, maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: false }, tooltip: { callbacks: formato ? { label: (c: { dataset: { label?: string }; parsed: { x: number | null; y: number | null } }) => `${c.dataset.label}: ${formato(Number((horizontal ? c.parsed.x : c.parsed.y) ?? 0))}` } : undefined, backgroundColor: '#1C2321', padding: 10, cornerRadius: 8, boxPadding: 4 } },
          scales: horizontal ? { x: ejeValor, y: ejeCat } : { x: ejeCat, y: ejeValor },
        },
      });
    })();
    return () => { vivo = false; grafica?.destroy(); };
  }, [etiquetas, series, horizontal, apilada, formato]);

  return <div className="chart-wrap" style={{ height: alto }}><canvas ref={lienzo} role="img" aria-label={series.map((s) => s.label).join(' y ')} /></div>;
}
