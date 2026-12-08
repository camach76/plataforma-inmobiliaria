# Prompt para Claude Code · Cotizador por propiedad y análisis de inversión

Antes: pegue `inversion.sql` en Supabase (SQL Editor → New query → Run).

Copie y pegue esto en Claude Code:

```
Vamos a cambiar el cotizador y agregar el análisis de inversión. Todo está en referencia/inversion/:
- inversion.ts: la lógica probada. Cópiala a lib/inversion.ts SIN cambiar los cálculos (usa lib/cotizador.ts).
- inversion.test.ts: cópiala a tests/. Debe pasar con npm test.
- inversion.sql: ya lo corrí en Supabase (tablas bancos y estudios_renta).
- pizarra.jpg: el boceto de lo que quiero.

1. COTIZADOR POR PROPIEDAD
   - El cotizador ya no es libre: siempre es de una propiedad. Ruta /propiedad/[id]/cotizar. La página /cotizador muestra un selector con las propiedades publicadas en venta y lleva a esa ruta.
   - El precio y los m² de construcción salen de la propiedad y NO se pueden editar: se muestran fijos junto con el precio por m² (precio ÷ m²).
   - Dos pestañas: "Para vivir" (el cotizador que ya existe, con precio fijo) y "Como negocio" (punto 2).
   - Si la propiedad no tiene m² de construcción, la pestaña "Como negocio" se oculta.

2. PESTAÑA "COMO NEGOCIO" (usa analizarInversion y recomendarRenta)
   - Fijo arriba: precio, m² de construcción y precio por m².
   - El cliente mueve: enganche (monto y %), banco (de la tabla bancos, pone la tasa; la tasa también se puede escribir a mano), plazo, tipo de cuota (fija como los bancos, o decreciente), mantenimiento mensual, otros gastos mensuales (IUSI, seguro), meses vacíos al año (vacancia, 8 % ≈ 1 mes), administración %, gastos de compra % y plusvalía anual %.
   - Deslizador grande "Renta por m² que quiere probar", que arranca en la renta recomendada. Sobre el deslizador se marcan: la renta de equilibrio, la recomendada y el rango del mercado (franja).
   - Resultados al instante: cuota del banco, mantenimiento y otros gastos, total de gastos al mes, renta al mes, lo que le queda al mes (flujo), retorno anual sobre su inversión, años para recuperar la inversión, cap rate, cuánto de la cuota es capital (patrimonio que se queda) y el valor estimado al final del plazo con la plusvalía.
   - Semáforo con texto (no solo color): "Rentable", "Justo" o "No se paga sola".
   - Si no se paga sola, mostrar: "Para que US$X por m² cubra todo, el enganche tendría que ser US$Y" (engancheNecesario).
   - Tabla por año (como la pizarra): intereses, capital, cuota, renta, gastos y flujo.
   - Tarjeta de resumen arriba de todo, que se actualiza al mover cualquier valor, por ejemplo:
     "Si le interesa esta propiedad como negocio, nuestra recomendación es rentarla a US$23 por m² (US$4,600 al mes). Con enganche de US$100,000 y el Banco Industrial al 7 % a 10 años, su cuota es US$3,483 y el mantenimiento US$500. Le quedarían US$... al mes, un retorno de ...% al año sobre lo que invierte."
     Debajo, las 2 o 3 frases del estudio de mercado de la AI y cuántos anuncios comparables encontró.
   - Botones: "Enviar este análisis por WhatsApp" (resumen con los números) y "Copiar link" (valores en la dirección).
   - Aviso: "Análisis de referencia. No es asesoría financiera ni oferta de crédito; tasas y condiciones sujetas a cada banco."

3. ESTUDIO DE MERCADO CON AI (lib/inversion/mercado.ts)
   - La primera vez que alguien abre "Como negocio" de una propiedad, o al publicarse, el servidor llama a la Claude API con web_search (dominios de fuentes_radar activos, max_uses 3, país GT) y pide anuncios de RENTA vigentes de propiedades parecidas (mismo tipo, misma zona, tamaño parecido), con url, renta mensual, moneda y m².
   - Valida con zod. Calcula renta por m² de cada anuncio, convierte moneda con TIPO_CAMBIO, descarta los que no traen m² o renta, y saca mínimo, máximo y mediana EN EL CÓDIGO (no confíes en números agregados por la AI). Pide también 2 o 3 frases de resumen del mercado de la zona.
   - Guarda en estudios_renta. Se reutiliza 7 días; después se renueva. Nunca más de un estudio por propiedad cada 7 días, aunque muchas personas abran la página (así el costo queda controlado).
   - Mientras se hace, mostrar "Estudiando el mercado de la zona…" y dejar usar la calculadora con la renta sugerida por números (sin mercado).
   - En el panel, en cada propiedad: ver el estudio, sus comparables con links y un botón "Actualizar estudio".

4. PANEL: una pantalla /panel/bancos para editar bancos y tasas.

Al terminar corre npm test y npm run build, dime cómo probarlo con una propiedad de ejemplo y sube los cambios a GitHub.
```
