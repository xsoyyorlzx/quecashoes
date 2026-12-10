import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { calculateCouponDiscount, ordersService } from '../api/ordersService';
import { formatARS } from '../api/pricing';
import { storeSettingsService } from '../api/storeSettingsService';
import { useCatalog } from './CatalogContext';
import { useToast } from './ToastContext';

const CART_STORAGE_KEY = 'quecashoes_cart_v3';

const CartContext = createContext(null);

function loadInitialCartState() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { items: [], couponCode: null };
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { items: [], couponCode: null };
    const parsed = JSON.parse(raw);
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : null,
    };
  } catch {
    return { items: [], couponCode: null };
  }
}

export function CartProvider({ children }) {
  const { getProductById } = useCatalog();
  const { showToast } = useToast();

  const initial = useMemo(() => loadInitialCartState(), []);
  const [items, setItems] = useState(initial.items);
  const [appliedCoupon, setAppliedCoupon] = useState(() =>
    initial.couponCode ? ordersService.findCoupon(initial.couponCode) : null,
  );
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({
          items,
          couponCode: appliedCoupon?.code || null,
        }),
      );
    } catch {
      // Ignore storage write issues.
    }
  }, [items, appliedCoupon]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen((prev) => !prev), []);

  const resolveAvailableStock = useCallback(
    (productId, sizeAr, fallbackStock = 99) => {
      const liveProduct = getProductById(productId);
      const liveStock = liveProduct?.stockPorTalle?.[String(sizeAr)];
      if (liveStock !== undefined && Number.isFinite(Number(liveStock))) {
        return Math.max(0, Number(liveStock));
      }
      return Math.max(1, Number(fallbackStock) || 99);
    },
    [getProductById],
  );

  const addItem = useCallback(
    (product, sizeAr, quantity = 1, options = {}) => {
      const { openDrawer = true } = options;
      const sizeKey = String(sizeAr);
      const itemKey = `${product.id}__${sizeKey}`;
      const listPrice = Number(product.precioLista ?? product.price ?? 0);
      const name = product.nombre ?? product.name;
      const brand = product.marca ?? product.brand ?? 'QuecaShoes';
      const image = product.fotos?.[0] ?? product.image ?? '';
      const sizeLabel =
        product.guiaTallesLabel && typeof product.guiaTallesLabel === 'object'
          ? product.guiaTallesLabel[sizeKey] || sizeKey
          : sizeKey;

      const rawStock = product.stockPorTalle?.[sizeKey];
      const maxStock =
        rawStock !== undefined && Number.isFinite(Number(rawStock))
          ? Math.max(1, Number(rawStock))
          : 99;

      setItems((prev) => {
        const existing = prev.find((entry) => entry.key === itemKey);
        if (existing) {
          const cappedQty = Math.min(maxStock, existing.quantity + quantity);
          return prev.map((entry) =>
            entry.key === itemKey ? { ...entry, quantity: cappedQty, maxStock } : entry,
          );
        }
        return [
          ...prev,
          {
            key: itemKey,
            id: product.id,
            name,
            brand,
            price: listPrice,
            image,
            colorway: product.colorway || '',
            sizeAr: sizeKey,
            sizeLabel,
            maxStock,
            quantity: Math.min(maxStock, Math.max(1, quantity)),
          },
        ];
      });

      if (openDrawer) {
        setIsOpen(true);
      }
      showToast({
        title: '¡Agregado al carrito!',
        message: `${name} · Talle AR ${sizeLabel}`,
        type: 'success',
      });
    },
    [showToast],
  );

  const updateQuantity = useCallback(
    (itemKey, nextQty) => {
      if (nextQty <= 0) {
        setItems((prev) => prev.filter((entry) => entry.key !== itemKey));
        return;
      }
      setItems((prev) =>
        prev.map((entry) => {
          if (entry.key !== itemKey) return entry;
          const cap = resolveAvailableStock(entry.id, entry.sizeAr, entry.maxStock);
          const safeCap = Math.max(1, cap);
          return {
            ...entry,
            maxStock: safeCap,
            quantity: Math.min(safeCap, nextQty),
          };
        }),
      );
    },
    [resolveAvailableStock],
  );

  const removeItem = useCallback((itemKey) => {
    setItems((prev) => prev.filter((entry) => entry.key !== itemKey));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  const applyCoupon = useCallback((rawCode) => {
    const clean = String(rawCode || '').trim().toUpperCase();
    if (!clean) {
      return { ok: false, error: 'Ingresá un código de cupón.' };
    }
    const found = ordersService.findCoupon(clean);
    if (!found) {
      return { ok: false, error: `El cupón "${clean}" no es válido o venció.` };
    }
    setAppliedCoupon(found);
    return { ok: true, coupon: found };
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const enrichedItems = useMemo(
    () =>
      items.map((item) => {
        const liveCap = resolveAvailableStock(item.id, item.sizeAr, item.maxStock);
        return {
          ...item,
          maxStock: Math.max(1, liveCap),
        };
      }),
    [items, resolveAvailableStock],
  );

  const totals = useMemo(() => {
    const itemCount = enrichedItems.reduce((acc, item) => acc + item.quantity, 0);
    const subtotal = enrichedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const couponDiscount = calculateCouponDiscount(subtotal, appliedCoupon);
    const finalTotal = Math.max(0, subtotal - couponDiscount);

    return {
      itemCount,
      subtotal,
      couponDiscount,
      totalSavings: couponDiscount,
      finalTotal,
    };
  }, [enrichedItems, appliedCoupon]);

  const buildWhatsAppOrderUrl = useCallback(
    (orderOverride = null) => {
      const orderItems = orderOverride?.items || enrichedItems;
      const finalAmount = orderOverride?.finalTotal ?? totals.finalTotal;
      const coupon = orderOverride?.couponCode ?? appliedCoupon?.code ?? null;

      const lines = [
        '👟 *Nuevo Pedido — QuecaShoes*',
        ...(orderOverride?.id ? [`📋 Pedido Web: *#${orderOverride.id}*`] : []),
        '',
        '*Detalle de pares:*',
        ...orderItems.map(
          (item) =>
            `• ${item.name} — Talle AR ${item.sizeLabel || item.sizeAr} × ${item.quantity} (${formatARS(
              item.price * item.quantity,
            )})`,
        ),
        '',
        ...(coupon ? [`🏷️ *Cupón aplicado:* ${coupon}`] : []),
        `✅ *Total:* *${formatARS(finalAmount)}*`,
      ];

      if (orderOverride?.customer) {
        lines.push(
          '',
          '*Datos de contacto:*',
          `Nombre: ${orderOverride.customer.nombre}`,
          `Localidad/CP: ${orderOverride.customer.localidadCp}`,
          `Dirección: ${orderOverride.customer.direccion}`,
        );
      }

      return storeSettingsService.formatWhatsAppUrl(lines.join('\n'));
    },
    [enrichedItems, totals, appliedCoupon],
  );

  const submitWebOrder = useCallback(
    (customer) => {
      const created = ordersService.createOrder({
        customer,
        couponCode: appliedCoupon?.code || null,
        items: enrichedItems,
        subtotal: totals.subtotal,
        totalSavings: totals.totalSavings,
        finalTotal: totals.finalTotal,
      });
      clearCart();
      return created;
    },
    [appliedCoupon, enrichedItems, totals, clearCart],
  );

  const value = useMemo(
    () => ({
      items: enrichedItems,
      isOpen,
      appliedCoupon,
      applyCoupon,
      removeCoupon,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      buildWhatsAppOrderUrl,
      submitWebOrder,
      ...totals,
    }),
    [
      enrichedItems,
      isOpen,
      appliedCoupon,
      applyCoupon,
      removeCoupon,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      buildWhatsAppOrderUrl,
      submitWebOrder,
      totals,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe utilizarse dentro de CartProvider');
  }
  return ctx;
}
