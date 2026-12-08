# Cotizador · cómo instalarlo

1. Copie esta carpeta `cotizador` dentro de la carpeta `referencia` de su proyecto. Debe quedar `referencia/cotizador/`.
2. Abra `PROMPT.md`, copie el texto del recuadro y péguelo en Claude Code.
3. Cuando Claude Code termine y suba los cambios a GitHub, Vercel publica solo. Revise en Deployments que diga Ready.

Nota: la lógica coincide con su Excel en 117 de 120 meses. En los otros 3 la diferencia es del Excel: cuenta 29 días en febrero de 2027 (no es bisiesto) y 28 en febrero de 2028 y 2032 (sí lo son). El cotizador usa los días reales del calendario.
