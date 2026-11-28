# Rock n' Ink — App Android para tatuadores

**Desarrollado por Juan Jara, Rock n' Roll Tattoo Studio**

App gratuita donde los tatuadores se registran, muestran su logo, fotos y videos de sus trabajos,
la ubicación de su local y sus datos de contacto, y reciben solicitudes de reserva de clientes.

## Qué incluye

| Pantalla | Para quién | Qué hace |
|---|---|---|
| 🔍 **Explorar** | Clientes | Buscar tatuadores por nombre, ciudad o estilo |
| 👤 **Perfil** | Clientes | Logo, trabajos (fotos y videos), mapa, WhatsApp, llamar, Instagram, "Cómo llegar" |
| 📅 **Reservar turno** | Clientes | Formulario simple con fecha, zona, tamaño, idea y foto de referencia |
| 🎨 **Mi Estudio** | Tatuadores | Registro gratis y panel con barra de "perfil completo" |
| 📝 **Mis datos** | Tatuadores | Logo, nombre, estudio, estilos, WhatsApp, Instagram, Facebook y horario |
| 📍 **Ubicación** | Tatuadores | Botón "Usar mi ubicación actual" (GPS) o buscar la dirección |
| 📸 **Mis trabajos** | Tatuadores | Subir varias fotos y videos a la vez y borrarlos |
| 📅 **Reservas** | Tatuadores | Confirmar, rechazar o completar, y responder por WhatsApp |
| 🤘 **Info** | Todos | Créditos: *Desarrollado por Juan Jara, Rock n' Roll Tattoo Studio* |

El crédito también aparece en la pantalla de bienvenida y al pie de cada pantalla.

---

## Paso 1: Obtener el APK gratis (con GitHub, sin instalar nada)

1. Crea una cuenta gratuita en **github.com**.
2. Toca **New repository**, ponle de nombre `rocknink-app` y toca **Create repository**.
3. Toca **uploading an existing file** y arrastra **todo el contenido** de esta carpeta
   (`app`, `build.gradle`, `settings.gradle`, `gradle.properties`, `supabase.sql`, `README.md`).
   Luego toca **Commit changes**.
4. La carpeta `.github` está oculta y a veces no se sube al arrastrar. Para crearla a mano:
   **Add file → Create new file**, escribe como nombre `.github/workflows/build-apk.yml`,
   pega el contenido del archivo `.github/workflows/build-apk.yml` y toca **Commit changes**.
5. Ve a la pestaña **Actions**. Verás "Compilar APK" en marcha (tarda unos 3 a 5 minutos).
6. Cuando tenga el ✅ verde, entra en la compilación y, abajo en **Artifacts**, descarga **RockNInk-APK**.
   Es un `.zip` que contiene `RockNInk.apk`.
7. Pasa el `RockNInk.apk` al teléfono, ábrelo y acepta **"Permitir instalar apps de esta fuente"**.

> Cada vez que cambies algo en GitHub, se genera un APK nuevo automáticamente.

## Paso 2: Activar el modo nube para que todos compartan los datos (gratis)

Sin este paso la app funciona en **modo demo**: todo se guarda solo en el teléfono donde se usa.
Así sirve para probarla, pero los clientes no verían a los tatuadores desde otros teléfonos.

1. Crea una cuenta gratuita en **supabase.com** y toca **New project**. Elige una región cercana,
   por ejemplo São Paulo.
2. Abre **SQL Editor → New query**, pega todo el archivo `supabase.sql` y toca **Run**.
3. Ve a **Authentication → Sign In / Providers → Email** y desactiva **"Confirm email"**
   para que los tatuadores entren apenas se registran. Si prefieres dejarlo activo, deberán confirmar su correo antes de ingresar.
4. Ve a **Project Settings → API** y copia:
   - **Project URL** (ej: `https://abcdefgh.supabase.co`)
   - la clave **anon / public**
5. Pega esos dos datos en `app/src/main/assets/www/config.js`:
   ```js
   SUPABASE_URL: "https://abcdefgh.supabase.co",
   SUPABASE_ANON_KEY: "eyJhbGciOi...",
   ```
   En GitHub, abre ese archivo, toca el lápiz ✏️ para editarlo y luego **Commit changes**.
   Se compila un APK nuevo solo.

El plan gratis de Supabase incluye 500 MB de base de datos, 1 GB de archivos y 50.000 usuarios al mes.
Si un proyecto gratis no tiene actividad durante 1 semana, se pausa; se reactiva desde el panel de Supabase.

## Personalizar

- **Nombre de la app:** `APP_NAME` en `config.js` y `app_name` en `app/src/main/res/values/strings.xml`.
- **Colores:** las variables al inicio de `app/src/main/assets/www/styles.css` (`--accent` es el rojo).
- **Estilos de tatuaje:** la lista `STYLES` al inicio de `app.js`.
- **Ícono:** `app/src/main/res/drawable/ic_launcher.xml`.

## Publicar en Google Play (opcional)

El APK de GitHub está firmado con una clave de prueba: sirve para instalarlo directamente,
pero no para subirlo a Google Play. Para Google Play necesitas una cuenta de desarrollador
(pago único de 25 USD) y firmar la app con tu propia clave.

## Abrir con Android Studio (alternativa)

Si instalas Android Studio, toca **File → Open**, elige esta carpeta y luego
**Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
