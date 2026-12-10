import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUPPLIER_SUPABASE_URL,
  extractProductIdFromFotos,
  fetchSupplierCatalog,
  getSupplierConfig,
  mergeSupplierCatalog,
  normalizeSupplierProduct,
  SUPPLIER_SYNC_INTERVAL_MS,
} from '../supplierSync.js';
import { createCatalogService } from '../catalogService.js';
import { buildMegaMenuGroups, buildVisualCategories } from '../navigation.js';

test('getSupplierConfig uses default Supabase base URL fallback and detects placeholder key', () => {
  const withDefault = getSupplierConfig({
    VITE_SUPPLIER_SUPABASE_KEY: 'real_anon_key_123',
  });
  assert.equal(withDefault.baseUrl, DEFAULT_SUPPLIER_SUPABASE_URL);
  assert.equal(withDefault.isConfigured, true);

  const withPlaceholder = getSupplierConfig({
    VITE_SUPPLIER_SUPABASE_URL: 'https://qvtgjgbvyxmmlczhejxn.supabase.co',
    VITE_SUPPLIER_SUPABASE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...TU_KEY_COMPLETA',
  });
  assert.equal(withPlaceholder.hasPlaceholderKey, true);
  assert.equal(withPlaceholder.isConfigured, false);
});

test('extractProductIdFromFotos extracts immutable ID from jonxsneakers .webp URL using /\\/p\\/(\\d+)\\//', () => {
  const id = extractProductIdFromFotos([
    'https://fotos.jonxsneakers.com/p/725/eb82186e5c55-400.webp',
    'https://fotos.jonxsneakers.com/p/725/5de8ee746ccc-400.webp',
  ]);
  assert.equal(id, '725');
});

test('normalizeSupplierProduct maps exact real RPC item shape, converts BR sizes to AR (-1), and handles slug fallback', () => {
  const realItem = {
    c: ['Nike', 'Ojotas'],
    n: 'Ojotas Nike Swoosh White',
    s: { 38: 6, 40: 12, 42: 11, 44: 6 },
    t: [38, 40, 42, 44],
    fs: [
      'https://fotos.jonxsneakers.com/p/725/eb82186e5c55-400.webp',
      'https://fotos.jonxsneakers.com/p/725/5de8ee746ccc-400.webp',
    ],
    tc: { 38: 26.0, 40: 27.0 },
    tl: { 38: '38/39', 40: '40/41' },
  };

  const normalized = normalizeSupplierProduct(realItem);
  assert.equal(normalized.id, '725');
  assert.equal(normalized.nombre, 'Ojotas Nike Swoosh White');
  assert.deepEqual(normalized.categorias, ['Nike', 'Ojotas']);
  // Conversión Brasil -> Argentina (-1)
  assert.deepEqual(normalized.talles, [37, 39, 41, 43]);
  assert.deepEqual(normalized.stockPorTalle, { 37: 6, 39: 12, 41: 11, 43: 6 });
  assert.deepEqual(normalized.fotos, realItem.fs);
  assert.deepEqual(normalized.guiaTallesCm, { 37: 26.0, 39: 27.0 });
  assert.deepEqual(normalized.guiaTallesLabel, { 37: '37/38', 39: '39/40' });
  assert.equal(normalized.enStockProveedor, true);

  // Fallback to slug of `n` only when `fs` is empty
  const noPhotos = normalizeSupplierProduct({
    c: ['Nike'],
    n: 'Nike Air Max Plus',
    s: {},
    t: [],
    fs: [],
  });
  assert.equal(noPhotos.id, 'nike-air-max-plus');
  assert.deepEqual(noPhotos.guiaTallesCm, {});
  assert.deepEqual(noPhotos.guiaTallesLabel, {});
  assert.equal(noPhotos.enStockProveedor, false);
});

