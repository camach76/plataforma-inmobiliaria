# Prompt para Claude Code · rediseño ATRIO

Copie la carpeta `atrio` dentro de `referencia/` de su proyecto (debe quedar `referencia/atrio/`) y pegue esto en Claude Code:

```
Vamos a aplicar la nueva marca ATRIO y el nuevo diseño a toda la plataforma, SIN cambiar cómo funciona nada. Todo está en referencia/atrio/:
- MARCA.md: colores, tipografías, logos y reglas. Es la fuente de verdad.
- brand/: los logos oficiales en SVG.
- diseno/portada.png, ficha-propiedad.png y portada-celular.png: cómo debe verse. Ábrelas y míralas antes de empezar.
- diseno/*.html: el mismo diseño en HTML, para copiar medidas, espacios, tamaños de letra y el dibujo de los volcanes de la portada.

1. MARCA
   - Copia los SVG de referencia/atrio/brand/ a public/brand/.
   - Cambia el nombre en todo el sitio a ATRIO (NEXT_PUBLIC_MARCA=ATRIO en .env.local y en Vercel; quita cualquier "CONSULT-US" que quede en el código).
   - Favicon e ícono: atrio-isotipo-favicon.svg (app/icon.svg) y, para iPhone, un PNG de 180×180 generado del mismo isotipo sobre fondo marfil.
   - Imagen al compartir links (WhatsApp, Facebook): con next/og, 1200×630. En la ficha de cada propiedad: foto principal, cintillo inferior jade con precio, zona y logo. En el resto: fondo jade, logo en versión oscura y el eslogan.
   - Título y descripción del sitio: "ATRIO · Bienes Raíces Guatemala" y "Tu próximo espacio en Guatemala."

2. ESTILO GLOBAL
   - Pon las variables de MARCA.md en globals.css y úsalas en todo; quita los colores viejos.
   - Tipografías con next/font: Plus Jakarta Sans (600, 700) para títulos y precios, Inter (400, 500) para texto.
   - Fondo general marfil, tarjetas blancas, botones de acción esmeralda; sobre fondo jade el botón principal va en champán.

3. PÁGINAS PÚBLICAS (igual a las imágenes)
   - Portada: barra transparente sobre la portada con el logo horizontal oscuro, menú, selector Q/US$ y botón "Encontrar mi Sintonía"; portada jade con los volcanes (copia el SVG de diseno/portada.html), etiqueta del eslogan, título grande, subtítulo y buscador blanco con pestañas Comprar / Rentar / Invertir conectado a los filtros reales del catálogo. Luego: sección Sintonía, Propiedades destacadas (propiedades reales publicadas), Explore por zona, Para inversionistas, banda champán para propietarios y pie de página oscuro.
   - Explore por zona: usa la foto principal de una propiedad publicada en esa zona; si no hay, un fondo de color con el nombre. Cada tarjeta lleva al catálogo filtrado por esa zona.
   - Tarjetas de propiedad: foto 4:3, etiquetas, zona, título, precio grande en esmeralda y datos (dormitorios, baños, parqueos, m²).
   - Ficha de propiedad: galería (una grande y dos o cuatro pequeñas), etiquetas, título, ubicación, cuatro datos clave, "Lo que dice el propietario", ambientes, el cotizador con sus pestañas y la tarjeta lateral con precio, precio por m², "Me interesa", "Agendar visita" y "Calcular mi cuota".
   - Formularios (/sintonia y /vender), cotizador, subir fotos y login: mismos colores, tipografías y componentes.
   - Todo debe verse bien en celular (como diseno/portada-celular.png): menú plegable, buscador en columna, tarjetas a lo ancho.

4. PANEL
   - Mismo sistema de colores y tipografías: barra jade con el logo horizontal oscuro, fondo marfil, tarjetas blancas. Las gráficas con colores que se distingan entre sí y con buen contraste.

5. REGLAS
   - No cambies lógica, cálculos, base de datos ni rutas: solo diseño.
   - Contraste mínimo 4.5:1 en textos; botones de al menos 44 px de alto en celular.
   - Los textos al público siguen hablando de "usted"; el eslogan queda "Tu próximo espacio en Guatemala." tal cual.

Al terminar corre npm test y npm run build, toma capturas de la portada, una ficha y la portada en celular para comparar con las de referencia/atrio/diseno/, corrige lo que no se parezca, y sube los cambios a GitHub.
```
