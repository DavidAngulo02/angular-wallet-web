# Angular Wallet Personal — Web & PWA (Vercel + Supabase E2EE)

Versión web instalable (**PWA**) de **Angular Wallet Personal**, diseñada para **Android, iPhone y escritorio** con estética dark obsidian + azul eléctrico y sincronización opcional **Zero-Knowledge E2EE** sobre **Supabase Free Tier** y **Vercel Free Tier**.

> **Nota:** Mantiene intactos el proyecto Android nativo (`AngularWalletPersonal`) y el proyecto de calendario (`subvault`). Permite importar y exportar directamente el respaldo `.json` del APK Android.

## Funciones incluidas

- **3 saldos independientes:** Tarjeta, Efectivo y **Tarjeta Ko'ox** (aparte, con ventana de transbordo gratis de 90 min).
- **Gastos generales:** Tiendita, OXXO, Súper y Cenas (edición, eliminación con confirmación y Deshacer 5 s).
- **Ko'ox y transporte:** Registro de viaje normal, transbordo gratis, recarga, rutas de Campeche y aviso de saldo bajo.
- **Medicinas y farmacias:** Catálogo, histórico de precios con gráfica lineal y comparativa *Más económica / Más cara*.
- **Lavandería:** Montones personalizables, prendas predeterminadas y personalizadas, *Repetir última orden*, estado (*Enviada / Lista / Recogida*), conteo de piezas devueltas y gasto mensual por montón.
- **Gastos fijos:** Pagos mensuales fijos o variables con reembolso automático al eliminar.
- **Transferencias y préstamos:** Contactos, abonos parciales y toggle opcional para afectar saldo.
- **Metas de ahorro:** Progreso animado, plan mensual y abonos/retiros con toggle opcional de saldo.
- **Precios de canasta:** Seguimiento de productos básicos y comparativa entre tiendas.
- **Rutinas rápidas (1 toque):** Atajos para gastos frecuentes, Ko'ox y lavandería.
- **Arqueo de efectivo:** Conteo por denominaciones MXN, diferencia y ajuste directo a Efectivo.
- **Recordatorios de pago:** Banner persistente dentro de la app, exportación **`.ics` con alarmas `VALARM`**, soporte de **Notification API / Service Worker** y hook `push` listo para Web Push VAPID.
- **Análisis y calendario heatmap:** Gráficas animadas (línea, dona, barras), filtro `7D / 30D / Mes / Año / Todo`, separación *Tarjeta + Efectivo* vs *Ko'ox aparte*, CSV y reporte imprimible/PDF.
- **Búsqueda global:** Por texto, módulo, rango de fechas, montos, método de pago, persona/montón y ordenamiento.
- **Fotos de tickets:** Compresión automática en el navegador (`max 1024px` JPEG) guardadas en **IndexedDB** y subida cifrada opcional a Supabase Storage (`encrypted_receipts`).
- **Seguridad dual:**
  - **Modo local instantáneo** + PIN opcional con **PBKDF2-SHA256** (bloqueo 30 s tras 5 intentos fallidos).
  - **Nube Supabase Zero-Knowledge E2EE** (`PBKDF2 600,000 iter.` + `AES-256-GCM` + `wrapped_dek` + Recovery Key de 24 caracteres + RLS).
- **Respaldo APK `.json`:** Importa y exporta el mismo formato exacto de las 22 tablas de la app Android (`schema_version: 4`).

## Inicio rápido local

```bash
npm install
npm run dev
```

Abre `http://localhost:5174` (usa `localhost` o `HTTPS` para `crypto.subtle` y PWA).

## Despliegue gratis (Supabase + Vercel)

1. **Supabase Free Tier:**
   - Crea un proyecto en [supabase.com](https://supabase.com).
   - En **SQL Editor**, ejecuta completo [`supabase/schema.sql`](./supabase/schema.sql).
   - En **Authentication → Providers → Email**, deja activo Email/Password.
   - Copia `Project URL` y `anon public key` desde **Project Settings → API**.
2. **Variables de entorno** (en `.env.local` y en **Vercel → Settings → Environment Variables**):
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu_anon_public_key
   ```
3. **Vercel Free Tier:**
   - Sube esta carpeta a un repo de GitHub e impórtalo en [vercel.com](https://vercel.com) (preset **Vite**, `vercel.json` ya está incluido).
   - Haz **Deploy** y agrega tu URL `https://tu-app.vercel.app` en Supabase → **Authentication → URL Configuration**.
4. **Instalar como PWA:**
   - **Android (Chrome):** menú `⋮` → *Instalar aplicación*.
   - **iPhone (Safari):** *Compartir* → *Agregar a pantalla de inicio*.

## Scripts

- `npm run dev`: servidor local con HMR.
- `npm run typecheck`: verificación estricta TypeScript (`tsc --noEmit`).
- `npm run build`: compilación de producción en `dist/`.
- `npm run preview`: vista previa local del build de producción.
