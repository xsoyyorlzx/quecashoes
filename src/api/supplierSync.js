import { getTransferPrice, INSTALLMENTS_COUNT } from './pricing.js';
import { computeRulePricingForProduct } from './storeSettingsService.js';

export const DEFAULT_SUPPLIER_SUPABASE_URL = 'https://qvtgjgbvyxmmlczhejxn.supabase.co';
export const DEV_SUPPLIER_PROXY_PATH = '/api/supplier';
export const SUPPLIER_SYNC_INTERVAL_MS = 60 * 60 * 1000; // 60 minutos
export const PRODUCT_ID_REGEX = /\/p\/(\d+)\//;
export const BR_TO_AR_SIZE_OFFSET = -1; // Calzado Brasil -> Argentina (-1 talle)

const KNOWN_BRANDS = [
  'Nike',
  'Adidas',
  'Vans',
  'Puma',
  'New Balance',
  'All Star Converse',
  'DCSHOES',
  'Straye',
  'Jordan',
  'Converse',
  'Reebok',
  'Asics',
  'Salomon',
];

export function slugifyText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function isPlaceholderKey(key) {
  if (!key) return true;
  const upper = key.toUpperCase();
  return upper.includes('TU_KEY') || key.includes('...') || key === 'tu-supabase-anon-key';
}

export function getSupplierConfig(env = import.meta.env || {}) {
  const rawUrl = String(env.VITE_SUPPLIER_SUPABASE_URL || DEFAULT_SUPPLIER_SUPABASE_URL).trim();
  const key = String(env.VITE_SUPPLIER_SUPABASE_KEY || '').trim();
  const baseUrl = (rawUrl || DEFAULT_SUPPLIER_SUPABASE_URL).replace(/\/+$/, '');
  const useProxy =
    typeof window !== 'undefined' &&
    (Boolean(env.DEV) || String(env.VITE_SUPPLIER_USE_PROXY || '').toLowerCase() === 'true');
  const restBaseUrl = useProxy ? DEV_SUPPLIER_PROXY_PATH : `${baseUrl}/rest/v1`;

  return {
    baseUrl,
    restBaseUrl,
    useDevProxy: useProxy,
    key,
    hasPlaceholderKey: Boolean(key && isPlaceholderKey(key)),
    isConfigured: Boolean(baseUrl && key && !isPlaceholderKey(key)),
  };
}

/**
 * Extrae el número único de producto desde `fs[0]` usando la regex `/\/p\/(\d+)\//` (ej. "725").
 */
