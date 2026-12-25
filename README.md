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
  <a href="#arquitectura-de-alto-nivel"><strong>Arquitectura</strong></a> ·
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
| **Nuevo gasto / ingreso rápido** | Teclado numérico dedicado, selector de método, intérprete de frases en español (`"80 pesos oxxo"`, `"transbordo koox"`), tickets comprimidos, *swipe* en filas, duplicar movimientos y **Deshacer 7 s** |
| **Ko'ox y transporte (Campeche)** | Rutas locales, registro en **1 toque**, tarifa general/preferencial, **transbordo gratis de 90 min con contador en vivo**, recargas y aviso de saldo bajo |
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
| **Modo local y dispositivo confiable** | Opción *"Usar solo en este dispositivo (sin cuenta)"*, **PIN opcional (PBKDF2)** con bloqueo de 30 s tras 5 intentos fallidos y llave no extraíble en **IndexedDB** para auto-desbloqueo |
| **Sincronización y RLS** | **Supabase Realtime** entre dispositivos + políticas **Row Level Security (RLS)** y funciones con `search_path` restringido en [`supabase/schema.sql`](./supabase/schema.sql) |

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

## Arquitectura de alto nivel

El proyecto separa la interfaz React de la lógica criptográfica, los cálculos analíticos, la interoperabilidad con Android y la persistencia cifrada:

| Capa | Patrón / Rol | Responsabilidad |
|---|---|---|
| **Configuración** | *Single Source of Truth* | Paleta visual, catálogos neutros, rutas Ko'ox de Campeche y parámetros globales. |
| **Motor Criptográfico** | Encapsulación (`Web Crypto API` + `IndexedDB`) | Derivación `PBKDF2-SHA256` (600,000 iter.), `AES-256-GCM`, *Envelope Encryption*, *Recovery Key*, PIN `PBKDF2` y llave no extraíble para dispositivo confiable. |
| **Dominio & Analítica** | *Unified Ledger* & Servicios | Presupuesto diario sugerido, alertas activas, heatmap mensual, intérprete en español y recordatorios locales / `.ics`. |
| **Interoperabilidad & Tickets** | Adaptadores de formato & Storage | Importación/exportación bidireccional `.json` (22 tablas compatibles con APK Android), CSV, reporte PDF y compresión/cifrado de tickets. |
| **Persistencia & Sincronización** | *Offline-first* + Cloud E2EE | Almacenamiento local inmediato, snapshots cifrados atómicos en Supabase y sincronización **Realtime** entre dispositivos. |
| **Presentación & PWA** | React 19 + Hooks + Framer Motion | 16 vistas móviles, *swipe*, barra *Deshacer* (7 s), *shortcuts* PWA y aviso automático de actualización (*Service Worker v3*). |

> *La estructura interna del código se mantiene desacoplada y modular dentro de `src/`.*

### Decisiones de ingeniería

- **¿Por qué snapshot cifrado atómico en lugar de filas sueltas en texto plano?** — Garantiza consistencia total entre los 3 saldos independientes (*Tarjeta*, *Efectivo* y *Ko'ox*), reembolsos automáticos y *Deshacer* (7 s), evitando que el servidor infiera montos o patrones de gasto.
- **¿Por qué Zero-Knowledge (E2EE) con Envelope Encryption?** — Si la base de datos fuera comprometida, solo expondría blobs `AES-256-GCM` opacos. Separar la `DEK` de la frase maestra permite cambiar contraseñas o recuperar la bóveda sin re-cifrar todo.
- **¿Por qué SPA (Vite) + PWA en lugar de SSR?** — Ningún dato financiero en texto plano cruza un servidor intermedio; carga al instante en Android/iPhone y funciona offline con *Service Worker* y **shortcuts** nativos.
- **¿Por qué RLS endurecida en Postgres?** — Defensa en profundidad: además del cifrado E2EE en cliente, cada usuario autenticado solo accede a sus propios registros y tickets (`(select auth.uid()) = user_id`).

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
