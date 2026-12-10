const ORDERS_STORAGE_KEY = 'quecashoes_orders_v1';
const COUPONS_STORAGE_KEY = 'quecashoes_coupons_v1';

export const ORDER_STATUSES = [
  'Nuevo',
  'Confirmado',
  'Enviado',
  'Entregado',
];

export const INITIAL_COUPONS = [
  {
    code: 'QUECA10',
    type: 'percent',
    value: 10,
    description: '10% OFF adicional',
    active: true,
  },
  {
    code: 'BIENVENIDA',
    type: 'percent',
    value: 5,
    description: '5% OFF primera compra',
    active: true,
  },
  {
    code: 'QUECA15000',
    type: 'fixed',
    value: 15000,
    description: '$ 15.000 OFF en tu compra',
    active: true,
  },
];

function readJson(key, fallback) {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage restrictions.
    }
  }
  return value;
}

/**
 * Estima envío gratis y tiempo de entrega según Código Postal argentino (4 dígitos o CPA).
 */
export function estimateShippingByPostalCode(rawPostalCode) {
  const clean = String(rawPostalCode || '').trim().toUpperCase();
  const digitsMatch = clean.match(/\d{4}/);
  if (!digitsMatch) {
    return {
      valid: false,
      error: 'Ingresá un código postal argentino válido (ej. 1414, 5000, 2000).',
    };
  }

  const cpNum = Number(digitsMatch[0]);

  if (cpNum >= 1000 && cpNum <= 1499) {
    return {
      valid: true,
      postalCode: digitsMatch[0],
      zone: 'CABA',
      freeShipping: true,
      carrier: 'Moto Express / Andreani',
      eta: '24 a 48 hs hábiles',
    };
  }

  if (cpNum >= 1500 && cpNum <= 1999) {
    return {
      valid: true,
      postalCode: digitsMatch[0],
      zone: 'GBA / Gran Buenos Aires',
      freeShipping: true,
      carrier: 'Andreani a domicilio',
      eta: '24 a 72 hs hábiles',
    };
  }

  if (
    (cpNum >= 2000 && cpNum <= 2999) ||
    (cpNum >= 5000 && cpNum <= 5999) ||
    (cpNum >= 6000 && cpNum <= 8399)
  ) {
    return {
      valid: true,
      postalCode: digitsMatch[0],
      zone: 'Interior (Zona Centro / Cuyo / Bs. As.)',
      freeShipping: true,
      carrier: 'Andreani / Correo Argentino',
      eta: '2 a 4 días hábiles',
    };
  }

  return {
    valid: true,
    postalCode: digitsMatch[0],
    zone: 'Interior del país',
    freeShipping: true,
    carrier: 'Correo Argentino / Andreani',
    eta: '3 a 6 días hábiles',
  };
}

export function calculateCouponDiscount(baseAmount, coupon) {
  if (!coupon || !coupon.active || baseAmount <= 0) return 0;
  if (coupon.type === 'percent') {
    return Math.round((baseAmount * Number(coupon.value || 0)) / 100);
  }
  if (coupon.type === 'fixed') {
    return Math.min(baseAmount, Math.round(Number(coupon.value || 0)));
  }
  return 0;
}

export const ordersService = {
  ORDERS_STORAGE_KEY,
  COUPONS_STORAGE_KEY,

  loadCoupons() {
    const stored = readJson(COUPONS_STORAGE_KEY, null);
    if (Array.isArray(stored) && stored.length > 0) return stored;
    return writeJson(COUPONS_STORAGE_KEY, INITIAL_COUPONS);
  },

  findCoupon(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return null;
    const coupons = this.loadCoupons();
    return coupons.find((c) => c.code.toUpperCase() === clean && c.active) || null;
  },

  addCoupon(couponInput) {
    const current = this.loadCoupons();
    const code = String(couponInput.code || '').trim().toUpperCase();
    if (!code) return current;
    const nextCoupon = {
      code,
      type: couponInput.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(1, Number(couponInput.value) || 10),
      description:
        String(couponInput.description || '').trim() ||
        (couponInput.type === 'fixed'
          ? `$ ${Number(couponInput.value || 0).toLocaleString('es-AR')} OFF`
          : `${Number(couponInput.value || 10)}% OFF adicional`),
      active: true,
    };
    const filtered = current.filter((c) => c.code.toUpperCase() !== code);
    return writeJson(COUPONS_STORAGE_KEY, [nextCoupon, ...filtered]);
  },

  deleteCoupon(code) {
    const current = this.loadCoupons();
    return writeJson(
      COUPONS_STORAGE_KEY,
      current.filter((c) => c.code !== code),
    );
  },

  loadOrders() {
    const stored = readJson(ORDERS_STORAGE_KEY, []);
    return Array.isArray(stored) ? stored : [];
  },

  createOrder(orderInput) {
    const current = this.loadOrders();
    const orderNumber = `QS-${Date.now().toString().slice(-6)}`;
    const newOrder = {
      id: orderNumber,
      createdAt: new Date().toISOString(),
      status: 'Nuevo',
      customer: {
        nombre: String(orderInput.customer?.nombre || '').trim(),
        whatsapp: String(orderInput.customer?.whatsapp || '').trim(),
        localidadCp: String(orderInput.customer?.localidadCp || '').trim(),
        direccion: String(orderInput.customer?.direccion || '').trim(),
      },
      paymentMethod: orderInput.paymentMethod || 'transfer',
      couponCode: orderInput.couponCode || null,
      postalCode: orderInput.postalCode || null,
      items: orderInput.items || [],
      subtotal: Number(orderInput.subtotal || 0),
      totalSavings: Number(orderInput.totalSavings || 0),
      finalTotal: Number(orderInput.finalTotal || 0),
      installmentAmount: Number(orderInput.installmentAmount || 0),
    };

    const next = [newOrder, ...current];
    writeJson(ORDERS_STORAGE_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('quecashoes-orders-updated'));
    }
    return newOrder;
  },

  updateOrderStatus(orderId, status) {
    const current = this.loadOrders();
    const next = current.map((order) =>
      order.id === orderId ? { ...order, status } : order,
    );
    writeJson(ORDERS_STORAGE_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('quecashoes-orders-updated'));
    }
    return next;
  },

  deleteOrder(orderId) {
    const current = this.loadOrders();
    const next = current.filter((order) => order.id !== orderId);
    writeJson(ORDERS_STORAGE_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('quecashoes-orders-updated'));
    }
    return next;
  },
};
