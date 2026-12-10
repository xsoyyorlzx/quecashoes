import { slugifyText } from './supplierSync.js';

export const CATALOG_SIZES = Array.from({ length: 21 }, (_, idx) => 25 + idx); // 25..45 AR
export const LOW_STOCK_THRESHOLD = 2;
export const DEFAULT_PAGE_SIZE = 12;

export const CATALOG_FACETS = [
  { label: 'Nike', slug: 'nike', type: 'brand' },
  { label: 'Adidas', slug: 'adidas', type: 'brand' },
  { label: 'Vans', slug: 'vans', type: 'brand' },
  { label: 'New Balance', slug: 'new-balance', type: 'brand' },
  { label: 'Puma', slug: 'puma', type: 'brand' },
  { label: 'Converse', slug: 'converse', aliases: ['all-star-converse'], type: 'brand' },
  { label: 'Deportivas', slug: 'deportivas', aliases: ['running', 'basquet'], type: 'category' },
  { label: 'Ojotas', slug: 'ojotas', type: 'category' },
  { label: 'Niños', slug: 'ninos', aliases: ['kids', 'junior'], type: 'category' },
  { label: 'Outlet', slug: 'outlet', type: 'category' },
];

function getProductTokens(product) {
  const tokens = new Set();
  if (product.marcaSlug) tokens.add(slugifyText(product.marcaSlug));
  if (product.marca) tokens.add(slugifyText(product.marca));
  if (product.categoriaSlug) tokens.add(slugifyText(product.categoriaSlug));
  for (const cat of product.categorias || []) {
    const s = slugifyText(cat);
    if (s) tokens.add(s);
  }
  return tokens;
}

export function productMatchesFacet(product, facetOrSlug) {
  const facet =
    typeof facetOrSlug === 'string'
      ? CATALOG_FACETS.find(
          (f) => f.slug === facetOrSlug || (f.aliases || []).includes(facetOrSlug),
        ) || { slug: slugifyText(facetOrSlug), aliases: [] }
      : facetOrSlug;

  const tokens = getProductTokens(product);
  const targets = [facet.slug, ...(facet.aliases || [])];

  for (const target of targets) {
    if (tokens.has(target)) return true;
    for (const token of tokens) {
      if (token.includes(target) || target.includes(token)) {
        return true;
      }
    }
  }
  return false;
}

export function hasStockInSize(product, size) {
  const key = String(size);
  const stockMap = product?.stockPorTalle;

  if (stockMap && typeof stockMap === 'object' && Object.prototype.hasOwnProperty.call(stockMap, key)) {
    return Number(stockMap[key]) > 0;
  }

  return false;
}

export function isLowStockProduct(product, selectedSize = null) {
  const stockMap = product?.stockPorTalle || {};

  if (selectedSize !== null && selectedSize !== undefined) {
    const qty = Number(stockMap[String(selectedSize)] ?? 0);
    return qty > 0 && qty <= LOW_STOCK_THRESHOLD;
  }

  const positiveStocks = Object.values(stockMap)
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v > 0);

  if (positiveStocks.length === 0) return false;
  return positiveStocks.some((qty) => qty <= LOW_STOCK_THRESHOLD);
}

/**
 * Filtra y ordena el catálogo de forma instantánea en el cliente.
 */
