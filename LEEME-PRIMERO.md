# Cómo empezar · paso a paso

Hazlo una sola vez. Toma unos 30 minutos.

## 1. Programas en tu computadora

1. **Node.js** (versión LTS) desde nodejs.org. Instálalo con todo por defecto.
2. **Git** desde git-scm.com. Instálalo con todo por defecto.
3. Para comprobar, abre la terminal de VS Code (menú **Terminal → New Terminal**) y escribe `node -v` y luego `git -v`. Las dos deben responder con un número de versión.

## 2. La carpeta del proyecto

1. Descomprime este kit en una carpeta fácil de encontrar, por ejemplo `Documentos/plataforma-inmobiliaria`.
2. En VS Code: **Archivo → Abrir carpeta** y elige esa carpeta.
3. Debes ver: `CLAUDE.md`, `PROMPTS.md`, `LEEME-PRIMERO.md`, `.env.example`, y las carpetas `referencia` y `supabase`.

## 3. Base de datos (Supabase)

1. Entra a supabase.com y crea una cuenta (puedes entrar con GitHub o con tu correo).
2. **New project**: ponle nombre (`plataforma-inmobiliaria`), crea una contraseña de base de datos y guárdala, y elige la región más cercana (Estados Unidos este). Espera a que termine de crearse.
3. En el menú izquierdo, **SQL Editor → New query**. Abre en VS Code el archivo `supabase/schema.sql`, copia todo, pégalo y presiona **Run**. Debe decir *Success*.
4. Ve a **Project Settings → API** (o **Data API / API Keys**) y copia tres cosas:
   - Project URL
   - la llave `anon` (pública)
   - la llave `service_role` (secreta: no la compartas con nadie)

## 4. Llave de la API de Claude (para el Radar)

1. Entra a console.anthropic.com con tu cuenta.
2. **API Keys → Create Key**. Cópiala.
3. Carga saldo en **Billing**. La API se paga aparte de tu suscripción de Claude. Para empezar alcanzan unos pocos dólares; cada búsqueda del Radar cuesta centavos.

## 5. Archivo de llaves

1. En VS Code, haz clic derecho en `.env.example` → **Copiar**, y pégalo en la misma carpeta.
2. Renombra la copia a `.env.local`.
3. Ábrelo y pega tus llaves en cada línea. También pon el WhatsApp del equipo (`502` + número, sin espacios) e inventa una frase larga para `CRON_SECRET`.
4. Guarda. Este archivo nunca se comparte ni se sube a internet.

## 6. Empezar con Claude Code

1. Abre Claude Code en VS Code.
2. Abre `PROMPTS.md`, copia el prompt de la **Fase 0** y pégalo en Claude Code.
3. Cuando te responda, sigue con la **Fase 1**, y así fase por fase.
4. Cuando Claude Code te pida permiso para correr comandos (instalar paquetes, `npm run dev`), acéptalo. Lee lo que va a hacer antes de aprobar.
5. Para ver la página, en la terminal escribe `npm run dev` y abre http://localhost:3000 en tu navegador.

Si algo no funciona, copia el error completo y pégaselo a Claude Code, o tráemelo aquí.
