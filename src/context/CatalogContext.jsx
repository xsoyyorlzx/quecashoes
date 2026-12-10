import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { catalogService } from '../api/catalogService';
import { getSupplierConfig, SUPPLIER_SYNC_INTERVAL_MS } from '../api/supplierSync';
import { useToast } from './ToastContext';

const CatalogContext = createContext(null);

export function CatalogProvider({ children }) {
  const { showToast } = useToast();
  const [allProducts, setAllProducts] = useState([]);
  const [portadas, setPortadas] = useState({});
  const [categoriasProveedor, setCategoriasProveedor] = useState([]);
  const [loading, setLoading] = useState(true);

  const [generadoProveedor, setGeneradoProveedor] = useState(null);
  const [ultimaSincronizacion, setUltimaSincronizacion] = useState(null);
  const [lastSyncSummary, setLastSyncSummary] = useState(null);
  const [syncLogs, setSyncLogs] = useState([]);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'success' | 'error'
  const [syncError, setSyncError] = useState(null);

  const isSyncingRef = useRef(false);

  const supplierConfig = useMemo(() => getSupplierConfig(), []);
  const categories = useMemo(() => {
    const base = catalogService.getCategories();
    return base.map((cat) => ({
      ...cat,
      fotoUrl: portadas[cat.slug]?.fotoUrl || null,
    }));
  }, [portadas]);
  const brands = useMemo(() => catalogService.getBrands(), []);

  const hydrateState = useCallback(async () => {
    setLoading(true);
    try {
      const state = await catalogService.loadCatalogState();
      setAllProducts(state.products);
      setPortadas(state.portadas || {});
      setCategoriasProveedor(state.categoriasProveedor || []);
      setGeneradoProveedor(state.generadoProveedor || null);
      setUltimaSincronizacion(state.ultimaSincronizacion || null);
      setLastSyncSummary(state.lastSyncSummary || null);
      setSyncLogs(state.syncLogs || []);
      return state;
    } finally {
      setLoading(false);
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (isSyncingRef.current) return null;
    isSyncingRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const nextState = await catalogService.syncWithSupplier();
      setAllProducts(nextState.products);
      setPortadas(nextState.portadas || {});
      setCategoriasProveedor(nextState.categoriasProveedor || []);
      setGeneradoProveedor(nextState.generadoProveedor || null);
      setUltimaSincronizacion(nextState.ultimaSincronizacion);
      setLastSyncSummary(nextState.lastSyncSummary);
      setSyncLogs(nextState.syncLogs || []);
      setSyncStatus('success');
      if (nextState.lastSyncSummary) {
        showToast({
          title: 'Catálogo sincronizado',
          message: `+${nextState.lastSyncSummary.added} nuevos · ${nextState.lastSyncSummary.updated} actualizados · ${nextState.lastSyncSummary.markedOutOfStock} pausados`,
          type: 'success',
        });
      }
      return nextState;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Error inesperado durante la sincronización.';
      setSyncError(message);
      setSyncStatus('error');
      showToast({
        title: 'Error de sincronización',
        message,
        type: 'error',
      });
      return null;
    } finally {
      isSyncingRef.current = false;
    }
  }, [showToast]);

  // Hidratación inicial + escucha multi-pestaña + sincronización automática cada 60 minutos
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const state = await hydrateState();
      if (!active) return;

      if (supplierConfig.isConfigured) {
        const lastMs = state?.ultimaSincronizacion ? Date.parse(state.ultimaSincronizacion) : 0;
        const needsInitialOrPeriodicSync =
          !state?.products?.length ||
          !lastMs ||
          Date.now() - lastMs >= SUPPLIER_SYNC_INTERVAL_MS;
        if (needsInitialOrPeriodicSync) {
          syncNow();
        }
      }
    }

    bootstrap();

    const unsubscribe = catalogService.subscribe(() => {
      hydrateState();
    });

    const intervalId = window.setInterval(() => {
      if (supplierConfig.isConfigured) {
        syncNow();
      }
    }, SUPPLIER_SYNC_INTERVAL_MS);

    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(intervalId);
    };
  }, [hydrateState, supplierConfig.isConfigured, syncNow]);

  // Catálogo público: únicamente modelos reales sincronizados, en stock del proveedor y publicados con precio
  const products = useMemo(
    () =>
      allProducts.filter(
        (item) =>
          item.enStockProveedor === true &&
          item.publicado === true &&
          Number(item.precioLista) > 0,
      ),
    [allProducts],
  );

  const addProduct = useCallback(async (productInput) => {
    const { state, product } = await catalogService.createProduct(productInput);
    setAllProducts(state.products);
    return product;
  }, []);

  const updateProduct = useCallback(async (productId, updates) => {
    const nextState = await catalogService.updateProduct(productId, updates);
    setAllProducts(nextState.products);
  }, []);

  const removeProduct = useCallback(async (productId) => {
    const nextState = await catalogService.deleteProduct(productId);
    setAllProducts(nextState.products);
  }, []);

  const applyBulkPricingRules = useCallback(async (options) => {
    const { state, affected } = await catalogService.applyBulkPricingRules(options);
    setAllProducts(state.products);
    return affected;
  }, []);

  const clearCatalog = useCallback(async () => {
    const empty = await catalogService.clearCatalog();
    setAllProducts(empty.products);
    setPortadas(empty.portadas);
    setCategoriasProveedor(empty.categoriasProveedor);
    setGeneradoProveedor(null);
    setUltimaSincronizacion(null);
    setLastSyncSummary(null);
    setSyncLogs([]);
    setSyncStatus('idle');
    setSyncError(null);
  }, []);

  const getProductById = useCallback(
    (id) => allProducts.find((product) => String(product.id) === String(id)) || null,
    [allProducts],
  );

  const searchProducts = useCallback(
    (query) => {
      const normalized = String(query || '').trim().toLowerCase();
      if (!normalized) return [];
      return products.filter((item) => {
        const haystack = [
          item.nombre,
          item.marca,
          ...(item.categorias || []),
          item.colorway,
          item.sku,
          item.id,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalized);
      });
    },
    [products],
  );

  const value = useMemo(
    () => ({
      products,
      allProducts,
      portadas,
      categoriasProveedor,
      categories,
      brands,
      loading,
      generadoProveedor,
      ultimaSincronizacion,
      lastSyncedAt: ultimaSincronizacion,
      lastSyncSummary,
      syncLogs,
      syncStatus,
      syncError,
      supplierUrl: supplierConfig.restBaseUrl,
      supplierTargetUrl: supplierConfig.baseUrl,
      isSupplierConfigured: supplierConfig.isConfigured,
      hasPlaceholderKey: supplierConfig.hasPlaceholderKey,
      syncIntervalMinutes: SUPPLIER_SYNC_INTERVAL_MS / 60000,
      syncNow,
      syncWithSupplier: syncNow,
      applyBulkPricingRules,
      addProduct,
      updateProduct,
      removeProduct,
      clearCatalog,
      getProductById,
      searchProducts,
    }),
    [
      products,
      allProducts,
      portadas,
      categoriasProveedor,
      categories,
      brands,
      loading,
      generadoProveedor,
      ultimaSincronizacion,
      lastSyncSummary,
      syncLogs,
      syncStatus,
      syncError,
      supplierConfig.restBaseUrl,
      supplierConfig.baseUrl,
      supplierConfig.isConfigured,
      supplierConfig.hasPlaceholderKey,
      syncNow,
      applyBulkPricingRules,
      addProduct,
      updateProduct,
      removeProduct,
      clearCatalog,
      getProductById,
      searchProducts,
    ],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog debe utilizarse dentro de CatalogProvider');
  }
  return ctx;
}
