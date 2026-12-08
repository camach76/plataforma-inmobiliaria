/** Dibujo de la portada: cielo, sol, volcanes y la ciudad al pie (de referencia/atrio/diseno/portada.html). */
export function Volcanes() {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0F3D3E" />
          <stop offset="0.55" stopColor="#1E5A57" />
          <stop offset="0.85" stopColor="#B98A5C" />
          <stop offset="1" stopColor="#C59B6D" />
        </linearGradient>
      </defs>
      <rect width="1440" height="760" fill="url(#cielo)" />
      <circle cx="1060" cy="470" r="70" fill="#E8D2B0" opacity="0.55" />
      <path d="M520 760 L860 300 Q880 280 900 300 L1240 760 Z" fill="#174A4A" />
      <path d="M860 300 Q880 280 900 300 L930 342 Q905 330 880 345 Q855 332 832 340 Z" fill="#E6EFEC" opacity="0.5" />
      <path d="M1020 760 L1250 400 Q1265 385 1280 400 L1440 640 L1440 760 Z" fill="#123F40" />
      <path d="M1170 760 L1330 470 Q1345 455 1360 472 L1440 600 L1440 760 Z" fill="#0F3536" />
      <path d="M1338 448 Q1350 420 1342 396 Q1365 410 1356 440 Z" fill="#9AB3AD" opacity="0.6" />
      <path d="M0 760 L0 560 L180 470 L360 560 L520 760 Z" fill="#133E3F" />
      <path d="M0 760 L0 690 L60 690 L60 662 L120 662 L120 690 L200 690 L200 650 L230 630 L260 650 L260 690 L340 690 L340 670 L420 670 L420 690 L520 690 L520 640 L545 610 L570 640 L570 690 L700 690 L700 672 L790 672 L790 690 L900 690 L900 660 L960 660 L960 690 L1080 690 L1080 676 L1180 676 L1180 690 L1300 690 L1300 664 L1360 664 L1360 690 L1440 690 L1440 760 Z" fill="#0B2C2D" />
      <rect width="1440" height="760" fill="#082627" opacity="0.28" />
    </svg>
  );
}