test('fetchSupplierCatalog calls both Supabase REST endpoints and extracts generado + categorias', async () => {
  const calls = [];
  const mockFetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('/rest/v1/rpc/catalogo_sin_precios')) {
      return {
        ok: true,
        json: async () => ({
          generado: '09/12 19:55',
          categorias: ['Nike', 'Ojotas'],
          productos: [
            {
              c: ['Nike', 'Ojotas'],
              n: 'Ojotas Nike Swoosh White',
              s: { 38: 6, 40: 12 },
              t: [38, 40],
              fs: ['https://fotos.jonxsneakers.com/p/725/eb82186e5c55-400.webp'],
              tc: { 38: 26.0, 40: 27.0 },
              tl: { 38: '38/39', 40: '40/41' },
            },
          ],
        }),
      };
    }
    if (url.endsWith('/rest/v1/mayorista_portadas?select=categoria,foto_url')) {
      return {
        ok: true,
        json: async () => [
          { categoria: 'Ojotas', foto_url: 'https://fotos.jonxsneakers.com/covers/ojotas.webp' },
        ],
      };
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const result = await fetchSupplierCatalog({
    fetchImpl: mockFetch,
    env: {
      VITE_SUPPLIER_SUPABASE_KEY: 'eyJhbGciOiJIUzI1NiJ9.mock-jwt-key',
    },
  });

  assert.equal(calls.length, 2);

  const rpcCall = calls.find((c) => c.url.includes('/rest/v1/rpc/catalogo_sin_precios'));
  assert.equal(
    rpcCall.url,
    'https://qvtgjgbvyxmmlczhejxn.supabase.co/rest/v1/rpc/catalogo_sin_precios',
  );
  assert.equal(rpcCall.options.method, 'POST');
  assert.equal(rpcCall.options.body, '{}');
  assert.equal(rpcCall.options.headers['Content-Type'], 'application/json');
  assert.equal(rpcCall.options.headers.apikey, 'eyJhbGciOiJIUzI1NiJ9.mock-jwt-key');
  assert.equal(
    rpcCall.options.headers.Authorization,
    'Bearer eyJhbGciOiJIUzI1NiJ9.mock-jwt-key',
  );

  const coversCall = calls.find((c) =>
    c.url.includes('/rest/v1/mayorista_portadas?select=categoria,foto_url'),
  );
  assert.equal(
    coversCall.url,
    'https://qvtgjgbvyxmmlczhejxn.supabase.co/rest/v1/mayorista_portadas?select=categoria,foto_url',
  );
  assert.equal(coversCall.options.method, 'GET');
  assert.equal(coversCall.options.headers.apikey, 'eyJhbGciOiJIUzI1NiJ9.mock-jwt-key');
  assert.equal(
    coversCall.options.headers.Authorization,
    'Bearer eyJhbGciOiJIUzI1NiJ9.mock-jwt-key',
  );

  // Also verify sb_publishable_ keys send apikey without non-JWT Authorization header
  calls.length = 0;
  await fetchSupplierCatalog({
    fetchImpl: mockFetch,
    env: {
      VITE_SUPPLIER_SUPABASE_KEY: 'sb_publishable_test_key',
    },
  });
  assert.equal(calls[0].options.headers.apikey, 'sb_publishable_test_key');
  assert.equal(calls[0].options.headers.Authorization, undefined);

  assert.equal(result.generadoProveedor, '09/12 19:55');
  assert.deepEqual(result.categoriasProveedor, ['Nike', 'Ojotas']);
  assert.equal(result.productos.length, 1);
  assert.equal(result.productos[0].id, '725');
  assert.equal(
    result.portadas.ojotas.fotoUrl,
    'https://fotos.jonxsneakers.com/covers/ojotas.webp',
  );
  assert.ok(result.ultimaSincronizacion);
});

test('mergeSupplierCatalog updates supplier fields while preserving all 6 admin fields and marking disappeared IDs false', () => {
  const existing = [
    {
      id: '725',
      nombre: 'Old Name',
      categorias: ['OldCat'],
      talles: [38],
      stockPorTalle: { 38: 1 },
      fotos: ['https://old.test/p/725/old.webp'],
      guiaTallesCm: {},
      guiaTallesLabel: {},
      enStockProveedor: true,
      precioLista: 90000,
      precioTransferencia: 67500,
      cuotas: 6,
      promoBadge: '3x2',
      destacadoManual: true,
      publicado: true,
      priceHistory: [{ precioLista: 90000, changedAt: '2026-12-01T00:00:00.000Z' }],
    },
    {
      id: '900',
      nombre: 'Disappeared Model',
      categorias: ['Urbanas'],
      talles: [40],
      stockPorTalle: { 40: 2 },
      fotos: ['https://old.test/p/900/1.webp'],
      guiaTallesCm: { 40: 26.0 },
      guiaTallesLabel: {},
      enStockProveedor: true,
      precioLista: 175000,
      precioTransferencia: 131250,
      cuotas: 3,
      promoBadge: 'Más Vendido',
      destacadoManual: true,
      publicado: true,
      priceHistory: [{ precioLista: 175000, changedAt: '2026-11-20T00:00:00.000Z' }],
    },
  ];

  const incoming = [
    normalizeSupplierProduct({
      c: ['Nike', 'Ojotas'],
      n: 'Ojotas Nike Swoosh White',
      s: { 38: 6, 40: 12 },
      t: [38, 40],
      fs: ['https://fotos.jonxsneakers.com/p/725/eb82186e5c55-400.webp'],
      tc: { 38: 26.0, 40: 27.0 },
      tl: { 38: '38/39', 40: '40/41' },
    }),
  ];

  const { products, stats } = mergeSupplierCatalog(existing, incoming, '2026-12-09T20:00:00.000Z');
  assert.equal(stats.updated, 1);
  assert.equal(stats.markedOutOfStock, 1);

  const updated725 = products.find((p) => p.id === '725');
  assert.equal(updated725.nombre, 'Ojotas Nike Swoosh White');
  assert.deepEqual(updated725.categorias, ['Nike', 'Ojotas']);
  assert.deepEqual(updated725.talles, [37, 39]);
  assert.deepEqual(updated725.stockPorTalle, { 37: 6, 39: 12 });
  assert.deepEqual(updated725.guiaTallesCm, { 37: 26.0, 39: 27.0 });
  assert.deepEqual(updated725.guiaTallesLabel, { 37: '37/38', 39: '39/40' });
  assert.equal(updated725.enStockProveedor, true);

  // Admin fields untouched
  assert.equal(updated725.precioLista, 90000);
  assert.equal(updated725.precioTransferencia, 67500);
  assert.equal(updated725.cuotas, 6);
  assert.equal(updated725.promoBadge, '3x2');
  assert.equal(updated725.destacadoManual, true);
  assert.equal(updated725.publicado, true);

  const disappeared900 = products.find((p) => p.id === '900');
  assert.equal(disappeared900.enStockProveedor, false);
  assert.equal(disappeared900.precioLista, 175000);
  assert.equal(disappeared900.destacadoManual, true);
  assert.equal(disappeared900.priceHistory.length, 1);
});

