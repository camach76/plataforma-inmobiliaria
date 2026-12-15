# Plataforma inmobiliaria · INMOBO Bienes Raíces

Plataforma web para propiedades de alto valor en Guatemala. Conecta propietarios que venden o rentan con compradores, y mide qué tanto encaja cada propiedad con cada comprador con el **Índice de Sintonía** (0 a 100). El dueño del proyecto es Camach. No es programador: explícale en español sencillo qué hiciste y qué tiene que hacer él, paso a paso.

## Reglas de trabajo

- Todo lo que ve el usuario va en **español de Guatemala**, con trato de "usted" en las páginas públicas.
- Trabaja **por fases** (ver PROMPTS.md). No adelantes fases que no te pidieron.
- Al terminar cada tarea: corre `npm run build` y `npm test`, corrige los errores y di cómo verlo en el navegador (`npm run dev` → http://localhost:3000/...).
- Antes de un cambio grande, explica el plan en pocas líneas y espera el visto bueno.
- Nunca escribas llaves o claves en el código. Van en `.env.local`, que nunca se sube a GitHub.
- No inventes datos de propiedades reales. Los datos de ejemplo se marcan como ejemplo.

## Tecnología

- **Next.js** (App Router, TypeScript), en la carpeta raíz de este proyecto.
- **Supabase**: base de datos Postgres, Storage para fotos y Auth para el equipo. El esquema está en `supabase/schema.sql` (ya corrido por Camach).
- **Vercel** para publicar.
- **Claude API** (`@anthropic-ai/sdk`) para el Radar. Modelo: `claude-sonnet-5-5`.
- Gráficas con Chart.js. Estilos con CSS propio (CSS Modules o un archivo global); no hace falta Tailwind.

### Variables de entorno (`.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
NEXT_PUBLIC_WHATSAPP_EMPRESA=502XXXXXXXX
NEXT_PUBLIC_MARCA=INMOBO
TIPO_CAMBIO=7.7
RADAR_MAX_BUSQUEDAS_POR_COMPRADOR=5
RADAR_MAX_COMPRADORES_POR_DIA=40
CRON_SECRET=
```

## Seguridad (no negociable)

- El navegador **nunca** consulta tablas de Supabase directo. Toda lectura y escritura pasa por el servidor (Server Components, Server Actions o Route Handlers) con `SUPABASE_SERVICE_ROLE_KEY`, que solo existe en el servidor.
- Lo público (catálogo y ficha) solo devuelve campos seguros. **Nunca** salen al público: precio mínimo, dirección exacta, nombre del condominio o edificio, nombre, teléfono o correo del propietario, ni las respuestas completas.
- Los listados privados (`privado = true`) y las exclusivas (`visibilidad = 'exclusiva'`) no salen en el catálogo.
- El panel (`/panel`) exige sesión de Supabase Auth y que el usuario exista en la tabla `equipo`. Protégelo en el middleware y otra vez en cada acción del servidor.
- Valida todo lo que llega de los formularios (zod): tipos, largos máximos, teléfono con al menos 8 dígitos y correo válido.
- Las fotos se suben con URLs firmadas de Supabase Storage (`createSignedUploadUrl`), para no pasar archivos grandes por el servidor. El navegador reduce cada foto a 1800 px de lado mayor en JPEG antes de subirla.

## Páginas

| Ruta | Qué es |
|---|---|
| `/` | Catálogo público: portada, filtros (operación, tipo, zona, dormitorios, precio máximo en Q) y tarjetas |
| `/propiedad/[id]` | Ficha: galería, datos, lo que dice el propietario, ambientes, amenidades, ficha técnica y botones de WhatsApp |
| `/sintonia` | Formulario del comprador en 6 pasos; al enviar muestra sus propiedades en Sintonía y avisa que el Radar sigue buscando |
| `/vender` | Formulario del propietario en 8 pasos (empieza por "Cómo publicar": abierta o exclusiva INMOBO), con subida de fotos y documentos al final. Las exclusivas no salen en el catálogo |
| `/fotos/[id]?t=token` | Subir o agregar fotos después (link que recibe el propietario) |
| `/panel` | Resumen: indicadores, "quién entra y quién sale", oferta y demanda por zona, actividad reciente, propiedades sin fotos |
| `/panel/propiedades` | Tabla con estado editable, fotos, compradores en sintonía y datos confidenciales |
| `/panel/compradores` | Tabla con estado editable y sus propiedades en Sintonía (propias y del Radar) |
| `/panel/sintonia` | Todas las coincidencias, altas y "casi" |
| `/panel/radar` | Propiedades encontradas en otras páginas, por comprador, con su Sintonía y estado de seguimiento |
| `/login` | Entrada del equipo |
| `/mi-cuenta` | Panel del propietario (entra con Google): sus propiedades, estado y conteos de vistas, WhatsApp, visitas, precalificaciones y cotizaciones. Nunca datos de compradores |
| `/exclusivas` | Propiedades exclusivas, solo con sesión de Google: rango de precio redondeado y botón "Me interesa" |
| `/panel/exclusivas` | Solicitudes "Me interesa" de las exclusivas |

El diseño ya está aprobado: copia el aspecto de `referencia/demo-diseno.html` (colores, tipografías Cormorant Garamond + Inter, tarjetas, anillo de Sintonía, panel). Ábrelo en el navegador para verlo funcionando.

## Formularios

Las preguntas, opciones y pasos exactos están en `referencia/formularios.js` (`FORM_COMPRADOR` y `FORM_PROPIETARIO`). Pásalos a TypeScript **sin cambiar el texto de las preguntas**, porque son las llaves que lee el motor de Sintonía. Se guardan así:

- Toda la respuesta va en la columna `respuestas` (jsonb) con la pregunta exacta como llave. Las casillas múltiples se guardan como texto separado por `", "`. La cuadrícula de ambientes usa llaves del tipo `¿Qué tan importante es cada ambiente? [Jardín]`.
- Al guardar, el servidor llena también las columnas de copia (tipo, zona, precio, precio_q, etc.).
- Una propiedad pasa a `Publicada` sola en cuanto tiene al menos una foto, salvo que sea privada o que el equipo la haya pausado.
- Cada cambio de estado se anota en `historial`.

## Motor de Sintonía

- La referencia probada está en `referencia/motor-sintonia.js`. Pórtalo a `lib/sintonia/` en TypeScript **sin cambiar la lógica** y escribe pruebas con `referencia/casos-de-prueba.json`: los resultados deben ser idénticos (87, 62 casi, 76, 85).
- La Sintonía se calcula al vuelo, cruzando compradores activos con propiedades activas. Si un día crece demasiado, se guarda en una tabla.
- En pantalla: `Match` se llama **Sintonía** y `Casi match` se llama **Casi sintonía**. Nunca uses la palabra "match" en la interfaz.

## Radar (inteligencia artificial que busca en otras páginas)

Objetivo: cuando entra un comprador, buscar en el mercado (portales y redes) propiedades que encajen con su perfil, aunque no sean nuestras. Así el equipo puede ofrecérselas y proponer una **operación compartida** al otro asesor.

Cómo funciona:

1. **Disparo:** al registrarse un comprador (en segundo plano con `after()` de Next.js, sin hacerlo esperar), con el botón "Buscar en el mercado" del panel y una vez al día para compradores activos (Vercel Cron → `/api/radar/diario`, protegido con `CRON_SECRET`).
2. **Búsqueda:** el servidor llama a la Claude API con la herramienta de búsqueda web:
   `{ type: "web_search_20250305", name: "web_search", max_uses: RADAR_MAX_BUSQUEDAS_POR_COMPRADOR, allowed_domains: [dominios activos de fuentes_radar], user_location: { type: "approximate", country: "GT", city: "Guatemala" } }`.
   El mensaje describe el perfil del comprador en lenguaje natural (operación, tipos, zonas, presupuesto, dormitorios, parqueos, indispensables) y pide anuncios **vigentes** que encajen.
3. **Extracción:** Claude devuelve un arreglo JSON de anuncios. Cada anuncio trae `url`, `fuente`, `titulo`, `contacto` (si el anuncio lo publica), `resumen` y `datos`, este último con **las mismas llaves del formulario del propietario** (`Tipo de propiedad`, `Zona o municipio`, `Moneda`, `Precio que espera`, `Dormitorios`, `Baños completos`, `Parqueos`, `Metros cuadrados de construcción`, `¿Qué ambientes tiene?`, `Seguridad`, `¿Quiere vender o rentar?`...). Campo que no aparezca en el anuncio: se omite, nunca se inventa. Valida con zod y descarta lo que no cumpla.
4. **Sintonía:** cada anuncio se evalúa con el mismo motor (`evaluar(comprador.respuestas, anuncio.datos)`). Se guardan en `propiedades_externas` (sin duplicar por `url`) y en `sintonias_externas` los de 60 puntos o más.
5. **Registro de costo:** cada corrida se anota en `busquedas_radar` con las búsquedas usadas. Cada búsqueda web cuesta dinero (US$10 por cada 1,000 en la API, más tokens), así que respeta los límites de `.env.local` y no repitas la búsqueda de un comprador más de una vez al día.
6. **Agregar a mano:** en `/panel/radar` hay un botón "Agregar anuncio" donde el asesor pega el link y/o el texto del anuncio (útil para Facebook, Instagram, TikTok o grupos de WhatsApp, que casi no aparecen en buscadores). Claude extrae los `datos` del texto pegado y se cruza contra todos los compradores activos.

Reglas del Radar:

- Lo encontrado por el Radar es **solo para el equipo** (panel). No se publica en el catálogo ni se copian fotos o textos de otros portales: son de sus dueños.
- No hacer scraping masivo ni entrar con cuentas a redes sociales. Solo búsqueda web, páginas públicas y lo que el asesor pegue.
- Al comprador se le dice "nuestro equipo está buscando en todo el mercado por usted"; el asesor decide qué compartirle.
- En el panel, cada resultado se ve así: *"Encuentra24 tiene esta propiedad · 88% de Sintonía con Lucía Herrera"*, con link al anuncio, botón de WhatsApp al contacto publicado y un estado editable (Nueva, Contactada, Operación compartida, Descartada, Ya no disponible).

## Referencias en `referencia/`

| Archivo | Qué es |
|---|---|
| `demo-diseno.html` | La demo funcional aprobada (diseño y comportamiento). Ábrela en el navegador |
| `formularios.js` | Definición de los dos formularios |
| `motor-sintonia.js` | Motor de Sintonía probado |
| `casos-de-prueba.json` | Datos y resultados esperados para las pruebas del motor |
| `servidor-anterior.gs` | Lógica del servidor de la versión anterior (Google Apps Script): cálculo del panel, catálogo, registro. Úsalo como guía, no como código a copiar |


## Cuentas (Fase 3)

- Google (Supabase Auth) es para propietarios y clientes; el equipo sigue con correo y contraseña. `/panel` exige que la sesión se haya abierto con contraseña (`lib/panel/sesion-equipo.ts`) y que el usuario exista en `equipo`: una cuenta de Google nunca entra.
- Si Google no está activado en Supabase, el botón avisa y `/vender` se envía sin login. Pasos en `GUIA_GOOGLE_LOGIN.md`.
- Las exclusivas solo salen en `/exclusivas` con sesión, con campos seguros (`lib/exclusivas-publico.ts`).
