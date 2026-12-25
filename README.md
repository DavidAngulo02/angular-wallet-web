<div align="center">

<img src="./docs/banner.svg" alt="Angular Wallet Personal — Finanzas personales, Ko'ox, medicinas y lavandería Zero-Knowledge E2EE" width="100%" />

<br />

<p>
  <strong>Controla tus saldos de Tarjeta, Efectivo y Tarjeta Ko'ox por separado, tus gastos diarios, medicinas, lavandería por montones y recordatorios de pago — instalable como app (PWA) con cifrado real de extremo a extremo (Zero-Knowledge).</strong>
</p>

<p>
  <a href="https://angular-wallet-personal.vercel.app"><img src="https://img.shields.io/badge/App_en_vivo-angular--wallet--personal-5362FF?style=for-the-badge&logo=vercel&logoColor=white" alt="Abrir Angular Wallet Personal en vivo" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Autor-David_Angulo-5362FF?style=flat-square&logo=github&logoColor=white" alt="Autor David Angulo" />
  <img src="https://img.shields.io/badge/Version-1.0.0-7281FF?style=flat-square" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0A0B0E" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Framer_Motion-12-A87CFF?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/E2EE-AES--256--GCM-4ADE80?style=flat-square&logo=letsencrypt&logoColor=052E16" alt="E2EE AES-256-GCM" />
  <img src="https://img.shields.io/badge/Supabase-Free_Tier-3ECF8E?style=flat-square&logo=supabase&logoColor=052E16" alt="Supabase" />
  <img src="https://img.shields.io/badge/Vercel-Live-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  <img src="https://img.shields.io/badge/Licencia-All_Rights_Reserved-F43F5E?style=flat-square" alt="All Rights Reserved" />
</p>

<p>
  <a href="https://angular-wallet-personal.vercel.app"><strong>App en vivo</strong></a> ·
  <a href="#demo-animada"><strong>Demo</strong></a> ·
  <a href="#vista-previa"><strong>Capturas</strong></a> ·
  <a href="#módulos-incluidos"><strong>Módulos</strong></a> ·
  <a href="#arquitectura-zero-knowledge-e2ee"><strong>Seguridad E2EE</strong></a> ·
  <a href="#estructura-del-proyecto"><strong>Arquitectura</strong></a> ·
  <a href="#despliegue-gratis-supabase--vercel"><strong>Despliegue</strong></a>
</p>

</div>

---

## Por qué la construí

Nació para llevar las finanzas reales del día a día en un solo lugar —**transporte Ko'ox de Campeche** con transbordo gratis de 90 minutos, **medicinas** con histórico por farmacia, **gastos generales**, **lavandería por montones** y **recordatorios de pago**— tan rápida y clara en **Android, iPhone y PC** como una app nativa, pero con **privacidad real**: sin que el servidor ni la base de datos vean jamás montos, nombres ni tickets en texto plano.

> **Compatible al 100% con el APK Android:** importa y exporta el mismo respaldo `.json` de las 22 tablas (`schema_version: 4`).

---

## Demo animada

<div align="center">
  <img src="./docs/demo.gif" alt="Demo animada de Angular Wallet Personal — Login E2EE, saldos independientes, nuevo gasto, Ko'ox, lavandería y análisis" width="300" />
  <br />
  <sub>Login Zero-Knowledge E2EE, 3 saldos independientes, teclado numérico, Ko'ox (90 min gratis), lavandería por montones y gráficas animadas.</sub>
</div>

---

## Vista previa

> Diseñada **dark-first (Obsidian Navy + Electric Blue)** e instalable como app (**PWA**) en **Android** y **iPhone**.

<div align="center">

### Versión Web / PWA en producción

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/screenshots/web-login.png" alt="Pantalla de login AuthGate E2EE en producción" width="220" /><br />
      <sub><b>Login &amp; Bóveda E2EE</b><br />Auth Supabase, recuperación y modo local</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/web-nuevo-gasto.png" alt="Nuevo gasto en la versión Web PWA" width="220" /><br />
      <sub><b>Nuevo gasto (Web/PWA)</b><br />Teclado numérico, intérprete y tickets</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/web-ajustes.png" alt="Ajustes, nube Supabase E2EE y respaldos APK" width="280" /><br />
      <sub><b>Ajustes, Nube E2EE y APK</b><br />Sync cifrada, PIN PBKDF2 e importador JSON</sub>
    </td>
  </tr>
