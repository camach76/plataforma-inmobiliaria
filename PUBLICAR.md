# Cómo publicar la plataforma (Fase 5)

## 1. Subir el código a GitHub
1. Entre a https://github.com/new, ponga el nombre `plataforma-inmobiliaria`, marque **Private** y NO marque "Add a README". Pulse "Create repository".
2. En la carpeta del proyecto, en la terminal:
   ```
   git init
   git add .
   git status        <- revise que NO aparezca .env.local
   git commit -m "Primera versión"
   git branch -M main
   git remote add origin https://github.com/SU_USUARIO/plataforma-inmobiliaria.git
   git push -u origin main
   ```

## 2. Conectar con Vercel
1. https://vercel.com/new → "Import" el repositorio.
2. En "Environment Variables" copie las del archivo `.env.local` (una por una, mismos nombres):
   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
   ANTHROPIC_API_KEY, NEXT_PUBLIC_WHATSAPP_EMPRESA, NEXT_PUBLIC_MARCA, TIPO_CAMBIO,
   RADAR_MAX_BUSQUEDAS_POR_COMPRADOR, RADAR_MAX_COMPRADORES_POR_DIA, CRON_SECRET.
3. Pulse "Deploy". El Radar diario ya está programado en `vercel.json` (todos los días a las 6:00 a.m. hora de Guatemala).
4. Vercel manda solo la clave `CRON_SECRET` al cron; no tiene que hacer nada más.

## 3. Dominio propio
Vercel → su proyecto → Settings → Domains → escriba el dominio y siga las instrucciones (le dirá qué registros poner donde compró el dominio).

## 4. Supabase: avisar la dirección nueva
Supabase → Authentication → URL Configuration → "Site URL": ponga la dirección publicada.
