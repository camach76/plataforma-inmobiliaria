Cambia la portada de la página principal para usar esta foto en lugar del dibujo de los volcanes. Todo está en referencia/portada/:
- portada-volcanes.webp y portada-volcanes.jpg: la foto (Volcán de Fuego en erupción con el Acatenango).
- portada-con-foto.png y portada-con-foto-celular.png: cómo debe verse en computadora y en celular. Míralas antes de empezar.
- portada-referencia.html: la sección del diseño con las capas exactas (foto, velo jade de izquierda a derecha y velo inferior).

Haz:
1. Copia la foto a public/portada/ y muéstrala con next/image (prioridad de carga, sizes="100vw", texto alternativo: "Volcán de Fuego en erupción junto al Acatenango, Guatemala").
2. En computadora: la foto ocupa el 78% derecho de la portada (object-fit: cover, object-position 40% 35%), con el velo jade que va de sólido a la izquierda a transparente hacia la derecha, y un velo jade abajo para que el buscador resalte. El título queda a la izquierda con ancho máximo de 640 px, para que la erupción se vea completa a la derecha.
3. En celular: la foto arriba a todo lo ancho y el velo jade de arriba hacia abajo, como en portada-con-foto-celular.png.
4. Quita el dibujo SVG de los volcanes de la portada.
5. Usa la misma foto como fondo de la imagen para compartir links (next/og) de la página principal, con el velo jade y el logo oscuro.

Corre npm run build, toma captura de la portada en computadora y en celular, compárala con las de referencia y sube los cambios a GitHub.
