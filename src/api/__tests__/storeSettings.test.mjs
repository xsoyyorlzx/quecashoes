import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRulePricingForProduct,
  DEFAULT_STORE_SETTINGS,
} from '../storeSettingsService.js';
import { mergeSupplierCatalog, normalizeSupplierProduct } from '../supplierSync.js';

test('computeRulePricingForProduct assigns category prices (Ojotas, Niños, Deportivas, Resto) and transfer discount', () => {
  const rules = DEFAULT_STORE_SETTINGS.pricingRules;

  const ojotas = computeRulePricingForProduct({ categorias: ['Nike', 'Ojotas'] }, rules);
  assert.equal(ojotas.precioLista, 35000);
  assert.equal(ojotas.precioTransferencia, 26250);
  assert.equal(ojotas.cuotas, 3);

  const ninos = computeRulePricingForProduct({ categorias: ['Adidas', 'Niños'] }, rules);
  assert.equal(ninos.precioLista, 52000);
  assert.equal(ninos.precioTransferencia, 39000);

  const deportivas = computeRulePricingForProduct({ categorias: ['Deportivas'] }, rules);
  assert.equal(deportivas.precioLista, 85000);
  assert.equal(deportivas.precioTransferencia, 63750);

  const resto = computeRulePricingForProduct({ categorias: ['Urbanas', 'Vans'] }, rules);
  assert.equal(resto.precioLista, 78000);
  assert.equal(resto.precioTransferencia, 58500);
});

test('mergeSupplierCatalog auto-prices new products when autoApplyToNew is true without touching existing custom prices', () => {
  const existing = [
    {
      id: '725',
      nombre: 'Ojotas Nike',
      categorias: ['Nike', 'Ojotas'],
      talles: [38],
      stockPorTalle: { 38: 4 },
      fotos: ['https://fotos.jonxsneakers.com/p/725/1.webp'],
      enStockProveedor: true,
      precioLista: 49900,
      precioTransferencia: 39900,
      cuotas: 6,
      promoBadge: '3x2',
      destacadoManual: true,
      publicado: true,
      priceHistory: [],
    },
  ];

  const incoming = [
    normalizeSupplierProduct({
      c: ['Nike', 'Ojotas'],
      n: 'Ojotas Nike Swoosh White',
      s: { 38: 6, 40: 12 },
      t: [38, 40],
      fs: ['https://fotos.jonxsneakers.com/p/725/1.webp'],
    }),
    normalizeSupplierProduct({
      c: ['Deportivas', 'Nike'],
      n: 'Nike Pegasus 41',
      s: { 40: 4, 41: 5 },
      t: [40, 41],
      fs: ['https://fotos.jonxsneakers.com/p/999/1.webp'],
    }),
  ];

  const { products, stats } = mergeSupplierCatalog(
    existing,
    incoming,
    '2026-12-09T21:30:00.000Z',
    { pricingRules: DEFAULT_STORE_SETTINGS.pricingRules },
  );

  assert.equal(stats.added, 1);
  assert.equal(stats.updated, 1);
  assert.equal(stats.sizesUpdated, 1);
  assert.equal(stats.autoPricedCount, 1);

  // Existing product preserves admin prices untouched
  const p725 = products.find((p) => p.id === '725');
  assert.equal(p725.precioLista, 49900);
  assert.equal(p725.precioTransferencia, 39900);
  assert.equal(p725.promoBadge, '3x2');

  // Newly arrived Deportivas model received automatic rule pricing & published
  const p999 = products.find((p) => p.id === '999');
  assert.equal(p999.precioLista, 85000);
  assert.equal(p999.precioTransferencia, 63750);
  assert.equal(p999.cuotas, 3);
  assert.equal(p999.publicado, true);
});