</table>

### Diseño y módulos principales

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/screenshots/home-saldos.png" alt="Inicio con 3 saldos independientes" width="215" /><br />
      <sub><b>Inicio y 3 saldos</b><br />Tarjeta + Efectivo y Ko'ox aparte</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/koox-transporte.png" alt="Módulo Tarjeta Ko'ox Campeche" width="215" /><br />
      <sub><b>Tarjeta Ko'ox (aparte)</b><br />Tarifa $12, recargas y rutas</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/lavanderia-orden.png" alt="Nueva orden de lavandería por montones" width="215" /><br />
      <sub><b>Lavandería por montones</b><br />Prendas personalizadas y conteo</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="3">
      <table>
        <tr>
          <td align="center" width="50%">
            <img src="./docs/screenshots/modulos-hub.png" alt="Hub de módulos" width="215" /><br />
            <sub><b>Hub de módulos</b><br />Acceso rápido a los 12 apartados</sub>
          </td>
          <td align="center" width="50%">
            <img src="./docs/screenshots/analisis-graficas.png" alt="Análisis y gráficas animadas" width="215" /><br />
            <sub><b>Análisis y gráficas</b><br />Cartera separada de Ko'ox</sub>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

</div>

---

## Módulos incluidos

| Módulo | Lo que resuelve |
|---|---|
| **Inicio y 3 saldos independientes** | **Tarjeta + Efectivo** en el balance principal y **Tarjeta Ko'ox aparte**, checklist *Primeros pasos*, presupuesto con sugerido diario y alertas activas |
| **Nuevo gasto / ingreso rápido** | Teclado numérico dedicado, selector de método, intérprete de frases en español (`"80 pesos oxxo"`, `"transbordo koox"`), tickets comprimidos y **Deshacer 5 s** |
| **Ko'ox y transporte (Campeche)** | Rutas locales, tarifa general/preferencial, **transbordo gratis de 90 min con contador en vivo**, recargas y aviso de saldo bajo |
| **Gastos generales** | Tiendita, OXXO, Súper y Cenas con filtro por categoría, edición rápida y confirmación al borrar |
| **Medicinas y farmacias** | Catálogo con ciclo de recompra, **gráfica histórica de precio** y comparativa *Más económica / Más cara* por farmacia |
| **Lavandería por montones** | Montones personalizables, prendas predeterminadas y personalizadas, *Repetir última orden*, estado (*Enviada / Lista / Recogida*), piezas devueltas y gasto mensual por montón |
| **Gastos fijos** | Pagos mensuales fijos o variables con alerta de vencimiento y reembolso automático al eliminar |
| **Transferencias y préstamos** | Contactos con avatar/iniciales, apoyos, préstamos dados/recibidos, gastos compartidos y abonos con sincronización opcional de saldo |
| **Metas de ahorro** | Progreso visual animado, plan mensual y abonos/retiros con sincronización opcional de saldo |
| **Precios de canasta** | Histórico y gráfica de productos básicos para detectar si suben o bajan entre tiendas |
| **Recordatorios de pago** | **Banner persistente en la app**, exportación **`.ics` con alarmas `VALARM`**, Notification API / Service Worker y hook `push` |
| **Arqueo de efectivo** | Conteo físico por billetes y monedas MXN, diferencia automática y ajuste al saldo de Efectivo |
| **Rutinas 1 toque** | Atajos configurables para gastos frecuentes y viajes Ko'ox |
| **Análisis, Heatmap y Búsqueda** | Gráficas animadas (línea, dona, barras), calendario heatmap mensual, búsqueda global por fecha/monto/texto, **CSV** y **reporte PDF imprimible** |

---

## Arquitectura Zero-Knowledge (E2EE)

En **Angular Wallet Personal**, el servidor **nunca** ve tus saldos, movimientos, medicinas, montos, contactos ni fotos de tickets en texto plano. Todo se cifra en el navegador con **Web Crypto API** antes de enviarse a Supabase.