test('catalogService starts completely empty (no mock products) and syncs real supplier payloads via decoupled repository', async () => {
  assert.equal(SUPPLIER_SYNC_INTERVAL_MS, 60 * 60 * 1000);

  let memoryState = null;
  const memoryRepo = {
    async load() {
      return memoryState;
    },
    async save(state) {
      memoryState = structuredClone(state);
      return memoryState;
    },
    async clear() {
      memoryState = null;
    },
    subscribe() {
      return () => {};
    },
  };

  const service = createCatalogService(memoryRepo);
  const initial = await service.loadCatalogState();
  assert.deepEqual(initial.products, []);

  const mockFetch = async (url) => {
    if (url.includes('/rpc/catalogo_sin_precios')) {
      return {
        ok: true,
        json: async () => ({
          generado: '09/12 19:55',
          categorias: ['Nike', 'Ojotas'],
          productos: [
            {
              c: ['Nike', 'Ojotas'],
              n: 'Ojotas Nike Swoosh White',
              s: { 38: 6, 40: 12, 42: 11, 44: 6 },
              t: [38, 40, 42, 44],
              fs: ['https://fotos.jonxsneakers.com/p/725/eb82186e5c55-400.webp'],
              tc: { 38: 26.0, 40: 27.0 },
              tl: { 38: '38/39', 40: '40/41' },
            },
          ],
        }),
      };
    }
    return {
      ok: true,
      json: async () => [
        { categoria: 'Ojotas', foto_url: 'https://fotos.jonxsneakers.com/covers/ojotas.webp' },
      ],
    };
  };

  const env = { VITE_SUPPLIER_SUPABASE_KEY: 'live-key-123' };

  // Primera sincronización trae el producto #725 real
  const firstSync = await service.syncWithSupplier({ env, fetchImpl: mockFetch });
  assert.equal(firstSync.generadoProveedor, '09/12 19:55');
  assert.ok(firstSync.ultimaSincronizacion);
  assert.equal(firstSync.products.length, 1);

  // Admin configura precios propios y publica #725
  await service.updateProduct('725', {
    precioLista: 95000,
    precioTransferencia: 71250,
    cuotas: 3,
    promoBadge: 'Destacado',
    destacadoManual: true,
    publicado: true,
  });

  // Segunda sincronización preserva precios y campos propios y mantiene talles AR (-1)
  const secondSync = await service.syncWithSupplier({ env, fetchImpl: mockFetch });
  const item725 = secondSync.products.find((p) => p.id === '725');
  assert.equal(item725.nombre, 'Ojotas Nike Swoosh White');
  assert.deepEqual(item725.talles, [37, 39, 41, 43]);
  assert.deepEqual(item725.guiaTallesLabel, { 37: '37/38', 39: '39/40' });
  assert.equal(item725.precioLista, 95000);
  assert.equal(item725.precioTransferencia, 71250);
  assert.equal(item725.destacadoManual, true);
  assert.equal(item725.publicado, true);
});

test('buildMegaMenuGroups groups supplier categories into the 5 required sections', () => {
  const sampleProducts = [
    {
      id: '1',
      marca: 'Nike',
      marcaSlug: 'nike',
      categorias: ['Destacados', 'Deportivas', 'Running'],
      fotos: ['https://example.com/p/1/a.webp'],
    },
    {
      id: '2',
      marca: 'Straye',
      marcaSlug: 'straye',
      categorias: ['Outlet', 'Skate'],
      fotos: ['https://example.com/p/2/a.webp'],
    },
    {
      id: '3',
      marca: 'Adidas',
      marcaSlug: 'adidas',
      categorias: ['Ojotas', 'Niños'],
      fotos: ['https://example.com/p/3/a.webp'],
    },
  ];

  const portadas = {
    ojotas: { categoria: 'Ojotas', slug: 'ojotas', fotoUrl: 'https://example.com/ojotas.webp' },
  };

  const groups = buildMegaMenuGroups(sampleProducts, portadas);
  assert.deepEqual(
    groups.map((g) => g.title),
    ['Zapatillas', 'Deportivas', 'Niños', 'Ojotas', 'Outlet / Destacados'],
  );

  const visual = buildVisualCategories(portadas, sampleProducts);
  assert.equal(visual.find((c) => c.slug === 'ojotas').fotoUrl, 'https://example.com/ojotas.webp');
});
