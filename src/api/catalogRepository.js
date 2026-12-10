/**
 * Decoupled persistence adapter for QuecaShoes catalog & supplier sync state.
 *
 * Implements a minimal storage contract (`load`, `save`, `subscribe`, `clear`)
 * so LocalStorage can be swapped for PostgreSQL, Supabase or Firebase without
 * touching CatalogContext, supplierSync, or UI components.
 */

const CATALOG_STORAGE_KEY = 'quecashoes_catalog_state_live_v2';

export function createLocalStorageCatalogRepository(storageKey = CATALOG_STORAGE_KEY) {
  return {
    name: 'localStorage',
    storageKey,

    async load() {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.products)) return null;
        return parsed;
      } catch {
        return null;
      }
    },

    async save(state) {
      const payload = {
        ...state,
        updatedAt: new Date().toISOString(),
      };
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(payload));
        } catch {
          // Ignore quota or private-browsing storage restrictions.
        }
      }
      return payload;
    },

    async clear() {
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.removeItem(storageKey);
        } catch {
          // Ignore storage restrictions.
        }
      }
    },

    subscribe(onExternalChange) {
      if (typeof window === 'undefined') return () => {};
      const handler = (event) => {
        if (event.key === storageKey) {
          onExternalChange();
        }
      };
      window.addEventListener('storage', handler);
      return () => window.removeEventListener('storage', handler);
    },
  };
}

/**
 * Factory placeholder to swap persistence backend via configuration:
 *   createCatalogRepository({ driver: 'localStorage' | 'postgres' | 'firebase', adapter })
 */
export function createCatalogRepository({ adapter } = {}) {
  if (adapter) return adapter;
  return createLocalStorageCatalogRepository();
}

export const defaultCatalogRepository = createCatalogRepository();
