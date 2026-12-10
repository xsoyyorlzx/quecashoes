# QuecaShoes — E-Commerce de Sneakers & Calzado Urbano (Argentina)

Tienda online de calzado y sneakers inspirada en referentes argentinos (estilo Reah Company), construida con **React 19**, **Vite 6**, **React Router DOM 7** y **CSS puro** (variables CSS globales + hojas limpias y CSS Modules, sin Tailwind).

Incluye sincronización automática con el catálogo mayorista del proveedor en Supabase (sin catálogo ficticio), reglas masivas de precios propios, carrito deslizable con cierre por WhatsApp o web, guía de talles inteligente, botón de arrepentimiento (Ley 24.240) y panel de administración completo.

---

## Características principales

- **Catálogo real sincronizado con Supabase (`supplierSync.js`):**
  - Consume `POST /rest/v1/rpc/catalogo_sin_precios` y `GET /rest/v1/mayorista_portadas?select=categoria,foto_url` (con proxy Anti-CORS `/api/supplier` en desarrollo).
  - Extrae IDs únicos e inmutables (`/\/p\/(\d+)\//`), normaliza talles, stock real por talle, fotos `.webp` y guías `tc`/`tl`.
  - Sincronización automática cada 60 minutos + botón manual desde `/admin`.
  - Nunca sobrescribe precios, cuotas, badges, destacados manuales ni estado de publicación configurados en QuecaShoes.
- **Experiencia comercial de conversión:**
  - **Home:** Hero banner, franja de beneficios, carrusel visual de categorías con portadas reales, *Destacados de la semana*, *Lanzamientos / Deportivas*, *Últimas unidades / Outlet* y franja de confianza.
  - **Catálogo (`/productos` y `/categoria/:slug`):** Filtros instantáneos combinables por talle exacto (`26–45`), marca/categoría con contadores, rango de precio, switch *Solo últimos pares en stock*, chips removibles, drawer móvil y carga progresiva.
  - **Ficha de producto (`/producto/:id`):** Galería con zoom suave y swipe táctil móvil, modal *Ver medios de pago* (Transferencia, 1 y 3 cuotas sin interés CFT 0,00%, Débito y Efectivo), alerta de escasez, guía de talles inteligente, reseñas verificadas y carrusel de relacionados.
  - **Carrito deslizable:** Validación estricta de stock por talle, selector de medio de pago con recálculo en vivo, estimador de envío por Código Postal, cupones configurables, cierre por WhatsApp y formulario web de pedido.
  - **Panel Administrador (`/admin`):** Dashboard KPIs, log de novedades de sincronización, reglas de precios masivas por categoría/marca, edición inline de productos, gestión de pedidos (`Nuevo`, `Confirmado`, `Enviado`, `Entregado`) y configuración en vivo de la tienda.
- **Institucional & SEO:** Guía de talles ilustrada (`/guia-de-talles`), Preguntas Frecuentes (`/preguntas-frecuentes`), Política de Cambios y Devoluciones (`/cambios-y-devoluciones`), Botón de Arrepentimiento (Res. 424/2020), botón flotante contextual de WhatsApp, Skeleton Loaders, Toasts y metadatos Open Graph dinámicos por producto.

---

## Requisitos previos

- **Node.js** `>= 20`
- **npm** `>= 10`

---

## Instalación y configuración local

1. **Cloná el repositorio e instalá dependencias:**

   ```bash
   git clone <url-del-repositorio>
   cd quecashoes
   npm install
   ```

2. **Configurá las variables de entorno:**

   Copiá `.env.example` a `.env` y completá tu clave real de Supabase (`VITE_SUPPLIER_SUPABASE_KEY`):

   ```bash
   cp .env.example .env
   ```

   Variables disponibles en `.env`:

   | Variable | Descripción | Ejemplo |
   | --- | --- | --- |
   | `VITE_BRAND_NAME` | Nombre comercial de la marca | `QuecaShoes` |
   | `VITE_WHATSAPP_NUMBER` | WhatsApp comercial con código de país (sin `+`) | `5491100000000` |
   | `VITE_SUPPLIER_SUPABASE_URL` | URL base del proyecto Supabase del proveedor | `https://qvtgjgbvyxmmlczhejxn.supabase.co` |
   | `VITE_SUPPLIER_SUPABASE_KEY` | API key pública (`anon`) del proveedor | `eyJhbGci...` |

3. **Levantá el servidor de desarrollo:**

   ```bash
   npm run dev
   ```

   La aplicación correrá en `http://localhost:5173`. En desarrollo, Vite redirige automáticamente las llamadas de `/api/supplier/*` hacia Supabase inyectando los headers Anti-CORS configurados en `vite.config.js`.

---

## Configuración inicial de precios y primera sincronización

Como el catálogo del proveedor (`catalogo_sin_precios`) no trae precios minoristas, seguí estos 3 pasos desde el Panel Administrador:

1. Ingresá a **`/admin`** (acceso inicial configurable en `src/context/AuthContext.jsx`: `admin@quecashoes.com.ar` / `queca2026`).
2. En la pestaña **Reglas de Precios**, definí tus precios base por categoría/marca (ej. *Ojotas: $35.000*, *Niños: $52.000*, *Deportivas: $85.000*, *Resto: $78.000*), el porcentaje de descuento por transferencia (`25%`) y las cuotas sin interés (`3`), dejando activo **"Aplicar regla automáticamente a modelos nuevos"**.
3. Presioná **"Sincronizar catálogo ahora"**. Todos los modelos reales del proveedor se importarán con sus fotos `.webp`, talles, stock y guías `tc`/`tl`, recibiendo automáticamente sus precios y publicándose en la tienda. Luego podés ajustar cualquier par de forma puntual desde la pestaña **Productos** (edición inline) y personalizar WhatsApp, barra de anuncios y Alias bancario en **Configuración de Tienda**.

---

## Scripts disponibles

```bash
npm run dev      # Servidor de desarrollo Vite con proxy Anti-CORS
npm run build    # Compilación optimizada de producción en /dist
npm run preview  # Vista previa local del build de producción
npm test         # Ejecuta las pruebas unitarias (normalización, filtros, reglas y pedidos)
```

---

## Despliegue en producción

El proyecto ya incluye archivos de configuración listos para SPA routing y proxy `/api/supplier`:

### Opción A — Netlify (`netlify.toml` incluido)

1. Conectá tu repositorio en [Netlify](https://app.netlify.com/).
2. Configuración de build (detectada automáticamente por `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. En **Site configuration → Environment variables**, agregá `VITE_BRAND_NAME`, `VITE_WHATSAPP_NUMBER`, `VITE_SUPPLIER_SUPABASE_URL` y `VITE_SUPPLIER_SUPABASE_KEY`.
4. Hacé clic en **Deploy site**. Las redirecciones de `netlify.toml` resuelven tanto las rutas de React Router como el proxy Anti-CORS en `/api/supplier/*`.

### Opción B — Vercel (`vercel.json` incluido)

1. Importá tu repositorio en [Vercel](https://vercel.com/new) (framework preset: **Vite**).
2. En **Settings → Environment Variables**, cargá las 4 variables de `.env.example`.
3. Hacé clic en **Deploy**. `vercel.json` configura el fallback de rutas SPA hacia `/index.html` y el rewrite `/api/supplier/*`.

> **Nota para producción con persistencia centralizada:** La capa de almacenamiento está desacoplada en `src/api/catalogRepository.js` (`load`, `save`, `clear`, `subscribe`), lista para reemplazar `localStorage` por tu propia instancia de PostgreSQL/Supabase o Firebase sin modificar componentes ni contextos.
