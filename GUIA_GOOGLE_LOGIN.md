# Guía: activar "Entrar con Google" en ATRIO

Esta guía es para Camach. No necesita saber programar: solo seguir los pasos en orden y copiar y pegar.
Tarda unos 20 minutos. Las pantallas de Google cambian de nombre de vez en cuando; si algo se llama un poco distinto, busque la opción más parecida.

**Mientras no haga esto, el sitio funciona igual:** el botón de Google muestra "El acceso con Google estará disponible pronto" y /vender se puede enviar sin cuenta, como antes.

---

## Antes de empezar: dos datos que va a necesitar

1. **La dirección de su Supabase.** Está en el archivo `.env.local`, en la línea `NEXT_PUBLIC_SUPABASE_URL=`. Se ve así: `https://abcdefgh.supabase.co`. Anótela.
2. **La dirección de su sitio publicado en Vercel**, por ejemplo `https://atrio-bienes-raices.vercel.app` (o su dominio propio si ya lo tiene).

Y primero corra el archivo `supabase/migrations/fase3_cuentas.sql` en Supabase (SQL Editor → New query → pegar → Run). Es la base de datos de las cuentas.

---

## Parte 1 · Crear el acceso en Google Cloud Console

### Paso 1. Entrar y crear un proyecto
1. Abra **https://console.cloud.google.com** e inicie sesión con la cuenta de Google de la empresa.
2. Arriba a la izquierda, junto al logo de Google Cloud, hay un botón con el nombre del proyecto (o dice "Seleccionar un proyecto"). Haga clic.
3. En la ventana que se abre, arriba a la derecha, haga clic en **Proyecto nuevo**.
4. En "Nombre del proyecto" escriba **ATRIO** y haga clic en **Crear**.
5. Espere unos segundos. Aparece una campanita con "Proyecto creado": haga clic en **Seleccionar proyecto**. Arriba debe decir ATRIO.

### Paso 2. La pantalla de consentimiento (lo que la gente ve al entrar con Google)
1. Haga clic en el menú de tres rayitas (☰) arriba a la izquierda → **APIs y servicios** → **Pantalla de consentimiento de OAuth**. (En algunas cuentas se llama **Google Auth Platform**; haga clic en **Comenzar**.)
2. En **Nombre de la aplicación** escriba **ATRIO Bienes Raíces**.
3. En **Correo de asistencia del usuario** elija su correo.
4. Haga clic en **Siguiente**. En **Público** elija **Externo** y haga clic en **Siguiente**.
5. En **Información de contacto** escriba su correo y **Siguiente**. Marque que acepta la política de datos y haga clic en **Continuar** y **Crear**.
6. Entre a la sección **Branding** (o "Información de la aplicación") y, en **Dominios autorizados**, agregue el de su sitio (por ejemplo `vercel.app` o su dominio propio). **Guardar**.
7. Entre a **Acceso a los datos** (o "Permisos"). Basta con lo básico: `email`, `profile` y `openid`. No agregue nada más.
8. Entre a **Público** (o "Audiencia") y haga clic en **Publicar aplicación** → **Confirmar**. Así cualquier persona puede entrar. Si la deja en "Prueba", solo entran los correos que usted agregue como "usuarios de prueba".

### Paso 3. Crear el ID de cliente
1. Menú ☰ → **APIs y servicios** → **Credenciales** (en Google Auth Platform: **Clientes**).
2. Haga clic en **+ Crear credenciales** → **ID de cliente de OAuth** (o **Crear cliente**).
3. En **Tipo de aplicación** elija **Aplicación web**. En nombre escriba **ATRIO web**.
4. Busque la sección **Orígenes autorizados de JavaScript** y haga clic en **+ Agregar URI**. Agregue estas dos, una por una:
   - `http://localhost:3000`
   - la dirección de su sitio en Vercel (por ejemplo `https://atrio-bienes-raices.vercel.app`)
