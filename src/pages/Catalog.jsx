import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  CATALOG_FACETS,
  CATALOG_SIZES,
  computeFacetCounts,
  computeSizeAvailability,
  DEFAULT_PAGE_SIZE,
  filterAndSortCatalog,
} from '../api/catalogFilter';
import { formatARS } from '../api/pricing';
import { useCatalog } from '../context/CatalogContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import ProductCard from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/Skeletons';
import './Catalog.css';

function FilterPanel({
  selectedSize,
  onSelectSize,
  sizeAvailability,
  selectedFacets,
  onToggleFacet,
  facetCounts,
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  priceBounds,
  onlyLastPairs,
  onToggleLastPairs,
  hasActiveFilters,
  onResetAll,
  idPrefix,
}) {
  return (
    <div className="qs-filters">
      {/* 1. Filtro por Talle disponible (26 al 45) */}
      <div className="qs-filters__group">
        <div className="qs-filters__heading">
          <span>Talle disponible</span>
          <span className="qs-filters__hint">AR 26–45</span>
        </div>
        <div className="qs-filters__size-grid" role="group" aria-label="Filtrar por talle AR">
          {CATALOG_SIZES.map((size) => {
            const count = sizeAvailability[size] || 0;
            const isSelected = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Talle ${size} (${count} modelos con stock)`}
                className={`qs-filters__size-btn${
                  isSelected ? ' qs-filters__size-btn--active' : ''
                }${count === 0 && !isSelected ? ' qs-filters__size-btn--empty' : ''}`}
                onClick={() => onSelectSize(isSelected ? null : size)}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Filtro por Marca / Categoría con contador */}
      <div className="qs-filters__group">
        <div className="qs-filters__heading">
          <span>Marca / Categoría</span>
        </div>
        <div className="qs-filters__facet-list">
          {CATALOG_FACETS.map((facet) => {
            const checked = selectedFacets.includes(facet.slug);
            const count = facetCounts[facet.slug] || 0;
            const checkboxId = `${idPrefix}-facet-${facet.slug}`;
            return (
              <label
                key={facet.slug}
                htmlFor={checkboxId}
                className={`qs-filters__facet-item${
                  checked ? ' qs-filters__facet-item--active' : ''
                }`}
              >
                <span className="qs-filters__facet-left">
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleFacet(facet.slug)}
                    className="qs-filters__checkbox"
                  />
                  <span>{facet.label}</span>
                </span>
                <span className="qs-filters__count">{count}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 3. Filtro por Rango de precio */}
      <div className="qs-filters__group">
        <div className="qs-filters__heading">
          <span>Rango de precio</span>
          <span className="qs-filters__hint">Lista ARS</span>
        </div>
        <div className="qs-filters__price-row">
          <div className="qs-filters__price-field">
            <label htmlFor={`${idPrefix}-min-price`} className="qs-filters__price-label">
              Mínimo
            </label>
            <input
              id={`${idPrefix}-min-price`}
              type="number"
              min="0"
              step="5000"
              inputMode="numeric"
              value={minPrice}
              placeholder={priceBounds.min ? String(priceBounds.min) : '0'}
              onChange={(e) => onMinPriceChange(e.target.value)}
              className="qs-filters__price-input"
            />
          </div>
          <div className="qs-filters__price-field">
            <label htmlFor={`${idPrefix}-max-price`} className="qs-filters__price-label">
              Máximo
            </label>
            <input
              id={`${idPrefix}-max-price`}
              type="number"
              min="0"
              step="5000"
              inputMode="numeric"
              value={maxPrice}
              placeholder={priceBounds.max ? String(priceBounds.max) : '500000'}
              onChange={(e) => onMaxPriceChange(e.target.value)}
              className="qs-filters__price-input"
            />
          </div>
        </div>
      </div>

      {/* 4. Switch "Solo últimos pares en stock" */}
      <div className="qs-filters__group">
        <label htmlFor={`${idPrefix}-last-pairs`} className="qs-filters__switch-row">
          <span className="qs-filters__switch-text">
            <span className="qs-filters__switch-title">Solo últimos pares en stock</span>
            <span className="qs-filters__switch-sub">Modelos con 1 o 2 unidades disponibles</span>
          </span>
          <span className="qs-switch">
            <input
              id={`${idPrefix}-last-pairs`}
              type="checkbox"
              role="switch"
              aria-checked={onlyLastPairs}
              checked={onlyLastPairs}
              onChange={(e) => onToggleLastPairs(e.target.checked)}
              className="qs-switch__input"
            />
          </span>
        </label>
      </div>

      {hasActiveFilters && (
        <button type="button" className="btn btn-secondary" onClick={onResetAll}>
          <RotateCcw size={14} aria-hidden="true" />
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

export default function Catalog() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { products, allProducts, brands, categories, loading, syncStatus } = useCatalog();

  const brandParam = searchParams.get('marca') || '';
  const queryParam = searchParams.get('q') || '';

  const [selectedFacets, setSelectedFacets] = useState(() =>
    brandParam ? [brandParam] : [],
  );
  const [selectedSize, setSelectedSize] = useState(null);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [onlyLastPairs, setOnlyLastPairs] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [visibleCount, setVisibleCount] = useState(DEFAULT_PAGE_SIZE);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const drawerRef = useRef(null);
  const sortSelectId = useId();
  const drawerTitleId = useId();

  // Sincroniza ?marca=... cuando el usuario navega desde el MegaMenu o Home
  useEffect(() => {
    if (brandParam) {
      const normalized =
        brandParam === 'all-star-converse' ? 'converse' : brandParam;
      setSelectedFacets([normalized]);
    } else {
      setSelectedFacets([]);
    }
  }, [brandParam, slug]);

  // Reinicia la carga progresiva cuando cambian filtros u ordenamiento
  useEffect(() => {
    setVisibleCount(DEFAULT_PAGE_SIZE);
  }, [slug, queryParam, selectedFacets, selectedSize, minPrice, maxPrice, onlyLastPairs, sortBy]);

  // Control nativo del <dialog> móvil
  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;

    if (isDrawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isDrawerOpen && dialog.open) {
      dialog.close();
    }
  }, [isDrawerOpen]);

  // Light-dismiss en backdrop del drawer móvil
  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return undefined;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        setIsDrawerOpen(false);
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const filterParams = useMemo(
    () => ({
      routeCategorySlug: slug || '',
      query: queryParam,
      selectedFacets,
      selectedSize,
      minPrice,
      maxPrice,
      onlyLastPairs,
      sortBy,
    }),
    [slug, queryParam, selectedFacets, selectedSize, minPrice, maxPrice, onlyLastPairs, sortBy],
  );

  const filteredProducts = useMemo(
    () => filterAndSortCatalog(products, filterParams),
    [products, filterParams],
  );

  const facetCounts = useMemo(
    () => computeFacetCounts(products, filterParams),
    [products, filterParams],
  );

  const sizeAvailability = useMemo(
    () => computeSizeAvailability(products, filterParams),
    [products, filterParams],
  );

  const priceBounds = useMemo(() => {
    const prices = products
      .map((p) => Number(p.precioLista || 0))
      .filter((v) => v > 0);
    if (prices.length === 0) return { min: 0, max: 0 };
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [products]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  );

  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length);

  function handleToggleFacet(facetSlug) {
    setSelectedFacets((prev) =>
      prev.includes(facetSlug)
        ? prev.filter((item) => item !== facetSlug)
        : [...prev, facetSlug],
    );
    if (brandParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('marca');
      setSearchParams(next, { replace: true });
    }
  }

  function handleResetAll() {
    setSelectedFacets([]);
    setSelectedSize(null);
    setMinPrice('');
    setMaxPrice('');
    setOnlyLastPairs(false);
    setSortBy('featured');
    navigate('/productos');
  }

  // Construcción de chips removibles de filtros activos
  const activeChips = useMemo(() => {
    const chips = [];

    if (slug) {
      const catMatch = categories.find((c) => c.slug === slug);
      chips.push({
        id: `route-${slug}`,
        label: `Categoría: ${catMatch ? catMatch.name : slug}`,
        onRemove: () => navigate('/productos'),
      });
    }

    if (queryParam.trim()) {
      chips.push({
        id: `q-${queryParam}`,
        label: `Búsqueda: "${queryParam.trim()}"`,
        onRemove: () => {
          const next = new URLSearchParams(searchParams);
          next.delete('q');
          setSearchParams(next, { replace: true });
        },
      });
    }

    for (const facetSlug of selectedFacets) {
      const facetObj =
        CATALOG_FACETS.find((f) => f.slug === facetSlug) ||
        brands.find((b) => b.slug === facetSlug);
      chips.push({
        id: `facet-${facetSlug}`,
        label: facetObj ? facetObj.label || facetObj.name : facetSlug,
        onRemove: () => handleToggleFacet(facetSlug),
      });
    }

    if (selectedSize !== null) {
      chips.push({
        id: `size-${selectedSize}`,
        label: `Talle AR ${selectedSize}`,
        onRemove: () => setSelectedSize(null),
      });
    }

    if (minPrice !== '') {
      chips.push({
        id: 'min-price',
        label: `Desde ${formatARS(minPrice)}`,
        onRemove: () => setMinPrice(''),
      });
    }

    if (maxPrice !== '') {
      chips.push({
        id: 'max-price',
        label: `Hasta ${formatARS(maxPrice)}`,
        onRemove: () => setMaxPrice(''),
      });
    }

    if (onlyLastPairs) {
      chips.push({
        id: 'last-pairs',
        label: 'Solo últimos pares',
        onRemove: () => setOnlyLastPairs(false),
      });
    }

    return chips;
  }, [
    slug,
    categories,
    queryParam,
    selectedFacets,
    brands,
    selectedSize,
    minPrice,
    maxPrice,
    onlyLastPairs,
    navigate,
    searchParams,
    setSearchParams,
  ]);

  const activeCategory = categories.find((cat) => cat.slug === slug);
  const activeBrand = brands.find((b) => b.slug === brandParam);

  const pageTitle = queryParam
    ? `Resultados para "${queryParam}"`
    : activeCategory
      ? activeCategory.name
      : activeBrand
        ? `Sneakers ${activeBrand.name}`
        : 'Catálogo QuecaShoes';

  const pageSubtitle = activeCategory
    ? activeCategory.description
    : 'Filtrá por talle argentino en stock, marca, categoría o rango de precio.';

  useDocumentMeta({
    title: pageTitle,
    description: pageSubtitle,
    image: filteredProducts[0]?.fotos?.[0] || undefined,
  });

  const sharedFilterProps = {
    selectedSize,
    onSelectSize: setSelectedSize,
    sizeAvailability,
    selectedFacets,
    onToggleFacet: handleToggleFacet,
    facetCounts,
    minPrice,
    maxPrice,
    onMinPriceChange: setMinPrice,
    onMaxPriceChange: setMaxPrice,
    priceBounds,
    onlyLastPairs,
    onToggleLastPairs: setOnlyLastPairs,
    hasActiveFilters: activeChips.length > 0,
    onResetAll: handleResetAll,
  };

  const progressPercent = filteredProducts.length
    ? Math.min(100, Math.round((visibleProducts.length / filteredProducts.length) * 100))
    : 0;

  return (
    <div className="container qs-catalog">
      <div className="qs-catalog__header">
        <nav aria-label="Ruta de navegación" className="qs-catalog__breadcrumbs">
          <Link to="/">Inicio</Link>
          <span aria-hidden="true">/</span>
          <span>{pageTitle}</span>
        </nav>
        <h1 className="qs-catalog__title">{pageTitle}</h1>
        <p className="qs-catalog__subtitle">{pageSubtitle}</p>
      </div>

      <div className="qs-catalog__layout">
        {/* Barra lateral desktop */}
        <aside className="qs-catalog__sidebar" aria-label="Filtros del catálogo">
          <FilterPanel {...sharedFilterProps} idPrefix="desktop" />
        </aside>

        {/* Columna principal de resultados */}
        <section className="qs-catalog__main" aria-label="Resultados del catálogo">
          {/* Barra superior de resultados */}
          <div className="qs-catalog__toolbar">
            <div className="qs-catalog__toolbar-left">
              <button
                type="button"
                className="qs-catalog__mobile-trigger"
                onClick={() => setIsDrawerOpen(true)}
                aria-expanded={isDrawerOpen}
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                <span>Filtros</span>
                {activeChips.length > 0 && (
                  <span className="qs-catalog__mobile-badge">{activeChips.length}</span>
                )}
              </button>

              <p className="qs-catalog__count" aria-live="polite">
                <strong>{filteredProducts.length}</strong>{' '}
                {filteredProducts.length === 1 ? 'modelo encontrado' : 'modelos encontrados'}
              </p>
            </div>

            <div className="qs-catalog__sort-wrap">
              <label htmlFor={sortSelectId} className="qs-catalog__sort-label">
                Ordenar por:
              </label>
              <select
                id={sortSelectId}
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="qs-catalog__sort-select"
              >
                <option value="featured">Destacados</option>
                <option value="price-asc">Menor precio</option>
                <option value="price-desc">Mayor precio</option>
                <option value="newest">Más nuevos</option>
              </select>
            </div>
          </div>

          {/* Chips removibles de filtros activos */}
          {activeChips.length > 0 && (
            <div className="qs-catalog__chips" aria-label="Filtros activos">
              {activeChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  className="qs-catalog__chip"
                  onClick={chip.onRemove}
                  aria-label={`Quitar filtro ${chip.label}`}
                >
                  <span>{chip.label}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                className="qs-catalog__clear-all"
                onClick={handleResetAll}
              >
                Limpiar todo
              </button>
            </div>
          )}

          {/* Grilla de productos o Skeleton Loaders */}
          {loading || (syncStatus === 'syncing' && visibleProducts.length === 0) ? (
            <div className="qs-catalog__grid" aria-label="Cargando productos">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : visibleProducts.length > 0 ? (
            <>
              <div className="qs-catalog__grid">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Carga progresiva ("Mostrar más modelos") */}
              {filteredProducts.length > DEFAULT_PAGE_SIZE && (
                <div className="qs-catalog__load-more">
                  <span className="qs-catalog__progress-text">
                    Mostrando {visibleProducts.length} de {filteredProducts.length} modelos
                  </span>
                  <div className="qs-catalog__progress-bar" aria-hidden="true">
                    <div
                      className="qs-catalog__progress-fill"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  {remainingCount > 0 && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setVisibleCount((prev) => prev + DEFAULT_PAGE_SIZE)}
                    >
                      Mostrar más modelos ({Math.min(DEFAULT_PAGE_SIZE, remainingCount)} más)
                      <ChevronDown size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="qs-catalog__empty">
              <h2 className="qs-catalog__empty-title">
                {syncStatus === 'syncing'
                  ? 'Sincronizando catálogo del proveedor...'
                  : products.length === 0
                    ? allProducts.length > 0
                      ? `${allProducts.length} modelos sincronizados pendientes de precio y publicación`
                      : 'Todavía no hay productos sincronizados'
                    : 'No encontramos modelos con esa combinación de filtros'}
              </h2>
              <p className="qs-catalog__empty-copy">
                {products.length === 0
                  ? 'La tienda se alimenta exclusivamente de los datos reales sincronizados desde Supabase. Gestioná la sincronización y los precios desde el Panel Administrador.'
                  : 'Probá ampliando el rango de precio, seleccionando otro talle o limpiando los filtros activos.'}
              </p>
              {products.length === 0 ? (
                <Link to="/admin" className="btn btn-primary">
                  Ir al Panel Administrador
                </Link>
              ) : (
                <button type="button" className="btn btn-primary" onClick={handleResetAll}>
                  Ver todo el catálogo
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Drawer deslizable de filtros en móvil (<dialog> nativo) */}
      <dialog
        ref={drawerRef}
        className="qs-filter-drawer"
        aria-labelledby={drawerTitleId}
        onClose={() => setIsDrawerOpen(false)}
      >
        <div className="qs-filter-drawer__header">
          <h1 id={drawerTitleId} className="qs-filter-drawer__title">
            Filtros
          </h1>
          <button
            type="button"
            className="qs-filter-drawer__close"
            onClick={() => setIsDrawerOpen(false)}
            aria-label="Cerrar filtros"
            autoFocus
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="qs-filter-drawer__body">
          <FilterPanel {...sharedFilterProps} idPrefix="mobile" />
        </div>

        <div className="qs-filter-drawer__footer">
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={() => setIsDrawerOpen(false)}
          >
            Ver {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'modelo' : 'modelos'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