```mermaid
flowchart LR
    A["Frase Maestra<br/>(solo en tu dispositivo)"] -->|"PBKDF2-SHA256<br/>600,000 iter + salt 32B"| B["KEK<br/>(llave envolvente)"]
    R["Recovery Key<br/>(24 caracteres)"] -->|"PBKDF2-SHA256<br/>600,000 iter + salt 32B"| BR["KEK Recuperación"]
    B -->|"AES-256-GCM wrap"| D["DEK aleatoria 256-bit"]
    BR -->|"AES-256-GCM wrap"| D
    D -->|"Cifra cartera (22 tablas)<br/>y tickets (.bin) con IV 12B"| C["Ciphertext opaco"]
    C -->|"RLS auth.uid() = user_id"| S[("Supabase Postgres<br/>+ Storage privado")]
```

| Propiedad de seguridad | Implementación |
|---|---|
| **Cifrado de datos y tickets** | `AES-256-GCM` autenticado (fotos comprimidas `max 1024px` antes de cifrar) |
| **Derivación de llave (KDF)** | `PBKDF2-HMAC-SHA256` con **600,000 iteraciones** (`salt` de 32 bytes) |
| **Acceso y recuperación** | Pantalla `AuthGate` estilo *Calendar Finance*: login, registro, recuperación de contraseña, bóveda E2EE y **Recovery Key de 24 caracteres** (copiable y descargable `.txt`) |
| **Modo local instantáneo** | Opción *"Usar solo en este dispositivo (sin cuenta)"* + **PIN opcional (PBKDF2)** con bloqueo de 30 s tras 5 intentos fallidos |
| **Aislamiento multi-tenant** | Políticas **Row Level Security (RLS)** en [`supabase/schema.sql`](./supabase/schema.sql) para tablas y bucket privado `encrypted_receipts` |

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| **Frontend** | React 19 · TypeScript 5.7 · Vite 6 (chunks separados) |
| **Estilos y Animaciones** | Tailwind CSS v4 · Framer Motion 12 · Lucide Icons |
| **Criptografía** | Web Crypto API nativa (`PBKDF2-SHA256` + `AES-256-GCM`) |
| **Backend (Free Tier)** | Supabase Auth + PostgreSQL + Realtime + RLS + Storage privado |
| **Hosting (Free Tier)** | Vercel (`vercel.json` con rewrites SPA y cabeceras CSP) |
| **PWA** | `manifest.webmanifest` + Service Worker + íconos PNG (`192`, `512`, `apple-touch-icon`) |

---

## Estructura del proyecto

> **Para revisión técnica / reclutadores:** puedes abrir directamente las 5 piezas clave de `src/core/` y [`supabase/schema.sql`](./supabase/schema.sql) (multi-tenancy, RLS con `(select auth.uid()) = user_id` y funciones con `search_path = ''`):
> - [`crypto.ts`](./src/core/crypto.ts) — `PBKDF2-SHA256` (600,000 iter.), `AES-256-GCM`, *Envelope Encryption*, *Recovery Key* y hash PIN `PBKDF2`.
> - [`repository.ts`](./src/core/repository.ts) — persistencia local y sincronización de snapshots cifrados E2EE en Supabase.
> - [`apkImportExport.ts`](./src/core/apkImportExport.ts) — importación/exportación bidireccional `.json` (22 tablas compatibles con APK Android), CSV, PDF e `.ics`.
> - [`analytics.ts`](./src/core/analytics.ts) — motor unificado, presupuesto diario sugerido, alertas y calendario heatmap.
> - [`receipts.ts`](./src/core/receipts.ts) — compresión cliente (`max 1024px` JPEG), IndexedDB y subida cifrada opcional a Supabase Storage.
> - [`deviceKeyStore.ts`](./src/core/deviceKeyStore.ts) — llave de bóveda confiable en IndexedDB para desbloqueo automático en este dispositivo.

