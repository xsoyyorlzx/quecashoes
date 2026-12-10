import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATALOG_FACETS,
  CATALOG_SIZES,
  computeFacetCounts,
  computeSizeAvailability,
  filterAndSortCatalog,
} from '../catalogFilter.js';

const SAMPLE_CATALOG = [
  {
    id: '1',
    nombre: 'Nike Dunk Low Panda',
    marca: 'Nike',
    marcaSlug: 'nike',
    categorias: ['Nike', 'Destacados', 'Urbanas'],
    talles: [38, 40, 42],
    stockPorTalle: { 38: 0, 40: 5, 42: 2 },
    precioLista: 190000,
    destacadoManual: true,
    isNew: false,
  },
  {
    id: '2',
    nombre: 'Adidas Samba Kids',
    marca: 'Adidas',
    marcaSlug: 'adidas',
    categorias: ['Adidas', 'Niños'],
    talles: [28, 30, 32],
    stockPorTalle: { 28: 4, 30: 1, 32: 3 },
    precioLista: 95000,
    destacadoManual: false,
    isNew: true,
  },
  {
    id: '3',
    nombre: 'All Star Converse Outlet',
    marca: 'All Star Converse',
    marcaSlug: 'all-star-converse',
    categorias: ['Converse', 'Outlet'],
    talles: [36, 37, 38],
    stockPorTalle: { 36: 1, 37: 2, 38: 1 },
    precioLista: 120000,
    destacadoManual: false,
    isNew: false,
  },
  {
    id: '4',
    nombre: 'Ojotas Nike Swoosh',
    marca: 'Nike',
    marcaSlug: 'nike',
    categorias: ['Nike', 'Ojotas'],
    talles: [40, 42, 44],
    stockPorTalle: { 40: 12, 42: 11, 44: 6 },
    precioLista: 65000,
    destacadoManual: false,
    isNew: true,
  },
];

test('CATALOG_SIZES spans 25 to 45 AR inclusive and CATALOG_FACETS includes all 10 required facets', () => {
  assert.equal(CATALOG_SIZES[0], 25);
  assert.equal(CATALOG_SIZES[CATALOG_SIZES.length - 1], 45);
  assert.equal(CATALOG_SIZES.length, 21);

  assert.deepEqual(
    CATALOG_FACETS.map((f) => f.label),
    [
      'Nike',
      'Adidas',
      'Vans',
      'New Balance',
      'Puma',
      'Converse',
      'Deportivas',
      'Ojotas',
      'Niños',
      'Outlet',
    ],
  );
});

test('filterAndSortCatalog filters strictly by stock > 0 in exact size', () => {
  // Size 38 has stock 0 on item #1 and stock 1 on item #3 -> only #3 should match
  const size38 = filterAndSortCatalog(SAMPLE_CATALOG, { selectedSize: 38 });
  assert.deepEqual(
    size38.map((p) => p.id),
    ['3'],
  );

  // Size 30 matches only kids item #2
  const size30 = filterAndSortCatalog(SAMPLE_CATALOG, { selectedSize: 30 });
  assert.deepEqual(
    size30.map((p) => p.id),
    ['2'],
  );
});

test('filterAndSortCatalog combines facet, price range, low-stock switch, and sorting', () => {
  // Nike + maxPrice 150000 -> only Ojotas Nike (#4, 65k)
  const nikeCheap = filterAndSortCatalog(SAMPLE_CATALOG, {
    selectedFacets: ['nike'],
    maxPrice: 150000,
  });
  assert.deepEqual(
    nikeCheap.map((p) => p.id),
    ['4'],
  );

  // Switch "Solo últimos pares en stock" + size 42 -> item #1 (stock 2) matches, item #4 (stock 11) excluded
  const lastPairs42 = filterAndSortCatalog(SAMPLE_CATALOG, {
    selectedSize: 42,
    onlyLastPairs: true,
  });
  assert.deepEqual(
    lastPairs42.map((p) => p.id),
    ['1'],
  );

  // Price ascending sort
  const byPriceAsc = filterAndSortCatalog(SAMPLE_CATALOG, { sortBy: 'price-asc' });
  assert.deepEqual(
    byPriceAsc.map((p) => p.id),
    ['4', '2', '3', '1'],
  );
});

test('computeFacetCounts and computeSizeAvailability handle 150+ products quickly and accurately', () => {
  const bigCatalog = Array.from({ length: 150 }, (_, i) => ({
    id: String(1000 + i),
    nombre: `Sneaker Modelo ${i}`,
    marca: i % 2 === 0 ? 'Nike' : 'Adidas',
    marcaSlug: i % 2 === 0 ? 'nike' : 'adidas',
    categorias: i % 3 === 0 ? ['Outlet'] : ['Deportivas'],
    talles: [40, 41],
    stockPorTalle: { 40: i % 5 === 0 ? 1 : 6, 41: 4 },
    precioLista: 80000 + i * 1000,
    isNew: i % 4 === 0,
  }));

  const counts = computeFacetCounts(bigCatalog);
  assert.equal(counts.nike, 75);
  assert.equal(counts.adidas, 75);
  assert.equal(counts.outlet, 50);

  const sizes = computeSizeAvailability(bigCatalog);
  assert.equal(sizes[40], 150);
  assert.equal(sizes[26], 0);
});
