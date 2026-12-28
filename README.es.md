# Cross-Games

![Node](https://img.shields.io/badge/Node-24-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![CI](https://github.com/cxnieto/cross-games/actions/workflows/ci.yml/badge.svg)

**Red social y de chat en tiempo real para gamers (18+).** DMs, grupos, foros estilo Reddit por juego, idioma y país,
feed social, stories, presencia en vivo, "jugando ahora" con Steam y moderación. Tema Dracula con acento rojo.

> Proyecto personal de **Christian Xavier Nieto** ([@cxnieto](https://github.com/cxnieto)).

<p align="center"><img src="img/landing.jpg" alt="Landing de Cross-Games" width="800"></p>
<p align="center">
  <img src="img/feed.jpg" alt="Feed con stories y panel de exploración" width="49%">
  <img src="img/forums.jpg" alt="Foros con hilos populares" width="49%">
</p>

**[Pruébalo en tu navegador](https://christian-nieto.vercel.app/cross-games/index.html)**, sin cuenta y sin instalar nada: la
base de datos y el servidor de verdad corren dentro de la página, con cuentas inventadas. Nada se guarda.
[Read me in English](README.md).

## Demo local en 1 minuto

**Con Docker** (PostgreSQL real): `docker compose up --build --detach` y abre http://localhost:3000. Para llenarlo de cuentas
inventadas, `docker compose run --rm seed`.

**Windows:** doble clic en `iniciar.bat`. Instala dependencias, carga los datos demo la primera vez y abre
http://localhost:5173. En el login pulsa **"Probar con la cuenta demo"** (`demo` / `demo12345`).

Manual:

```powershell
cd server; Copy-Item .env.example .env; npm install; npm run seed; npm run dev   # :3000
cd web;    Copy-Item .env.example .env; npm install; npm run dev                 # :5173
```

El seed genera 2,500 cuentas, 40 foros, 3,500 hilos, 8,000 publicaciones y unos 30,000 comentarios.
Todas las cuentas demo se marcan con `users.is_demo` y se borran con `npm run seed -- --force`.

## Funcionalidades

- **Auth:** registro con verificación por email (código de 7 dígitos, HMAC, 15 min, 5 intentos, reenvío cada 60 s),
  login por nickname o email, sesión en cookie httpOnly firmada, reset de contraseña.
- **Foros:** comunidades con descripción, juego, idioma, continente y país; hilos con votos y orden
  `hot`/`new`/`top`; comentarios anidados; chat en vivo por foro; listado global de hilos populares.
- **Social:** feed "Para ti" y "Amigos" con scroll infinito, likes, comentarios, menciones `@nick`, stories de 24 h,
  amigos, notificaciones en vivo y panel de exploración (foros en tendencia, jugando ahora, jugadores sugeridos).
- **Chat:** DMs y grupos privados (máx. 20) con reacciones, imágenes, "escribiendo…" y no leídos.
- **Steam:** vinculación OpenID y "jugando ahora".
- **Moderación:** bloquear y reportar.

## Stack

- **Backend:** Node 24, TypeScript, Fastify 5, Socket.IO, PostgreSQL (`pg`) o PGlite embebido en local,
  argon2id, Zod, helmet, rate-limit, Resend o SMTP, Cloudflare R2.
- **Frontend:** React 19, Vite 8, Tailwind v4, Motion, lucide-react, Inter y Space Grotesk autoalojadas.

## Arquitectura

- `server/` y `web/` aislados. Backend en capas por módulo: `routes → service → repo`, SQL parametrizado sin ORM.
- Interfaz `Db` única: PGlite en desarrollo y tests, PostgreSQL real cuando existe `DATABASE_URL`.
- Interfaz `Storage`: disco local o R2 según variables de entorno.
- En producción Fastify sirve el build del front y la API bajo `/api` en el mismo dominio, así la cookie de sesión
  y el WebSocket funcionan sin CORS ni cookies de terceros.
- Migraciones SQL versionadas en `server/src/db/migrations/`, aplicadas al arrancar.

## Seguridad

Helmet (HSTS, nosniff, frame-options), rate limit global (300/min por IP) y estricto en auth (10/min), límite de
mensajes por socket, cookies `httpOnly` + `SameSite=Lax` + `Secure` en producción, contraseñas con argon2id,
códigos hasheados, CORS cerrado al dominio en producción.

## Deploy gratuito

1. **Base de datos:** crea un proyecto en [Neon](https://neon.com) y copia la connection string.
2. **Imágenes (opcional):** crea un bucket en Cloudflare R2 con acceso público y un token S3.
3. **Email:** Resend con dominio verificado, o Gmail SMTP con contraseña de aplicación
   (`SMTP_URL=smtps://usuario%40gmail.com:APP_PASSWORD@smtp.gmail.com:465`).
4. **Servicio:** en [Render](https://render.com) → New → Blueprint → este repo (`render.yaml`). Completa
   `DATABASE_URL`, `WEB_ORIGIN=https://<app>.onrender.com` y `API_ORIGIN=https://<app>.onrender.com/api`.
5. **Datos demo (opcional):** desde tu PC, `DATABASE_URL=... npm run seed --prefix server`.

El plan gratis de Render se suspende tras 15 minutos sin tráfico y tarda alrededor de un minuto en despertar.

## Tests

```powershell
cd server; Copy-Item .env.example .env; npm run typecheck; npm test
```

CI en GitHub Actions: typecheck y tests del backend, build del front y de la demo, y la versión de Docker contra un
PostgreSQL real.

## Licencia

MIT