export function extractProductIdFromFotos(fotos = []) {
  const list = Array.isArray(fotos) ? fotos : [];
  if (list.length === 0) return null;

  const firstMatch = String(list[0] || '').match(PRODUCT_ID_REGEX);
  if (firstMatch?.[1]) {
    return firstMatch[1];
  }

  for (let i = 1; i < list.length; i += 1) {
    const match = String(list[i] || '').match(PRODUCT_ID_REGEX);
    if (match?.[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Convierte un talle numérico de Brasil a Argentina restando 1 (ej. 40 -> 39).
 */
export function convertBrSizeToAr(size) {
  if (typeof size === 'number' && Number.isFinite(size)) {
    return size + BR_TO_AR_SIZE_OFFSET;
  }
  const str = String(size ?? '').trim();
  if (/^\d+(\.\d+)?$/.test(str)) {
    return Number(str) + BR_TO_AR_SIZE_OFFSET;
  }
  return str;
}

function shiftSizeLabelBrToAr(label) {
  return String(label || '')
    .trim()
    .replace(/\d+/g, (match) => String(Math.max(1, Number(match) + BR_TO_AR_SIZE_OFFSET)));
}

function normalizeSizeKeyedMap(value, { numericValues = false, shiftLabelValues = false } = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    const arKey = String(convertBrSizeToAr(k));
    if (numericValues) {
      const parsed = Number(v);
      if (Number.isFinite(parsed)) {
        out[arKey] = parsed;
      }
    } else if (v !== null && v !== undefined && String(v).trim() !== '') {
      out[arKey] = shiftLabelValues ? shiftSizeLabelBrToAr(v) : String(v).trim();
    }
  }
  return out;
}

function inferBrand(nombre, categorias) {
  const haystack = `${nombre} ${categorias.join(' ')}`.toLowerCase();
  const matched = KNOWN_BRANDS.find((brand) => haystack.includes(brand.toLowerCase()));
  if (matched === 'Converse') return 'All Star Converse';
  return matched || 'QuecaShoes';
}

/**
 * Normaliza un producto del array `productos` de `catalogo_sin_precios`.
 */
export function normalizeSupplierProduct(item, fallbackIndex = 0) {
  const fotos = Array.isArray(item?.fs)
    ? item.fs.map((url) => String(url || '').trim()).filter(Boolean)
    : [];

  const nombre = String(item?.n || '').trim() || `Modelo Proveedor ${fallbackIndex + 1}`;
  const extractedId = extractProductIdFromFotos(fotos);
  const id = extractedId || slugifyText(nombre) || `modelo-${fallbackIndex + 1}`;

  const categorias = Array.isArray(item?.c)
    ? item.c.map((cat) => String(cat || '').trim()).filter(Boolean)
    : [];
  const talles = Array.isArray(item?.t) ? item.t.map((size) => convertBrSizeToAr(size)) : [];
  const stockPorTalle = normalizeSizeKeyedMap(item?.s, { numericValues: true });
  const guiaTallesCm = normalizeSizeKeyedMap(item?.tc, { numericValues: true });
  const guiaTallesLabel = normalizeSizeKeyedMap(item?.tl, {
    numericValues: false,
    shiftLabelValues: true,
  });
  const enStockProveedor = Array.isArray(item?.t) && item.t.length > 0;

  const marca = inferBrand(nombre, categorias);
  const nonBrandCategory =
    categorias.find((cat) => slugifyText(cat) !== slugifyText(marca)) ||
    categorias[0] ||
    'Urbanas';

  return {
    id,
    nombre,
    categorias,
    talles,
    stockPorTalle,
    fotos,
    guiaTallesCm,
    guiaTallesLabel,
    enStockProveedor,
    marca,
    marcaSlug: slugifyText(marca),
    categoriaPrincipal: nonBrandCategory,
    categoriaSlug: slugifyText(nonBrandCategory),
    source: 'supplier',
  };
}

/**
 * Normaliza las portadas recibidas de `/rest/v1/mayorista_portadas?select=categoria,foto_url`.
 */
export function normalizeSupplierCovers(rawCovers = []) {
  if (!Array.isArray(rawCovers)) return {};
  return rawCovers.reduce((acc, row) => {
    const categoria = String(row?.categoria || '').trim();
    const fotoUrl = String(row?.foto_url || '').trim();
    if (!categoria || !fotoUrl) return acc;
    const slug = slugifyText(categoria);
    acc[slug] = {
      categoria,
      slug,
      fotoUrl,
    };
    return acc;
  }, {});
}

/**
 * Consulta los 2 endpoints reales del proveedor en Supabase
 * (a través del proxy Anti-CORS `/api/supplier` en Vite dev o directo a `/rest/v1`):
 * 1) POST /rpc/catalogo_sin_precios (body `{}`)
 * 2) GET  /mayorista_portadas?select=categoria,foto_url
 */
export async function fetchSupplierCatalog({ fetchImpl = globalThis.fetch, env } = {}) {
  const config = getSupplierConfig(env);

  if (!config.isConfigured) {
    throw new Error(
      config.hasPlaceholderKey
        ? 'Reemplazá el placeholder de VITE_SUPPLIER_SUPABASE_KEY en .env por tu anon key real de Supabase.'
        : 'Configurá VITE_SUPPLIER_SUPABASE_KEY en .env para sincronizar con el catálogo del proveedor.',
    );
  }

  const isJwtKey = config.key.startsWith('eyJ');
  const authHeaders = {
    apikey: config.key,
    ...(isJwtKey ? { Authorization: `Bearer ${config.key}` } : {}),
  };

  const [catalogRes, coversRes] = await Promise.all([
    fetchImpl(`${config.restBaseUrl}/rpc/catalogo_sin_precios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({}),
    }),
    fetchImpl(`${config.restBaseUrl}/mayorista_portadas?select=categoria,foto_url`, {
      method: 'GET',
      headers: authHeaders,
    }),
  ]);

  if (!catalogRes.ok) {
    throw new Error(`Error al consultar catalogo_sin_precios (HTTP ${catalogRes.status}).`);
  }

  if (!coversRes.ok) {
    throw new Error(`Error al consultar mayorista_portadas (HTTP ${coversRes.status}).`);
  }

  const catalogPayload = await catalogRes.json();
  const coversPayload = await coversRes.json();

  const rawProducts = Array.isArray(catalogPayload?.productos)
    ? catalogPayload.productos
    : Array.isArray(catalogPayload)
      ? catalogPayload
      : [];

  const categoriasProveedor = Array.isArray(catalogPayload?.categorias)
    ? catalogPayload.categorias
    : [];

  const generadoProveedor =
    typeof catalogPayload?.generado === 'string' && catalogPayload.generado.trim()
      ? catalogPayload.generado.trim()
      : null;

  const productos = rawProducts.map((item, idx) => normalizeSupplierProduct(item, idx));
  const portadas = normalizeSupplierCovers(coversPayload);

  return {
    generadoProveedor,
    categoriasProveedor,
    productos,
    portadas,
    ultimaSincronizacion: new Date().toISOString(),
  };
}

/**
 * Fusiona los productos normalizados del proveedor con el catálogo propio de QuecaShoes:
 * - Actualiza automáticamente: `nombre`, `categorias`, `talles`, `stockPorTalle`,
 *   `fotos`, `guiaTallesCm`, `guiaTallesLabel` y `enStockProveedor`.
 * - NUNCA sobrescribe: `precioLista`, `precioTransferencia`, `cuotas`, `promoBadge`,
 *   `destacadoManual` ni `publicado` definidos por el administrador.
 * - Si un `id` previo ya no llega en `productos`, lo marca `enStockProveedor: false`
 *   para ocultarlo de la tienda pública sin borrar su precio ni configuración previa.
 */
export function mergeSupplierCatalog(
  existingProducts = [],
  supplierProducts = [],
  syncedAt = new Date().toISOString(),
  options = {},
) {
  const { pricingRules = null } = options;
  const shouldAutoPriceNew = Boolean(pricingRules?.autoApplyToNew);

  const existingById = new Map(existingProducts.map((item) => [String(item.id), item]));
  const seenSupplierIds = new Set();

  let added = 0;
  let updated = 0;
  let sizesUpdated = 0;
  let markedOutOfStock = 0;
  let autoPricedCount = 0;

  const merged = [];

  for (const sup of supplierProducts) {
    const id = String(sup.id);
    seenSupplierIds.add(id);
    const existing = existingById.get(id);

    if (existing) {
      updated += 1;
      const prevSizesSig = JSON.stringify(existing.stockPorTalle || {});
      const nextSizesSig = JSON.stringify(sup.stockPorTalle || {});
      if (prevSizesSig !== nextSizesSig) {
        sizesUpdated += 1;
      }

      merged.push({
        ...existing,
        id,
        nombre: sup.nombre,
        categorias: sup.categorias,
        talles: sup.talles,
        stockPorTalle: sup.stockPorTalle,
        fotos: sup.fotos,
        guiaTallesCm: sup.guiaTallesCm,
        guiaTallesLabel: sup.guiaTallesLabel,
        enStockProveedor: sup.enStockProveedor,
        categoriaPrincipal: sup.categoriaPrincipal,
        categoriaSlug: sup.categoriaSlug,
        marca: existing.marca || sup.marca,
        marcaSlug: existing.marcaSlug || sup.marcaSlug,
        // Preservación estricta de campos comerciales propios de QuecaShoes
        precioLista: existing.precioLista ?? null,
        precioTransferencia: existing.precioTransferencia ?? null,
        cuotas: existing.cuotas ?? INSTALLMENTS_COUNT,
        promoBadge: existing.promoBadge ?? null,
        destacadoManual: Boolean(existing.destacadoManual),
        publicado: Boolean(existing.publicado),
        priceHistory: Array.isArray(existing.priceHistory) ? existing.priceHistory : [],
        lastSupplierSyncAt: syncedAt,
      });
    } else {
      added += 1;
      const autoPricing = shouldAutoPriceNew
        ? computeRulePricingForProduct(sup, pricingRules)
        : null;
      if (autoPricing) {
        autoPricedCount += 1;
      }

      merged.push({
        ...sup,
        precioLista: autoPricing ? autoPricing.precioLista : null,
        precioTransferencia: autoPricing ? autoPricing.precioTransferencia : null,
        cuotas: autoPricing ? autoPricing.cuotas : INSTALLMENTS_COUNT,
        promoBadge: null,
        destacadoManual: false,
        publicado: Boolean(autoPricing && sup.enStockProveedor),
        compareAtPrice: null,
        colorway: '',
        sku: `QS-${id}`,
        descripcion:
          'Modelo sincronizado automáticamente desde el catálogo del proveedor. Stock real verificado en Argentina.',
        highlights: [
          'Stock real sincronizado con el proveedor',
          'Entrega en caja protectora con papel de seda',
          'Primer cambio de talle dentro de los 30 días',
        ],
        featured: false,
        isNew: true,
        priceHistory: autoPricing
          ? [
              {
                precioLista: autoPricing.precioLista,
                precioTransferencia: autoPricing.precioTransferencia,
                cuotas: autoPricing.cuotas,
                changedAt: syncedAt,
                source: 'auto-rule',
              },
            ]
          : [],
        lastSupplierSyncAt: syncedAt,
      });
    }
  }

  for (const existing of existingProducts) {
    const id = String(existing.id);
    if (seenSupplierIds.has(id)) continue;

    if (existing.enStockProveedor !== false) {
      markedOutOfStock += 1;
    }

    merged.push({
      ...existing,
      enStockProveedor: false,
      lastSupplierSyncAt: syncedAt,
    });
  }

  return {
    products: merged,
    stats: {
      totalSupplier: supplierProducts.length,
      added,
      updated,
      sizesUpdated,
      markedOutOfStock,
      autoPricedCount,
    },
  };
}

export function resolveTransferPrice(product) {
  if (product?.precioTransferencia != null && Number(product.precioTransferencia) > 0) {
    return Number(product.precioTransferencia);
  }
  return getTransferPrice(product?.precioLista ?? product?.price ?? 0);
}
