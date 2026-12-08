# Prompts para Claude Code, en orden

Copia y pega cada prompt en el chat de Claude Code (en VS Code). Haz una fase a la vez. Revisa en el navegador que funcione y luego pasa a la siguiente. Si algo falla, cópiale a Claude Code el error completo.

---

## Fase 0 · Que entienda el proyecto (sin código)

```
Lee CLAUDE.md, PROMPTS.md y todo lo que hay en la carpeta referencia/. Abre referencia/demo-diseno.html para entender el diseño. No escribas código todavía. Explícame en 10 líneas qué vamos a construir, en qué orden, y qué necesitas de mí antes de empezar (cuentas, llaves, programas).
```

---

## Fase 1 · Proyecto base, catálogo y ficha

```
Fase 1. Crea el proyecto Next.js con TypeScript en esta misma carpeta, sin borrar CLAUDE.md, PROMPTS.md, referencia/ ni supabase/. Conéctalo a Supabase con las variables de .env.local (yo ya corrí supabase/schema.sql).

Haz:
1. El diseño base copiado de referencia/demo-diseno.html: colores, tipografías, encabezado y pie.
2. La página / (catálogo) con filtros y tarjetas, leyendo propiedades Publicadas y no privadas desde el servidor, solo con campos seguros.
3. La página /propiedad/[id] con galería, datos y botones de WhatsApp (número en NEXT_PUBLIC_WHATSAPP_EMPRESA).
4. Un script npm run semilla que cargue 6 propiedades de ejemplo con fotos de muestra generadas (no fotos reales de internet), para ver el catálogo lleno.

Al terminar corre npm run build y dime cómo verlo.
```

---

## Fase 2 · Formularios, fotos y motor de Sintonía

```
Fase 2. Porta el motor de referencia/motor-sintonia.js a lib/sintonia/ en TypeScript sin cambiar la lógica, con pruebas que usen referencia/casos-de-prueba.json (deben dar 87, 62 casi, 76 y 85).

Luego haz los dos formularios de referencia/formularios.js, paso a paso, con el mismo diseño de la demo:
- /sintonia (comprador): al enviar se guarda en compradores y muestra sus propiedades en Sintonía, igual que la demo.
- /vender (propietario): al final permite subir fotos (reducidas en el navegador y subidas con URLs firmadas de Supabase Storage). Al terminar, si hay fotos y no es privada, la propiedad queda Publicada y aparece en el catálogo.
- /fotos/[id]?t=token para agregar fotos después.
Valida todo con zod en el servidor. Anota cada cambio de estado en historial.
Al terminar corre npm test y npm run build, y dime cómo probar los dos formularios.
```

---

## Fase 3 · Panel del equipo

```
Fase 3. Haz el panel con login (Supabase Auth, correo y contraseña). Solo entra quien exista en la tabla equipo. Protege /panel en el middleware y en cada acción del servidor.

Páginas, con el diseño de la demo:
- /panel: indicadores (propiedades activas, valor del inventario, comisión potencial de 5%, compradores activos, demanda registrada, Sintonías altas), gráfica "Quién entra y quién sale" por semana (12 semanas, usando creado e historial), "Oferta y demanda por zona", actividad reciente y propiedades esperando fotos con botón de recordar por WhatsApp.
- /panel/propiedades, /panel/compradores y /panel/sintonia, como en la demo, con estados editables.

Después dime paso a paso cómo crear mi usuario en Supabase y agregarlo a la tabla equipo como admin.
```

---

## Fase 4 · Radar con inteligencia artificial

```
Fase 4. Construye el Radar como lo describe la sección "Radar" de CLAUDE.md:
- lib/radar/ con la llamada a la Claude API usando la herramienta web_search (dominios desde fuentes_radar activos), extracción a JSON validada con zod, evaluación con el motor de Sintonía y guardado en propiedades_externas, sintonias_externas y busquedas_radar.
- Disparo en segundo plano al registrarse un comprador, botón "Buscar en el mercado" por comprador en el panel, y ruta /api/radar/diario protegida con CRON_SECRET.
- /panel/radar: resultados por comprador ("Encuentra24 tiene esta propiedad · 88% de Sintonía con ..."), link al anuncio, WhatsApp al contacto publicado, estado editable, y el botón "Agregar anuncio" para pegar link o texto (Facebook, Instagram, TikTok, WhatsApp).
- Una pantalla en el panel para activar, desactivar y agregar fuentes. Antes de activar las que dicen "Verificar dominio", confirma conmigo el dominio correcto.
- Respeta los límites de costo de .env.local y muéstrame cuántas búsquedas se han usado en el mes.
Prueba una búsqueda real con un comprador de ejemplo y enséñame el resultado.
```

---

## Fase 5 · Publicar en internet

```
Fase 5. Prepárame para publicar:
1. Crea el repositorio en GitHub (dime los pasos si necesito hacer algo yo).
2. Explícame paso a paso cómo conectarlo a Vercel, qué variables de entorno copiar y cómo configurar el cron diario del Radar en vercel.json.
3. Cómo conectar un dominio propio.
4. Revisa la seguridad antes de publicar: que ninguna página pública muestre datos confidenciales, que el panel no se pueda abrir sin sesión, y que .env.local no esté en Git.
```

---

## Para cambios después

Pide los cambios en tus palabras. Por ejemplo:

```
En la ficha de la propiedad agrega un botón para descargar la ficha en PDF.
```

```
Cuando el Radar encuentre una propiedad con más de 85 de Sintonía, mándame un correo.
```
