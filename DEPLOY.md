# Despliegue de LAFARYAT en Laravel Cloud

Guía paso a paso para publicar el sistema en producción.
Lo marcado con 👤 lo hace el dueño de las cuentas (crear cuentas, pagar, copiar contraseñas).

## Costos estimados

| Concepto | Costo |
|---|---|
| Laravel Cloud, plan Starter | 5 USD/mes + consumo, con 5 USD de crédito mensual incluido. Primer mes gratis |
| Base de datos Laravel MySQL Flex | Se descuenta del consumo (~0.033 USD/hora encendida; se apaga sola sin uso) |
| Dominio (opcional) | Entre 10 y 40 USD/año. Los créditos del plan **no** cubren dominios |
| SSL (https) | Gratis y automático |
| GitHub (repositorio privado) | Gratis |

---

## 1. Cuentas 👤

1. Crea una cuenta gratuita en <https://github.com/signup>.
2. En GitHub, crea un repositorio **privado** y **vacío** llamado `lafaryat`, sin README, sin .gitignore y sin licencia: <https://github.com/new>.
3. Copia la URL del repositorio (por ejemplo, `https://github.com/TU-USUARIO/lafaryat.git`).
4. Crea la cuenta en <https://cloud.laravel.com> con **"Continue with GitHub"**, elige el plan **Starter** y agrega el medio de pago.

## 2. Subir el código a GitHub

Desde la carpeta del proyecto:

```powershell
git remote add origin https://github.com/TU-USUARIO/lafaryat.git
git push -u origin master
```

La primera vez se abre el navegador para iniciar sesión en GitHub.

## 3. Crear la aplicación en Laravel Cloud 👤

1. **+ New application** → **Continue with GitHub** → elige el repositorio `lafaryat`. En región, elige la más cercana a Perú (por ejemplo, *US East*) → **Create application**.
2. Abre el entorno (`main`/`master`) → **Settings**.

### 3.1 Runtime (General Settings → Runtime)
- PHP: **8.4**
- Node: **22**

### 3.2 Build commands
```bash
composer install --no-dev --optimize-autoloader
npm install -g pnpm
pnpm install --frozen-lockfile
pnpm run build
```

### 3.3 Deploy commands
```bash
php artisan migrate --force
php artisan optimize
```

### 3.4 Base de datos
En el lienzo del entorno: **Add resource → Database → Laravel MySQL (Flex)**. Conéctala al entorno; Cloud configura solo las variables `DB_*`.

### 3.5 Variables de entorno (Settings → Environment variables)
Cloud ya define `APP_KEY`, `APP_URL` y `DB_*`. Agrega estas:

```dotenv
APP_NAME=LAFARYAT
APP_ENV=production
APP_DEBUG=false
APP_LOCALE=es
APP_FALLBACK_LOCALE=es
LOG_LEVEL=error
SESSION_DRIVER=database
SESSION_ENCRYPT=true
CACHE_STORE=database
QUEUE_CONNECTION=sync
MAIL_MAILER=log
SUPER_ADMIN_NAME="Super Admin"
SUPER_ADMIN_USERNAME=superadmin
SUPER_ADMIN_EMAIL=correo-del-administrador@ejemplo.com
SUPER_ADMIN_PASSWORD=una-contraseña-larga-y-única
```

> Si Cloud no generó `APP_KEY`, crea una con `php artisan key:generate --show` y pégala.

### 3.6 Scheduler
En el clúster **App** activa **Scheduler**. Así se ejecuta cada noche `batches:mark-expired`, que marca los lotes vencidos.

### 3.7 Desplegar
Pulsa **Deploy**. Al terminar, la app queda en una dirección `https://….laravel.cloud`.

## 4. Datos iniciales

### 4.1 Roles y super admin
En el entorno: **Commands → Open console**, y ejecuta:
```bash
php artisan db:seed --force
```
En producción solo crea roles, permisos y el super admin con el usuario y la contraseña de `SUPER_ADMIN_*` (el inicio de sesión es por **usuario**, el correo es opcional). Después puedes borrar `SUPER_ADMIN_PASSWORD` de las variables.

### 4.2 Importar los Excel (productos, clientes y ventas)
Los Excel tienen datos de clientes, así que **no** se suben a GitHub. Se importan desde la PC conectándose a la base de producción:

1. 👤 En Cloud, abre la base de datos → **Edit settings → Enable public endpoint** → **View credentials**.
2. 👤 En la carpeta del proyecto, crea el archivo `.env.cloud`. Ya está en `.gitignore`, no se sube. Contenido:
   ```dotenv
   APP_ENV=production
   APP_KEY=   # la misma APP_KEY del entorno de Cloud
   DB_CONNECTION=mysql
   DB_HOST=   # host público de las credenciales
   DB_PORT=3306
   DB_DATABASE=
   DB_USERNAME=
   DB_PASSWORD=
   MYSQL_ATTR_SSL_CA="C:\Program Files\Git\mingw64\etc\ssl\certs\ca-bundle.crt"
   ```
3. Simula la importación y revisa el resumen:
   ```powershell
   php artisan lafaryat:importar --env=cloud --ventas="C:\ruta\ventas x laboratorio.xlsx" --clientes="C:\ruta\CLIENTES POR ZONA.xlsx" --registro="C:\ruta\registro de ventas.xlsx" --dry-run
   ```
4. Si todo está bien, repite el comando **sin** `--dry-run`.
5. 👤 Vuelve a **desactivar el public endpoint** de la base y borra `.env.cloud`.

## 5. Dominio propio (opcional) 👤

- **Comprarlo en Laravel Cloud:** *Network → Domains → New domain → Buy domain*. Queda configurado solo, con SSL automático.
- **Comprarlo en otro lado** (por ejemplo, un `.pe` en un registrador peruano o un `.com` en Cloudflare): agrégalo en *Network → Domains* y copia en tu proveedor los registros DNS (A y TXT) que muestra Cloud.

Después actualiza `APP_URL=https://tudominio` y vuelve a desplegar.

## 6. Después de publicar

- [ ] Entrar con el super admin y activar la verificación en dos pasos (Configuración → Seguridad).
- [ ] Crear los usuarios del personal desde **Usuarios** (quedan verificados automáticamente).
- [ ] Registrar compras o un conteo físico: el inventario importado deja el stock en 0, y el lote `INICIAL` tiene un vencimiento provisional.
- [ ] (Opcional) Configurar un correo real (Resend, Brevo, Mailgun) para "olvidé mi contraseña": cambiar `MAIL_MAILER` y sus credenciales.
- [ ] Revisar que Cloud tenga activados los backups automáticos de la base de datos.
