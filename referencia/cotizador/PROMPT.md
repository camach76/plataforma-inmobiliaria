# Prompt para Claude Code · Cotizador

Copie y pegue esto en Claude Code:

```
Vamos a agregar un cotizador de compra con financiamiento. En referencia/cotizador/ está todo:
- cotizador.ts: la lógica ya probada (réplica del Excel formato_compra_bodega.xlsx). Cópiala a lib/cotizador.ts SIN cambiar los cálculos.
- cotizador.test.ts: cópiala a tests/ y ajusta solo la ruta del JSON si hace falta. Debe pasar con npm test.
- referencia-excel.json: los valores mes a mes del Excel, para la prueba.

Haz:

1. Página pública /cotizador con el diseño de la plataforma:
   - Entradas con número y deslizador: metros cuadrados, precio por m² (o precio total, con un selector entre las dos formas), enganche en %, tasa de interés anual, plazo en años, mes del primer pago y renta por m² (opcional, para comparar).
   - Valores iniciales tomados de VALORES_EXCEL en lib/cotizador.ts.
   - Resultado grande y claro: primera cuota (la más alta) y última cuota. Debajo: precio, enganche, monto financiado, abono fijo a capital, total de intereses, total pagado, y si hay renta por m², la renta de referencia comparada con la cuota.
   - Montos en la moneda elegida (US$ o Q) y su equivalente en la otra moneda con TIPO_CAMBIO.
   - Gráfica de barras apiladas por año: capital e intereses.
   - Tabla por año, y un botón "Ver los N pagos" que abre la tabla mes a mes.
   - Todo se recalcula al instante al cambiar un valor, en el navegador, sin guardar nada.
   - Botón "Enviar esta cotización por WhatsApp" que abre WhatsApp con un resumen (precio, enganche, plazo, tasa, primera y última cuota) al número de la empresa.
   - Botón "Copiar link" que guarda los valores en la dirección de la página (?metros=...&precio=...), para compartir la misma cotización.
   - Aviso al pie: "Cotización de referencia. No es una oferta de crédito; tasa, plazo y condiciones sujetos a aprobación."
2. En la ficha /propiedad/[id], si la propiedad es en venta, un botón "Calcular mi cuota" que abre /cotizador con el precio total y la moneda de esa propiedad ya puestos.
3. Un enlace "Cotizador" en el encabezado del sitio.

Al terminar corre npm test y npm run build, dime cómo verlo en el navegador y luego sube los cambios a GitHub.
```
