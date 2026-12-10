import { slugifyText } from './supplierSync.js';

const SETTINGS_STORAGE_KEY = 'quecashoes_store_settings_v1';
const DEFAULT_WHATSAPP_NUMBER = '5492281352836';
const LEGACY_PLACEHOLDER_WA = '5491100000000';
const runtimeEnv = import.meta.env || {};
const ENV_BRAND_NAME = String(runtimeEnv.VITE_BRAND_NAME || 'QuecaShoes').trim();
const ENV_WHATSAPP_NUMBER = String(
  runtimeEnv.VITE_WHATSAPP_NUMBER || DEFAULT_WHATSAPP_NUMBER,
).trim();

export const DEFAULT_STORE_SETTINGS = {
  pricingRules: {
    transferDiscountPercent: 25,
    installmentsCount: 3,
    autoApplyToNew: true,
    defaultPrice: 78000,
    categoryRules: [
      { id: 'rule-ojotas', match: 'Ojotas', price: 35000 },
      { id: 'rule-ninos', match: 'Niños', price: 52000 },
      { id: 'rule-deportivas', match: 'Deportivas', price: 85000 },
    ],
  },
  store: {
    brandName: ENV_BRAND_NAME,
    whatsappNumber: ENV_WHATSAPP_NUMBER,
    freeShippingMinAmount: 0,
    announcements: [
      'Envíos gratis a todo el país · 3 cuotas sin interés · 25% OFF abonando con transferencia',
      'Despachos en 24 hs hábiles a CABA, GBA e Interior · Seguimiento online incluido',
      '25% OFF pagando por transferencia bancaria · Cambios gratis dentro de los 30 días',
    ],
    bank: {
      bankName: 'Mercado Pago / Banco Galicia',
      holder: `${ENV_BRAND_NAME} Argentina`,
      alias: 'QUECASHOES.OK',
      cbu: '0000003100099988877766',
    },
  },
};

function mergeDefaults(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return structuredClone(DEFAULT_STORE_SETTINGS);
  }
  const rawSavedWa = String(parsed.store?.whatsappNumber || '').trim();
  const savedWaDigits = rawSavedWa.replace(/[^\d]/g, '');
  const resolvedWhatsapp =
    !savedWaDigits || savedWaDigits === LEGACY_PLACEHOLDER_WA
      ? DEFAULT_STORE_SETTINGS.store.whatsappNumber
      : rawSavedWa;

  return {
    pricingRules: {
      ...DEFAULT_STORE_SETTINGS.pricingRules,
      ...(parsed.pricingRules || {}),
      categoryRules: Array.isArray(parsed.pricingRules?.categoryRules)
        ? parsed.pricingRules.categoryRules
        : structuredClone(DEFAULT_STORE_SETTINGS.pricingRules.categoryRules),
    },
    store: {
      ...DEFAULT_STORE_SETTINGS.store,
      ...(parsed.store || {}),
      whatsappNumber: resolvedWhatsapp,
      announcements:
        Array.isArray(parsed.store?.announcements) && parsed.store.announcements.length > 0
          ? parsed.store.announcements
          : [...DEFAULT_STORE_SETTINGS.store.announcements],
      bank: {
        ...DEFAULT_STORE_SETTINGS.store.bank,
        ...(parsed.store?.bank || {}),
      },
    },
  };
}

/**
 * Resuelve el precio de lista, precio transferencia y cuotas de un producto
 * según las reglas masivas de precios por categoría/marca configuradas en /admin.
 */
export function computeRulePricingForProduct(product, pricingRules = DEFAULT_STORE_SETTINGS.pricingRules) {
  const tokens = [
    ...(product?.categorias || []),
    product?.marca,
    product?.categoriaPrincipal,
    product?.nombre,
  ]
    .filter(Boolean)
    .map((val) => slugifyText(val));

  let matchedPrice = Number(pricingRules?.defaultPrice || 78000);

  for (const rule of pricingRules?.categoryRules || []) {
    const ruleSlug = slugifyText(rule.match);
    if (!ruleSlug) continue;
    const isMatch = tokens.some(
      (token) => token === ruleSlug || token.includes(ruleSlug),
    );
    if (isMatch && Number(rule.price) > 0) {
      matchedPrice = Number(rule.price);
      break;
    }
  }

  const discountPct = Math.min(
    90,
    Math.max(0, Number(pricingRules?.transferDiscountPercent ?? 25)),
  );
  const cuotas = Math.min(12, Math.max(1, Number(pricingRules?.installmentsCount ?? 3)));
  const precioTransferencia = Math.round(matchedPrice * (1 - discountPct / 100));

  return {
    precioLista: matchedPrice,
    precioTransferencia,
    cuotas,
    descuentoTransferencia: discountPct,
  };
}

export const storeSettingsService = {
  STORAGE_KEY: SETTINGS_STORAGE_KEY,

  loadSettings() {
    if (typeof window === 'undefined' || !window.localStorage) {
      return structuredClone(DEFAULT_STORE_SETTINGS);
    }
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        const initial = structuredClone(DEFAULT_STORE_SETTINGS);
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      return mergeDefaults(JSON.parse(raw));
    } catch {
      return structuredClone(DEFAULT_STORE_SETTINGS);
    }
  },

  saveSettings(nextSettings) {
    const merged = mergeDefaults(nextSettings);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
        window.dispatchEvent(new Event('quecashoes-settings-updated'));
      } catch {
        // Ignore storage restrictions.
      }
    }
    return merged;
  },

  formatWhatsAppDisplay(customNumber) {
    const settings = this.loadSettings();
    const rawNumber = String(
      customNumber || settings.store.whatsappNumber || DEFAULT_WHATSAPP_NUMBER,
    ).trim();
    const digits = rawNumber.replace(/[^\d]/g, '') || DEFAULT_WHATSAPP_NUMBER;
    if (digits === '5492281352836') {
      return '+54 9 2281 35-2836';
    }
    if (digits.startsWith('549') && digits.length === 13) {
      return `+54 9 ${digits.slice(3, 7)} ${digits.slice(7, 9)}-${digits.slice(9)}`;
    }
    return rawNumber.startsWith('+') ? rawNumber : `+${digits}`;
  },

  formatWhatsAppUrl(message, customNumber) {
    const settings = this.loadSettings();
    const rawNumber = String(
      customNumber || settings.store.whatsappNumber || DEFAULT_WHATSAPP_NUMBER,
    );
    const digits = rawNumber.replace(/[^\d]/g, '') || DEFAULT_WHATSAPP_NUMBER;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  },
};
