Vamos a arreglar el cotizador, poner los bancos fijos y agregar el análisis de inversión. Todo está en referencia/financiamiento/ (yo ya corrí financiamiento.sql en Supabase). Mira pizarra.jpg para ver la idea.

1. LÓGICA
   - Copia referencia/financiamiento/inversion.ts a lib/inversion.ts y inversion.test.ts a tests/, SIN cambiar los cálculos. Deben pasar con npm test.

2. COTIZADOR SIEMPRE DE UNA PROPIEDAD
   - Ruta /propiedad/[id]/cotizar. /cotizador muestra un selector de propiedades publicadas en venta y lleva ahí.
   - El precio, la moneda y los m² de construcción salen de la propiedad y NO se pueden editar. Se muestran fijos, junto con el precio por m² (precio ÷ m² de construcción).
   - Dos pestañas: "Para vivir" y "Como negocio". Si la propiedad no tiene m² de construcción, se oculta "Como negocio".

3. FINANCIAMIENTO (tabla opciones_financiamiento)
   - Selector "¿Cómo va a financiar?" con las opciones activas de la tabla en su orden, y al final "Préstamo privado, financiera o cooperativa" y "Pago al contado".
   - Para la propiedad muestra solo las opciones cuyo aplica_a incluye su tipo (Casa, Casa en condominio y Apartamento = vivienda; Terreno = terreno; Local u oficina y Finca = comercial) y que tengan tasa en su moneda (tasa_q o tasa_usd).
   - Con un banco: la tasa y el tipo de cuota quedan FIJOS (no editables). El cliente solo elige el plazo (hasta plazo_max_anios) y el enganche (desde enganche_min_pct). Debajo: "Tasa publicada por [entidad], verificada el [fecha]. La tasa final la define el banco según su perfil.", la nota, "incluye seguros" si aplica y el link a la fuente.
   - Con "Préstamo privado, financiera o cooperativa": el cliente escribe la tasa anual, el plazo y el enganche, y elige cuota fija o decreciente.
   - Con "Pago al contado": no hay cuota; enganche = precio.
   - Si es Local u oficina, avisar: "Los bancos cotizan locales y oficinas caso por caso, normalmente con tasa mayor que la de vivienda. Use el promedio del sistema como referencia o escriba la tasa que le ofrecieron."
   - En el panel, /panel/financiamiento para que el equipo edite tasas, plazos, enganche, notas, fuente y fecha de verificación, y active o desactive opciones. El cliente nunca las puede cambiar.

4. PESTAÑA "PARA VIVIR"
   - El cotizador que ya existe, con el precio fijo de la propiedad y el financiamiento del punto 3 (cuota fija o decreciente según la opción).

5. PESTAÑA "COMO NEGOCIO" (usa analizarInversion y recomendarRenta)
   - El cliente mueve: financiamiento (punto 3), mantenimiento mensual, otros gastos mensuales (IUSI, seguro), meses vacíos al año (8 % ≈ 1 mes), administración %, gastos de compra % y plusvalía anual %.
   - Deslizador grande "Renta por m² que quiere probar", que arranca en la renta recomendada. Sobre el deslizador se marcan la renta de equilibrio, la recomendada y la franja del mercado.
   - Resultados al instante: cuota, mantenimiento, otros gastos, total de gastos al mes, renta al mes, lo que le queda al mes, retorno anual sobre su inversión, años para recuperarla, cap rate, cuánto de la cuota es capital (patrimonio) y valor estimado al final del plazo con la plusvalía.
   - Semáforo con texto: "Rentable", "Justo" o "No se paga sola". Si no se paga sola: "Para que US$X por m² cubra todo, el enganche tendría que ser US$Y".
   - Tabla por año como la pizarra: intereses, capital, cuota, renta, gastos y flujo.
   - Tarjeta de resumen arriba que cambia con cada valor, por ejemplo: "Si le interesa esta propiedad como negocio, nuestra recomendación es rentarla a US$23 por m² (US$4,600 al mes). Con enganche de US$100,000 y Banco Industrial al 8.50 % a 25 años, su cuota es US$..., el mantenimiento US$500 y le quedarían US$... al mes, un retorno de ...% al año." Debajo, las frases del estudio de mercado y cuántos anuncios comparables se encontraron.
   - Botones "Enviar por WhatsApp" (resumen con números) y "Copiar link" (valores en la dirección).
   - Aviso: "Análisis de referencia. No es asesoría financiera ni oferta de crédito; tasas y condiciones sujetas a cada entidad."

6. ESTUDIO DE MERCADO CON AI (lib/inversion/mercado.ts, tabla estudios_renta)
   - La primera vez que alguien abre "Como negocio" de una propiedad, o al publicarse, el servidor llama a la Claude API con web_search (dominios de fuentes_radar activos, max_uses 3, país GT) y pide anuncios de RENTA vigentes parecidos (mismo tipo, misma zona, tamaño parecido), con url, renta mensual, moneda y m².
   - Valida con zod, convierte moneda con TIPO_CAMBIO, descarta anuncios sin m² o sin renta, y calcula mínimo, máximo y mediana por m² EN EL CÓDIGO. Pide además 2 o 3 frases sobre el mercado de la zona.
   - Un estudio por propiedad cada 7 días como máximo, aunque muchas personas abran la página. Mientras se hace: "Estudiando el mercado de la zona…", y la calculadora funciona con la renta sugerida por números.
   - En el panel, en cada propiedad: ver el estudio, sus comparables con links y botón "Actualizar estudio".

Al terminar corre npm test y npm run build, dime cómo probarlo con una propiedad de ejemplo y sube los cambios a GitHub.
