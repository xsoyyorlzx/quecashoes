import { defaultCatalogRepository } from './catalogRepository.js';
import { BRANDS, CATEGORIES } from './storeConfig.js';
import { getTransferPrice, INSTALLMENTS_COUNT } from './pricing.js';
import {
  computeRulePricingForProduct,
  storeSettingsService,
} from './storeSettingsService.js';
import {
  extractProductIdFromFotos,
  fetchSupplierCatalog,
  mergeSupplierCatalog,
  slugifyText,
} from './supplierSync.js';

function createEmptyState() {
  return {
    products: [],
    portadas: {},
    categoriasProveedor: [],
    generadoProveedor: null,
    ultimaSincronizacion: null,
    lastSyncSummary: null,
    syncLogs: [],
  };
}

export function createCatalogService(repository = defaultCatalogRepository) {
  return {
    repository,

    getCategories() {
      return CATEGORIES;
    },

    getBrands() {
      return BRANDS;
    },

    subscribe(onChange) {
      return repository.subscribe(onChange);
    },

    async loadCatalogState() {
      const stored = await repository.load();
      if (stored && Array.isArray(stored.products)) {
        return {
          products: stored.products,
          portadas: stored.portadas || {},
          categoriasProveedor: stored.categoriasProveedor || [],
          generadoProveedor: stored.generadoProveedor || null,
          ultimaSincronizacion: stored.ultimaSincronizacion || null,
          lastSyncSummary: stored.lastSyncSummary || null,
          syncLogs: Array.isArray(stored.syncLogs) ? stored.syncLogs : [],
        };
      }
      return createEmptyState();
    },

    async syncWithSupplier({ env, fetchImpl, pricingRules } = {}) {
      const currentState = await this.loadCatalogState();
      const response = await fetchSupplierCatalog({ env, fetchImpl });

      const activeRules =
        pricingRules !== undefined
          ? pricingRules
          : storeSettingsService.loadSettings().pricingRules;

      const { products: mergedProducts, stats } = mergeSupplierCatalog(
        currentState.products,
        response.productos,
        response.ultimaSincronizacion,
        { pricingRules: activeRules },
      );

      const mergedPortadas = {
        ...currentState.portadas,
        ...response.portadas,
      };

      const summary = {
        ...stats,
        coversCount: Object.keys(response.portadas).length,
        generadoProveedor: response.generadoProveedor,
        syncedAt: response.ultimaSincronizacion,
      };

      const logEntry = {
        id: `sync-${Date.now().toString(36)}`,
        syncedAt: response.ultimaSincronizacion,
        generadoProveedor: response.generadoProveedor,
        added: stats.added,
        updated: stats.updated,
        sizesUpdated: stats.sizesUpdated,
        markedOutOfStock: stats.markedOutOfStock,
        autoPricedCount: stats.autoPricedCount,
        coversCount: Object.keys(response.portadas).length,
      };

      const nextState = {
        products: mergedProducts,
        portadas: mergedPortadas,
        categoriasProveedor: response.categoriasProveedor.length
          ? response.categoriasProveedor
          : currentState.categoriasProveedor,
        generadoProveedor: response.generadoProveedor || currentState.generadoProveedor,
        ultimaSincronizacion: response.ultimaSincronizacion,
        lastSyncSummary: summary,
        syncLogs: [logEntry, ...(currentState.syncLogs || [])].slice(0, 12),
      };

      await repository.save(nextState);
      return nextState;
    },

    async applyBulkPricingRules({ mode = 'pending', pricingRules, publishPriced = true } = {}) {
      const currentState = await this.loadCatalogState();
      const rules = pricingRules || storeSettingsService.loadSettings().pricingRules;
      const now = new Date().toISOString();
      let affected = 0;

      const nextProducts = currentState.products.map((item) => {
        const isPending = !item.precioLista || Number(item.precioLista) <= 0;
        if (mode === 'pending' && !isPending) {
          return item;
        }

        const calculated = computeRulePricingForProduct(item, rules);
        affected += 1;

        return {
          ...item,
          precioLista: calculated.precioLista,
          precioTransferencia: calculated.precioTransferencia,
          cuotas: calculated.cuotas,
          publicado: publishPriced ? Boolean(item.enStockProveedor) : item.publicado,
          priceHistory: [
            ...(Array.isArray(item.priceHistory) ? item.priceHistory : []),
            {
              precioLista: calculated.precioLista,
              precioTransferencia: calculated.precioTransferencia,
              cuotas: calculated.cuotas,
              changedAt: now,
              source: 'bulk-rule',
            },
          ],
        };
      });

      const nextState = {
        ...currentState,
        products: nextProducts,
      };
      await repository.save(nextState);
      return { state: nextState, affected };
    },

    async createProduct(productInput) {
      const currentState = await this.loadCatalogState();
      const fotos = productInput.fotos?.length
        ? productInput.fotos
        : [productInput.image].filter(Boolean);

      const extractedId = extractProductIdFromFotos(fotos);
      const id =
        extractedId || `manual-${slugifyText(productInput.nombre)}-${Date.now().toString(36)}`;

      const precioLista = Number(productInput.precioLista) || 0;
      const precioTransferencia =
        productInput.precioTransferencia != null && Number(productInput.precioTransferencia) > 0
          ? Number(productInput.precioTransferencia)
          : getTransferPrice(precioLista);
      const cuotas = Number(productInput.cuotas) || INSTALLMENTS_COUNT;
      const categorias =
        Array.isArray(productInput.categorias) && productInput.categorias.length
          ? productInput.categorias
          : [productInput.categoriaPrincipal || 'Urbanas'];

      const stockPorTalle = productInput.stockPorTalle || {};
      const talles = Object.entries(stockPorTalle)
        .filter(([, qty]) => Number(qty) > 0)
        .map(([s]) => Number(s));

      const now = new Date().toISOString();
      const newProduct = {
        id,
        nombre: productInput.nombre,
        categorias,
        talles,
        stockPorTalle,
        fotos,
        guiaTallesCm: {},
        guiaTallesLabel: {},
        enStockProveedor: true,

        precioLista,
        precioTransferencia,
        cuotas,
        promoBadge: productInput.promoBadge || null,
        destacadoManual: Boolean(productInput.destacadoManual),
        publicado: productInput.publicado ?? true,
        priceHistory: [
          {
            precioLista,
            precioTransferencia,
            cuotas,
            changedAt: now,
          },
        ],

        marca: productInput.marca || 'QuecaShoes',
        marcaSlug: slugifyText(productInput.marca || 'QuecaShoes'),
        categoriaPrincipal: categorias[0],
        categoriaSlug: slugifyText(categorias[0]),
        compareAtPrice: productInput.compareAtPrice || null,
        isNew: productInput.promoBadge === 'Nuevo' || productInput.promoBadge === 'Drop Limitado',
        featured: Boolean(productInput.destacadoManual),
        colorway: productInput.colorway || '',
        sku: productInput.sku || `QS-${id}`,
        descripcion: productInput.descripcion || '',
        highlights: [],
        source: 'manual',
      };

      const nextState = {
        ...currentState,
        products: [newProduct, ...currentState.products],
      };

      await repository.save(nextState);
      return { state: nextState, product: newProduct };
    },

    async updateProduct(productId, updates) {
      const currentState = await this.loadCatalogState();
      const now = new Date().toISOString();

      const nextProducts = currentState.products.map((item) => {
        if (String(item.id) !== String(productId)) return item;

        const nextPrecioLista =
          updates.precioLista !== undefined ? Number(updates.precioLista) : item.precioLista;
        const nextPrecioTransferencia =
          updates.precioTransferencia !== undefined
            ? Number(updates.precioTransferencia)
            : updates.precioLista !== undefined
              ? getTransferPrice(nextPrecioLista)
              : item.precioTransferencia;
        const nextCuotas = updates.cuotas !== undefined ? Number(updates.cuotas) : item.cuotas;

        const priceChanged =
          nextPrecioLista !== item.precioLista ||
          nextPrecioTransferencia !== item.precioTransferencia ||
          nextCuotas !== item.cuotas;

        const nextHistory = priceChanged
          ? [
              ...(Array.isArray(item.priceHistory) ? item.priceHistory : []),
              {
                precioLista: nextPrecioLista,
                precioTransferencia: nextPrecioTransferencia,
                cuotas: nextCuotas,
                changedAt: now,
              },
            ]
          : item.priceHistory || [];

        const nextCategorias =
          Array.isArray(updates.categorias) && updates.categorias.length
            ? updates.categorias
            : item.categorias;
        const nextMarca = updates.marca ?? item.marca;

        return {
          ...item,
          ...updates,
          marca: nextMarca,
          marcaSlug: slugifyText(nextMarca),
          categorias: nextCategorias,
          categoriaPrincipal: nextCategorias[0] || item.categoriaPrincipal,
          categoriaSlug: slugifyText(nextCategorias[0] || item.categoriaPrincipal),
          precioLista: nextPrecioLista,
          precioTransferencia: nextPrecioTransferencia,
          cuotas: nextCuotas,
          destacadoManual:
            updates.destacadoManual !== undefined
              ? Boolean(updates.destacadoManual)
              : Boolean(item.destacadoManual),
          priceHistory: nextHistory,
        };
      });

      const nextState = {
        ...currentState,
        products: nextProducts,
      };

      await repository.save(nextState);
      return nextState;
    },

    async deleteProduct(productId) {
      const currentState = await this.loadCatalogState();
      const nextState = {
        ...currentState,
        products: currentState.products.filter((item) => String(item.id) !== String(productId)),
      };
      await repository.save(nextState);
      return nextState;
    },

    async clearCatalog() {
      const empty = createEmptyState();
      await repository.clear();
      return empty;
    },
  };
}

export const catalogService = createCatalogService();