export function filterAndSortCatalog(
  products = [],
  {
    routeCategorySlug = '',
    query = '',
    selectedFacets = [],
    selectedSize = null,
    minPrice = '',
    maxPrice = '',
    onlyLastPairs = false,
    sortBy = 'featured',
  } = {},
) {
  const minVal = minPrice !== '' && minPrice !== null ? Number(minPrice) : null;
  const maxVal = maxPrice !== '' && maxPrice !== null ? Number(maxPrice) : null;
  const cleanQuery = String(query || '').trim().toLowerCase();

  let list = products.filter((product) => {
    // 1. Categoría de ruta (/categoria/:slug)
    if (routeCategorySlug) {
      const slug = slugifyText(routeCategorySlug);
      if (slug === 'lanzamientos') {
        const isLaunch =
          Boolean(product.isNew) || productMatchesFacet(product, 'lanzamientos');
        if (!isLaunch) return false;
      } else if (slug === 'destacados') {
        const isFeatured =
          Boolean(product.destacadoManual) ||
          Boolean(product.featured) ||
          productMatchesFacet(product, 'destacados');
        if (!isFeatured) return false;
      } else if (slug === 'zapatillas') {
        if (productMatchesFacet(product, 'ojotas')) return false;
      } else if (!productMatchesFacet(product, slug)) {
        return false;
      }
    }

    // 2. Búsqueda textual (?q=...)
    if (cleanQuery) {
      const haystack = [
        product.nombre,
        product.marca,
        ...(product.categorias || []),
        product.colorway,
        product.sku,
        product.id,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(cleanQuery)) return false;
    }

    // 3. Facetas de Marca / Categoría seleccionadas (OR entre facetas seleccionadas)
    if (selectedFacets.length > 0) {
      const matchesAny = selectedFacets.some((facetSlug) =>
        productMatchesFacet(product, facetSlug),
      );
      if (!matchesAny) return false;
    }

    // 4. Talle disponible exacto con stock > 0
    if (selectedSize !== null && selectedSize !== undefined) {
      if (!hasStockInSize(product, selectedSize)) return false;
    }

    // 5. Rango de precio (precioLista)
    const price = Number(product.precioLista ?? product.price ?? 0);
    if (minVal !== null && Number.isFinite(minVal) && price < minVal) {
      return false;
    }
    if (maxVal !== null && Number.isFinite(maxVal) && price > maxVal) {
      return false;
    }

    // 6. Switch "Solo últimos pares en stock"
    if (onlyLastPairs && !isLowStockProduct(product, selectedSize)) {
      return false;
    }

    return true;
  });

  list = [...list];

  switch (sortBy) {
    case 'price-asc':
      list.sort((a, b) => Number(a.precioLista || 0) - Number(b.precioLista || 0));
      break;
    case 'price-desc':
      list.sort((a, b) => Number(b.precioLista || 0) - Number(a.precioLista || 0));
      break;
    case 'newest':
      list.sort((a, b) => {
        const diffNew = Number(Boolean(b.isNew)) - Number(Boolean(a.isNew));
        if (diffNew !== 0) return diffNew;
        return Number(b.id || 0) - Number(a.id || 0);
      });
      break;
    default:
      // Destacados
      list.sort((a, b) => {
        const aScore =
          (a.destacadoManual ? 3 : 0) +
          (productMatchesFacet(a, 'destacados') ? 2 : 0) +
          (a.featured ? 1 : 0);
        const bScore =
          (b.destacadoManual ? 3 : 0) +
          (productMatchesFacet(b, 'destacados') ? 2 : 0) +
          (b.featured ? 1 : 0);
        return bScore - aScore;
      });
      break;
  }

  return list;
}

/**
 * Calcula contadores por cada Marca/Categoría sobre los productos que cumplen
 * el resto de filtros (excepto las propias facetas), para mostrar conteos útiles.
 */
export function computeFacetCounts(products = [], activeFilters = {}) {
  const baseList = filterAndSortCatalog(products, {
    ...activeFilters,
    selectedFacets: [],
  });

  const counts = {};
  for (const facet of CATALOG_FACETS) {
    counts[facet.slug] = baseList.filter((p) => productMatchesFacet(p, facet)).length;
  }
  return counts;
}

/**
 * Calcula disponibilidad por talle (26..45) sobre los productos que cumplen
 * el resto de filtros (excepto el talle seleccionado).
 */
export function computeSizeAvailability(products = [], activeFilters = {}) {
  const baseList = filterAndSortCatalog(products, {
    ...activeFilters,
    selectedSize: null,
  });

  const map = {};
  for (const size of CATALOG_SIZES) {
    map[size] = baseList.filter((p) => hasStockInSize(p, size)).length;
  }
  return map;
}