5. Busque **URI de redireccionamiento autorizados** y haga clic en **+ Agregar URI**. Aquí va **la dirección de Supabase** del principio, seguida de `/auth/v1/callback`. Ejemplo:
   `https://abcdefgh.supabase.co/auth/v1/callback`
   (Supabase también se la muestra lista para copiar en el Paso 4.)
6. Haga clic en **Crear**.
7. Sale una ventana con **ID de cliente** y **Secreto del cliente**. **Copie los dos** y péguelos en un bloc de notas. El secreto es como una contraseña: no lo comparta ni lo suba a GitHub.

---

## Parte 2 · Activar Google en Supabase

### Paso 4. Poner las llaves
1. Entre a **https://supabase.com/dashboard** y abra su proyecto.
2. Menú de la izquierda: **Authentication** (el ícono de personitas) → **Sign In / Providers** (o **Providers**).
3. En la lista, haga clic en **Google**.
4. Active el interruptor **Enable Sign in with Google**.
5. Pegue el **Client ID** (el ID de cliente) y el **Client Secret** (el secreto).
6. Más abajo se ve **Callback URL (for OAuth)**: debe ser igual a la que usted puso en el Paso 3, punto 5. Si no, cópiela de aquí y corríjala en Google.
7. Haga clic en **Save**.

### Paso 5. Decirle a Supabase a dónde puede volver
1. Authentication → **URL Configuration**.
2. En **Site URL** escriba la dirección de su sitio en Vercel (por ejemplo `https://atrio-bienes-raices.vercel.app`).
3. En **Redirect URLs** haga clic en **Add URL** y agregue, una por una:
   - `http://localhost:3000/**`
   - `https://atrio-bienes-raices.vercel.app/**` (cambie por su dirección real)
4. Haga clic en **Save**.

---

## Parte 3 · Probar

1. En la terminal: `npm run dev` y abra **http://localhost:3000/mi-cuenta**.
2. Debe ver el botón **Entrar con Google**. (Si todavía dice "estará disponible pronto", espere un minuto y recargue: el sitio revisa cada minuto si Google ya está activo.)
3. Haga clic, elija su cuenta de Google y acepte. Debe volver a **Mi cuenta**, con su nombre.
4. Pruebe también **http://localhost:3000/vender**: llene el formulario hasta el último paso; allí pide entrar con Google y, al volver, el formulario sigue como lo dejó.
5. Cuando todo funcione, haga lo mismo en el sitio publicado en Vercel.

## Si algo falla

| Qué ve | Qué significa | Qué hacer |
|---|---|---|
| Google dice `redirect_uri_mismatch` | La dirección de Supabase no coincide con la de Google | Paso 3, punto 5: debe ser idéntica a la "Callback URL" que muestra Supabase (sin espacios ni `/` de más) |
| Google dice "Acceso bloqueado: la app no está verificada" o "no ha completado el proceso de verificación" | La aplicación sigue en modo Prueba | Paso 2, punto 8: **Publicar aplicación**. Con solo `email` y `profile` no pide verificación |
| Vuelve al sitio pero no queda con la sesión iniciada | Falta la dirección en las Redirect URLs | Paso 5, punto 3: agregue la dirección con `/**` al final |
| El botón sigue diciendo "estará disponible pronto" | Google no está activado en Supabase | Paso 4: revise que el interruptor esté prendido y haya guardado |

## Cosas que conviene saber

- **El equipo no cambia:** el panel (/panel) se sigue abriendo con correo y contraseña. Una cuenta de Google **nunca** puede entrar al panel, aunque use el mismo correo que alguien del equipo.
- **Dar a alguien el rol de equipo** es siempre a mano, en Supabase (tabla `equipo`). Nadie se lo puede dar solo.
- **Propiedades ya registradas:** cuando un propietario entra con Google, las propiedades que registró antes con el mismo correo se enlazan solas a su cuenta.
