# Guía: enviar los estudios de mercado por correo con Resend

Esta guía es para Camach. Con Resend, el sistema le manda al propietario un correo con el PDF cuando su estudio de mercado está listo ("Su estudio de mercado INMOBO está listo").

**Si no hace esto, nada se rompe:** el estudio queda "listo" y el propietario lo descarga desde **Mi cuenta**. Las exclusivas nunca se mandan solas: Ekaterina las revisa y las envía con un botón del panel.

Tarda unos 20 minutos (la verificación del dominio puede tardar un rato más).

---

## Parte 1 · Crear la cuenta y la llave

1. Entre a **https://resend.com** y haga clic en **Sign Up**. Cree la cuenta con el correo de la empresa.
2. Confirme el correo que le llega.
3. En el menú de la izquierda, haga clic en **API Keys** → **Create API Key**.
4. En **Name** escriba `INMOBO web`. En **Permission** elija **Sending access**. Haga clic en **Add**.
5. Sale una llave que empieza con `re_...`. **Cópiela ahora** y guárdela en un bloc de notas: Resend no la vuelve a mostrar. Es como una contraseña: no la comparta ni la suba a GitHub.

## Parte 2 · Verificar el dominio (para que los correos no caigan en spam)

Necesita poder editar los DNS de su dominio (por ejemplo `su-dominio.gt`). Si otra persona maneja el dominio, mándele estos pasos.

1. En Resend, menú izquierdo: **Domains** → **Add Domain**.
2. Escriba su dominio (por ejemplo `su-dominio.gt`), elija la región más cercana (por ejemplo **North Virginia**) y haga clic en **Add**.
3. Resend muestra una tabla con registros DNS (tipos `MX`, `TXT`). Entre al panel de donde compró el dominio (GoDaddy, Namecheap, Cloudflare…), busque **DNS** y agregue **cada registro** tal cual aparece: tipo, nombre y valor.
4. Regrese a Resend y haga clic en **Verify DNS Records**. Puede tardar desde unos minutos hasta unas horas. Cuando el dominio diga **Verified**, ya puede enviar.

> Para probar rápido sin dominio, Resend permite enviar desde `onboarding@resend.dev`, pero **solo a su propio correo**. Sirve para ver cómo se ve el correo, no para enviarlo a propietarios.

## Parte 3 · Poner las variables

Son tres, y van en **dos lugares**: en su computadora (`.env.local`) y en Vercel.

| Variable | Qué poner |
|---|---|
| `RESEND_API_KEY` | La llave `re_...` del Parte 1 |
| `CORREO_REMITENTE` | Desde dónde sale el correo, con un correo de su dominio verificado. Por ejemplo `INMOBO <estudios@su-dominio.gt>` |
| `ESTUDIO_MAX_BUSQUEDAS` | `3` (cuántas búsquedas web como máximo por estudio; cada una cuesta dinero) |

### En su computadora
1. Abra el archivo `.env.local` de la carpeta del proyecto.
2. Agregue las tres líneas (copie el formato de `.env.example`).
3. Guarde y reinicie `npm run dev`.

### En Vercel
1. Entre a **https://vercel.com** → su proyecto → **Settings** → **Environment Variables**.
2. Para cada una de las tres: escriba el nombre en **Key**, el valor en **Value**, deje marcados **Production**, **Preview** y **Development**, y haga clic en **Save**.
3. Vaya a **Deployments**, abra los tres puntitos del último despliegue y elija **Redeploy**, para que tome las variables nuevas.

## Parte 4 · Probar

1. En el panel, entre a **Estudios de mercado** → **Nuevo estudio**, arme un estudio y ábralo para verlo.
2. Para probar el correo de verdad: registre una propiedad abierta en `/vender` con **su** correo. A los pocos minutos debe llegarle "Su estudio de mercado INMOBO está listo" con el PDF adjunto.
3. Si no llega: revise la carpeta de spam y, en Resend, la sección **Emails** (allí dice si lo rechazó y por qué).

## Si algo falla

| Qué pasa | Qué significa | Qué hacer |
|---|---|---|
| El panel dice "Falta configurar el correo" | Faltan `RESEND_API_KEY` o `CORREO_REMITENTE` | Parte 3, y vuelva a desplegar en Vercel |
| El estudio queda con la nota "No se pudo enviar el correo: Resend respondió 403" | El dominio no está verificado, o el remitente no es de ese dominio | Parte 2; el `CORREO_REMITENTE` debe terminar en su dominio verificado |
| Resend responde 401 | La llave está mal copiada | Cree otra en el Parte 1 y reemplácela |
