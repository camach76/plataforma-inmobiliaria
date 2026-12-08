# ATRIO · guía de marca para la página

Nombre: **ATRIO** · Descriptor: **Bienes Raíces Guatemala** · Eslogan: **Tu próximo espacio en Guatemala.**

## Logos (carpeta brand/)

| Archivo | Dónde se usa |
|---|---|
| atrio-logo-horizontal.svg | Fondos claros: encabezado claro, correos, documentos |
| atrio-logo-horizontal-oscuro.svg | Fondos oscuros: barra de navegación sobre la portada, pie de página, panel |
| atrio-logo-principal.svg | Versión vertical en fondos claros (login, página de error) |
| atrio-logo-modo-oscuro.svg | Versión vertical en fondos oscuros |
| atrio-isotipo-favicon.svg | Favicon, ícono de la app, pines del mapa |
| atrio-logo-avatar-redes.svg | Imagen para compartir y redes (tiene fondo marfil) |

Reglas: altura mínima del logo horizontal 36 px; no deformar, no cambiar colores, no ponerle sombras; dejar aire alrededor (al menos la altura de la "A" del isotipo).

## Colores (regla 60-30-10)

```css
:root {
  --atrio-primary: #0F3D3E;   /* Jade Profundo: barra, portada, secciones oscuras, títulos */
  --atrio-accent: #C59B6D;    /* Terracota Champán: etiquetas, íconos, bordes destacados, botón principal sobre fondo oscuro */
  --atrio-bg: #F7F5F0;        /* Marfil Piedra: fondo general */
  --atrio-surface: #FFFFFF;   /* Tarjetas, buscador, formularios */
  --atrio-text: #1C2321;      /* Pizarra Volcánica: texto, precios, pie de página */
  --atrio-cta: #1B7A6E;       /* Esmeralda Activo: botones de acción sobre fondos claros */
  --atrio-cta-hover: #145E54;
  --atrio-stone: #EFEBE3;     /* Bandas alternas y cajas de datos (derivado del marfil) */
  --atrio-line: #E6E1D7;      /* Bordes suaves */
  --atrio-muted: #4A5A57;     /* Texto secundario (contraste AA sobre marfil y blanco) */
}
```

- Sobre fondo jade, el botón principal va en champán con texto Pizarra (el esmeralda no se distingue del jade).
- Texto sobre champán: siempre Pizarra #1C2321, nunca blanco.

## Tipografía (Google Fonts)

- Títulos, logotipo y precios: **Plus Jakarta Sans** 600 y 700.
- Texto, filtros y fichas técnicas: **Inter** 400 y 500.

## Estilo

- Esquinas redondeadas: tarjetas 20 px, botones tipo píldora, campos 12 px.
- Sombras suaves y largas solo en tarjetas y buscador; nada de degradados de colores fuertes (el cielo de la portada es la única excepción).
- Las fotos de las propiedades son las protagonistas: tarjetas con foto grande 4:3, precio grande en esmeralda.
- Etiquetas tipo píldora: "Nueva", "En renta", "Exclusivo", "En planos", "N compradores en sintonía".
- Íconos de trazo fino, nunca emojis.
