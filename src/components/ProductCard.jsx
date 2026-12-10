import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ShoppingBag } from 'lucide-react';
import { formatARS } from '../api/pricing';
import { useCart } from '../context/CartContext';
import './ProductCard.css';

const LOW_STOCK_THRESHOLD = 2;

function resolveHighlightBadge(product) {
  const categorias = Array.isArray(product.categorias) ? product.categorias : [];
  const outletMatch = categorias.find((cat) => String(cat).toLowerCase().includes('outlet'));
  if (outletMatch) return outletMatch;
  if (product.destacadoManual || product.featured) return 'Destacados';
  return product.categoriaPrincipal || categorias[0] || product.marca || null;
}

export default function ProductCard({ product }) {
  const { addItem } = useCart();

  const availableSizes = useMemo(() => {
    const rawSizes = Array.isArray(product.talles) ? product.talles : [];
    return rawSizes.filter((talle) => {
      const stock = product.stockPorTalle?.[String(talle)];
      return stock === undefined ? true : Number(stock) > 0;
    });
  }, [product.talles, product.stockPorTalle]);

  const [selectedSize, setSelectedSize] = useState(() => availableSizes[0] ?? null);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef(null);

  useEffect(() => {
    setSelectedSize((prev) =>
      prev !== null && availableSizes.some((s) => String(s) === String(prev))
        ? prev
        : (availableSizes[0] ?? null),
    );
  }, [product.id, availableSizes]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const primaryPhoto = product.fotos?.[0] || '';
  const secondaryPhoto = product.fotos?.[1] || null;
  const listPrice = Number(product.precioLista ?? product.price ?? 0);

  const highlightBadge = resolveHighlightBadge(product);
  const rawPromoBadge = product.promoBadge || null;
  const promoBadge =
    rawPromoBadge &&
    rawPromoBadge.toLowerCase() !== String(highlightBadge || '').toLowerCase()
      ? rawPromoBadge
      : null;

  const selectedStockRaw =
    selectedSize !== null ? product.stockPorTalle?.[String(selectedSize)] : undefined;
  const isSelectedLowStock =
    selectedStockRaw !== undefined &&
    Number(selectedStockRaw) > 0 &&
    Number(selectedStockRaw) <= LOW_STOCK_THRESHOLD;

  function handleAddToCart() {
    if (selectedSize === null) return;
    addItem(product, selectedSize, 1, { openDrawer: false });
    setJustAdded(true);
    if (addedTimerRef.current) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
    }, 1800);
  }

  return (
    <article className="qs-product-card">
      {/* Imagen 1:1 con cambio suave a fotos[1] en hover + lazy loading */}
      <div className="qs-product-card__media">
        <Link
          to={`/producto/${product.id}`}
          className="qs-product-card__media-link"
          aria-label={`Ver ${product.nombre}`}
        >
          <img
            src={primaryPhoto}
            alt={`${product.nombre}${product.colorway ? ` — ${product.colorway}` : ''}`}
            loading="lazy"
            className={`qs-product-card__img qs-product-card__img--primary${
              secondaryPhoto ? ' qs-product-card__img--has-hover' : ''
            }`}
          />
          {secondaryPhoto && (
            <img
              src={secondaryPhoto}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="qs-product-card__img qs-product-card__img--secondary"
            />
          )}
        </Link>

        {/* Badges superiores */}
        <div className="qs-product-card__badges">
          <div className="qs-product-card__badge-group">
            {highlightBadge && (
              <span className="qs-product-card__badge qs-product-card__badge--category">
                {highlightBadge}
              </span>
            )}
            {promoBadge && (
              <span className="qs-product-card__badge qs-product-card__badge--promo">
                {promoBadge}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Contenido de conversión rápida */}
      <div className="qs-product-card__body">
        <div className="qs-product-card__header">
          <span className="qs-product-card__brand">{product.marca}</span>
          <Link to={`/producto/${product.id}`} className="qs-product-card__title">
            {product.nombre}
          </Link>
        </div>

        {/* Selector rápido de talles AR */}
        {availableSizes.length > 0 && (
          <div className="qs-product-card__sizes">
            <div className="qs-product-card__sizes-header">
              <span className="qs-product-card__sizes-label">Talle AR</span>
              {isSelectedLowStock && (
                <span
                  className="qs-product-card__low-stock"
                  title="Quedan 2 o menos pares en este talle"
                >
                  <span className="qs-product-card__low-stock-dot" aria-hidden="true" />
                  Últimas
                </span>
              )}
            </div>

            <div
              className="qs-product-card__size-list"
              role="group"
              aria-label={`Seleccionar talle para ${product.nombre}`}
            >
              {availableSizes.map((talle) => {
                const key = String(talle);
                const isSelected = String(selectedSize) === key;
                const stock = product.stockPorTalle?.[key];
                const isLow =
                  stock !== undefined && Number(stock) > 0 && Number(stock) <= LOW_STOCK_THRESHOLD;
                const sizeLabel =
                  product.guiaTallesLabel && typeof product.guiaTallesLabel === 'object'
                    ? product.guiaTallesLabel[key] || key
                    : key;
                const sizeCm =
                  product.guiaTallesCm && typeof product.guiaTallesCm === 'object'
                    ? product.guiaTallesCm[key]
                    : null;

                return (
                  <button
                    key={talle}
                    type="button"
                    aria-pressed={isSelected}
                    title={sizeCm ? `Plantilla ${sizeCm} cm` : undefined}
                    className={`qs-product-card__size-btn${
                      isSelected ? ' qs-product-card__size-btn--selected' : ''
                    }${isLow ? ' qs-product-card__size-btn--low' : ''}`}
                    onClick={() => setSelectedSize(talle)}
                    aria-label={`Talle ${sizeLabel}${sizeCm ? ` (${sizeCm} cm)` : ''}${
                      isLow ? ' — últimas unidades' : ''
                    }`}
                  >
                    {sizeLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Precio */}
        <div className="qs-product-card__pricing">
          <div className="qs-product-card__list-row">
            <span className="qs-product-card__list-price">{formatARS(listPrice)}</span>
            {product.compareAtPrice && (
              <span className="qs-product-card__compare-price">
                {formatARS(product.compareAtPrice)}
              </span>
            )}
          </div>
        </div>

        {/* Acciones inferiores */}
        <div className="qs-product-card__actions">
          <button
            type="button"
            disabled={selectedSize === null}
            onClick={handleAddToCart}
            className={`qs-product-card__add-btn${
              justAdded ? ' qs-product-card__add-btn--added' : ''
            }`}
            aria-live="polite"
          >
            {justAdded ? (
              <>
                <Check size={15} aria-hidden="true" />
                ¡Agregado!
              </>
            ) : (
              <>
                <ShoppingBag size={15} aria-hidden="true" />
                Agregar al carrito
              </>
            )}
          </button>

          <Link to={`/producto/${product.id}`} className="qs-product-card__details-link">
            Ver detalles
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
