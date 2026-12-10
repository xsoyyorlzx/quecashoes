import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCouponDiscount,
  estimateShippingByPostalCode,
} from '../ordersService.js';

test('estimateShippingByPostalCode recognizes CABA, GBA, Interior, and rejects invalid input', () => {
  const caba = estimateShippingByPostalCode('1414');
  assert.equal(caba.valid, true);
  assert.equal(caba.zone, 'CABA');
  assert.equal(caba.freeShipping, true);

  const gba = estimateShippingByPostalCode('B1636');
  assert.equal(gba.valid, true);
  assert.equal(gba.postalCode, '1636');
  assert.equal(gba.zone, 'GBA / Gran Buenos Aires');

  const cordoba = estimateShippingByPostalCode('5000');
  assert.equal(cordoba.valid, true);
  assert.equal(cordoba.freeShipping, true);

  const invalid = estimateShippingByPostalCode('abc');
  assert.equal(invalid.valid, false);
});

test('calculateCouponDiscount handles percentage and fixed coupons accurately', () => {
  const pct = calculateCouponDiscount(150000, {
    code: 'QUECA10',
    type: 'percent',
    value: 10,
    active: true,
  });
  assert.equal(pct, 15000);

  const fixed = calculateCouponDiscount(150000, {
    code: 'QUECA15000',
    type: 'fixed',
    value: 15000,
    active: true,
  });
  assert.equal(fixed, 15000);

  const capped = calculateCouponDiscount(10000, {
    code: 'BIG',
    type: 'fixed',
    value: 25000,
    active: true,
  });
  assert.equal(capped, 10000);
});