```text
angular-wallet-web/
├── docs/                        # Banner SVG y capturas del README
├── public/                      # PWA manifest, Service Worker e íconos PNG/SVG
├── supabase/
│   └── schema.sql               # user_vaults, encrypted_wallet_snapshots, bucket y RLS
└── src/
    ├── components/
    │   ├── AuthGate.tsx         # Login, registro, recuperación, bóveda E2EE y Recovery Key
    │   ├── charts.tsx           # Gráficas animadas (línea, dona, barras, heatmap)
    │   └── ui.tsx               # Primitivas fintech obsidian, dock flotante, PIN, tickets
    ├── core/
    │   ├── analytics.ts         # Motor unificado, presupuesto diario, alertas y heatmap
    │   ├── apkImportExport.ts   # Import/export bidireccional .json APK + CSV + PDF + .ics
    │   ├── config.ts            # Paleta, catálogos neutros y rutas Ko'ox de Campeche
    │   ├── crypto.ts            # Zero-Knowledge E2EE + hash PIN PBKDF2
    │   ├── deviceKeyStore.ts    # Dispositivo confiable (IndexedDB) para auto-desbloqueo
    │   ├── format.ts            # Formato MXN, fechas, parseo seguro de decimales
    │   ├── notifications.ts     # Recordatorios persistentes y Web Notifications
    │   ├── receipts.ts          # Compresión cliente + IndexedDB + Supabase Storage cifrado
    │   ├── repository.ts        # Persistencia local y snapshots cifrados en Supabase
    │   ├── supabase.ts          # Cliente Supabase con fallback limpio a modo local
    │   └── voiceParser.ts       # Intérprete en español para captura rápida
    ├── hooks/
    │   └── useWallet.ts         # Controlador reactivo completo (CRUD, Undo 5s, sync E2EE)
    ├── types/
    │   └── wallet.ts            # Modelos TypeScript (espejo de las 22 tablas Android)
    ├── views/                   # 16 pantallas + modal QuickEntrySheet
    └── App.tsx                  # AuthGate, Onboarding, navegación con historial y dock
```

---

## Inicio rápido local

```bash
git clone https://github.com/DavidAngulo02/angular-wallet-web.git
cd angular-wallet-web
npm install
npm run dev
```

Abre `http://localhost:5174` *(usa `localhost` o `HTTPS` para `crypto.subtle` y PWA)*.

---

## Despliegue gratis (Supabase + Vercel)

### 1. Configurar Supabase (Free Tier)
1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor**, ejecuta completo [`supabase/schema.sql`](./supabase/schema.sql).
3. En **Authentication → Providers → Email**, deja activo *Email/Password*.
4. En **Project Settings → API**, copia `Project URL` y `publishable / anon key`.

### 2. Variables de entorno
Copia `.env.example` a `.env.local` (desarrollo) y agrégalas en **Vercel → Settings → Environment Variables**:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_publishable_o_anon
```

### 3. Desplegar en Vercel (Free Tier)
1. Importa este repositorio en [vercel.com](https://vercel.com) (preset **Vite**, `vercel.json` ya está incluido).
2. Despliega y añade tu URL `https://angular-wallet-personal.vercel.app` en Supabase → **Authentication → URL Configuration** (`Site URL` y `Redirect URLs`).

### 4. Instalar en Android o iPhone
- **Android (Chrome):** abre [angular-wallet-personal.vercel.app](https://angular-wallet-personal.vercel.app) → menú **⋮** → **Instalar aplicación**.
- **iPhone (Safari):** botón **Compartir** → **Agregar a pantalla de inicio**.

---

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor local con HMR en el puerto `5174` |
| `npm run typecheck` | Verificación estricta de TypeScript (`tsc --noEmit`) |
| `npm run build` | Compila y divide chunks de producción en `dist/` |
| `npm run preview` | Sirve localmente la build de producción |

---

## Licencia

**Todos los derechos reservados — Copyright © 2026 David Angulo (`@DavidAngulo02`).**  
Consulta el archivo [`LICENSE`](./LICENSE) para más detalles.

---

<div align="center">
  <sub>Hecho con privacidad por diseño por <a href="https://github.com/DavidAngulo02"><strong>David Angulo (@DavidAngulo02)</strong></a> · <strong>Angular Wallet Personal</strong></sub>
  <!-- Añade aquí tu LinkedIn y correo profesional si deseas mostrarlos al pie -->
</div>
