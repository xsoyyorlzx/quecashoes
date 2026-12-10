import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  ZoomIn,
} from 'lucide-react';
import { formatARS } from '../api/pricing';
import { storeSettingsService } from '../api/storeSettingsService';
import { reviewsService } from '../api/reviewsService';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import ProductCard from '../components/ProductCard';
import { ProductDetailSkeleton } from '../components/Skeletons';
import './ProductDetail.css';

export default function ProductDetail({ onOpenSizeGuide, onActiveProductChange }) {
  const { id } = useParams();
  const { products, loading, syncStatus, getProductById } = useCatalog();
  const { addItem } = useCart();

  const product = getProductById(id);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState('');

  const [reviews, setReviews] = useState(() => reviewsService.loadReviews());
  const [starFilter, setStarFilter] = useState(0); // 0 = todas

  const stageRef = useRef(null);
  const relatedRef = useRef(null);
  const touchStartXRef = useRef(null);

  useDocumentMeta({
    title: product ? product.nombre : 'Producto',
    description: product
      ? `${product.nombre} — ${formatARS(product.precioLista)}. Stock real disponible en talles argentinos.`
      : 'Detalle de producto en QuecaShoes Argentina.',
    image: product?.fotos?.[0] || undefined,
    type: product ? 'product' : 'website',
    priceAmount: product?.precioLista || undefined,
    priceCurrency: 'ARS',
  });

  const sizeEntries = useMemo(() => {
    if (!product) return [];
    return (product.talles || []).map((talle) => {
      const key = String(talle);
      const stock = product.stockPorTalle?.[key];
      const cm =
        product.guiaTallesCm &&
        typeof product.guiaTallesCm === 'object' &&
        !Array.isArray(product.guiaTallesCm)
          ? (product.guiaTallesCm[key] ?? null)
          : null;
      const label =
        product.guiaTallesLabel &&
        typeof product.guiaTallesLabel === 'object' &&
        !Array.isArray(product.guiaTallesLabel)
          ? product.guiaTallesLabel[key] || key
          : key;
      return {
        talle,
        label,
        stock: stock === undefined ? 1 : Number(stock),
        cm,
      };
    });
  }, [product]);

  // Reinicia estados al cambiar de producto y preselecciona primer talle con stock
  useEffect(() => {
    setActiveImage(0);
    setQuantity(1);
    setSizeError('');
    const firstAvailable = sizeEntries.find((entry) => entry.stock > 0);
    setSelectedSize(firstAvailable ? firstAvailable.talle : null);
  }, [id, product?.id]);

  // Escucha cambios en reseñas configuradas desde /admin
  useEffect(() => {
    const refreshReviews = () => setReviews(reviewsService.loadReviews());
    window.addEventListener('storage', refreshReviews);
    window.addEventListener('quecashoes-reviews-updated', refreshReviews);
    return () => {
      window.removeEventListener('storage', refreshReviews);
      window.removeEventListener('quecashoes-reviews-updated', refreshReviews);
    };
  }, []);

  const selectedEntry = useMemo(
    () => sizeEntries.find((entry) => String(entry.talle) === String(selectedSize)) || null,
    [sizeEntries, selectedSize],
  );

  useEffect(() => {
    if (!onActiveProductChange) return undefined;
    if (product) {
      onActiveProductChange({
        productId: product.id,
        productName: product.nombre,
        sizeLabel: selectedEntry ? selectedEntry.label : null,
      });
    }
    return () => {
      onActiveProductChange(null);
    };
  }, [product, selectedEntry, onActiveProductChange]);

  const maxStock = selectedEntry ? Math.max(1, selectedEntry.stock) : 1;

  useEffect(() => {
    setQuantity((prev) => Math.min(Math.max(1, prev), maxStock));
  }, [maxStock, selectedSize]);

  const applicableReviews = useMemo(() => {
    if (!product) return reviews;
    return reviews.filter((r) => !r.productId || String(r.productId) === String(product.id));
  }, [reviews, product]);

  const filteredReviews = useMemo(() => {
    if (starFilter === 0) return applicableReviews;
    return applicableReviews.filter((r) => Number(r.rating) === starFilter);
  }, [applicableReviews, starFilter]);

  const averageRating = useMemo(() => {
    if (applicableReviews.length === 0) return '4.9';
    const avg =
      applicableReviews.reduce((acc, r) => acc + Number(r.rating || 5), 0) /
      applicableReviews.length;
    return avg.toFixed(1);
  }, [applicableReviews]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((item) => String(item.id) !== String(product.id))
      .sort((a, b) => {
        const aScore =
          (a.marcaSlug === product.marcaSlug ? 2 : 0) +
          (a.categoriaSlug === product.categoriaSlug ? 1 : 0);
        const bScore =
          (b.marcaSlug === product.marcaSlug ? 2 : 0) +
          (b.categoriaSlug === product.categoriaSlug ? 1 : 0);
        return bScore - aScore;
      })
      .slice(0, 8);
  }, [products, product]);

  if ((loading || syncStatus === 'syncing') && !product) {
    return <ProductDetailSkeleton />;
  }

  if (!product || !product.enStockProveedor || !product.publicado || !product.precioLista) {
    return (
      <div className="container qs-pdp__not-found">
        <h1>{product ? 'Modelo temporalmente sin stock' : 'Modelo no encontrado'}</h1>
        <p style={{ color: 'var(--color-text-secondary)' }}>
          {product
            ? 'Este modelo dejó de estar disponible en el stock del proveedor. Explorá otras siluetas disponibles.'
            : 'El sneaker que buscás pudo haber sido removido o cambiado de enlace.'}
        </p>
        <Link to="/productos" className="btn btn-primary">
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const gallery = product.fotos?.length ? product.fotos : [];
  const listPrice = Number(product.precioLista || 0);

  function handleMouseMoveZoom(event) {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    stageRef.current.style.setProperty('--zoom-x', `${x.toFixed(1)}%`);
    stageRef.current.style.setProperty('--zoom-y', `${y.toFixed(1)}%`);
  }

  function handleStepGallery(delta) {
    if (gallery.length <= 1) return;
    setActiveImage((prev) => (prev + delta + gallery.length) % gallery.length);
  }

  function handleTouchStart(event) {
    touchStartXRef.current = event.touches?.[0]?.clientX ?? null;
  }

  function handleTouchEnd(event) {
    if (touchStartXRef.current === null || gallery.length <= 1) return;
    const endX = event.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) >= 40) {
      handleStepGallery(deltaX < 0 ? 1 : -1);
    }
  }

  function handleAddToCart() {
    if (!selectedSize) {
      setSizeError('Seleccioná tu talle antes de agregar al carrito.');
      return;
    }
    setSizeError('');
    addItem(product, selectedSize, quantity, { openDrawer: true });
  }

  function buildWhatsAppConsultUrl() {
    const sizeText = selectedEntry
      ? `talle AR ${selectedEntry.label}`
      : 'disponibilidad de talles';
    const message = `Hola QuecaShoes! Quiero consultar por ${product.nombre} (ID #${product.id}) en ${sizeText} (cantidad: ${quantity}).`;
    return storeSettingsService.formatWhatsAppUrl(message);
  }

  function scrollRelated(direction) {
    if (!relatedRef.current) return;
    relatedRef.current.scrollBy({ left: direction * 310, behavior: 'smooth' });
  }

  const showScarcityAlert =
    selectedEntry && selectedEntry.stock > 0 && selectedEntry.stock <= 2;

  return (
    <div className="container qs-pdp">
      {/* Breadcrumb superior: Inicio / Marca / Nombre del modelo */}
      <nav aria-label="Ruta de navegación" className="qs-pdp__breadcrumbs">
        <Link to="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/productos?marca=${product.marcaSlug}`}>{product.marca}</Link>
        <span aria-hidden="true">/</span>
        <span className="qs-pdp__breadcrumbs-current">{product.nombre}</span>
      </nav>

      <div className="qs-pdp__grid">
        {/* 1. Columna izquierda — Galería multimedia con zoom suave y miniaturas */}
        <div className="qs-pdp__gallery">
          {gallery.length > 1 && (
            <div className="qs-pdp__thumbs" aria-label="Miniaturas del producto">
              {gallery.map((imgUrl, index) => (
                <button
                  key={`${imgUrl}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`qs-pdp__thumb-btn${
                    activeImage === index ? ' qs-pdp__thumb-btn--active' : ''
                  }`}
                  aria-label={`Ver foto ${index + 1} de ${gallery.length}`}
                  aria-pressed={activeImage === index}
                >
                  <img src={imgUrl} alt="" className="qs-pdp__thumb-img" loading="lazy" />
                </button>
              ))}
            </div>
          )}

          <div
            ref={stageRef}
            className="qs-pdp__stage"
            onMouseMove={handleMouseMoveZoom}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={gallery[activeImage] || gallery[0] || ''}
              alt={`${product.nombre} — foto ${activeImage + 1}`}
              className="qs-pdp__main-img"
            />

            {product.promoBadge && (
              <div className="qs-pdp__stage-badges">
                <span className="badge badge-dark">{product.promoBadge}</span>
              </div>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  className="qs-pdp__stage-nav qs-pdp__stage-nav--prev"
                  onClick={() => handleStepGallery(-1)}
                  aria-label="Foto anterior"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="qs-pdp__stage-nav qs-pdp__stage-nav--next"
                  onClick={() => handleStepGallery(1)}
                  aria-label="Foto siguiente"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </>
            )}

            <span className="qs-pdp__zoom-hint" aria-hidden="true">
              <ZoomIn size={13} />
              {gallery.length > 1
                ? `${activeImage + 1}/${gallery.length} · Zoom`
                : 'Pasá el cursor para zoom'}
            </span>
          </div>
        </div>

        {/* 2. Columna derecha — Información de compra */}
        <div className="qs-pdp__buybox">
          <div>
            <div className="qs-pdp__top-meta">
              <Link
                to={`/productos?marca=${product.marcaSlug}`}
                className="qs-pdp__brand-link"
              >
                {product.marca} · ID #{product.id}
              </Link>
              <span className="qs-pdp__availability">
                <span className="qs-pdp__availability-dot" aria-hidden="true" />
                En stock disponible
              </span>
            </div>

            <h1 className="qs-pdp__title">{product.nombre}</h1>

            <a href="#resenas-clientes" className="qs-pdp__rating-summary">
              <span className="qs-pdp__stars" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={13} fill="currentColor" />
                ))}
              </span>
              <strong>{averageRating}</strong>
              <span>({applicableReviews.length} reseñas verificadas)</span>
            </a>
          </div>

          {/* Precio */}
          <div className="qs-pdp__price-box">
            <div className="qs-pdp__list-row">
              <span className="qs-pdp__list-price">{formatARS(listPrice)}</span>
              {product.compareAtPrice && (
                <span className="qs-pdp__compare-price">
                  {formatARS(product.compareAtPrice)}
                </span>
              )}
            </div>
          </div>

          {/* Selector de talles AR + alerta de escasez + guía de talles inteligente */}
          <div className="qs-pdp__size-section">
            <div className="qs-pdp__size-header">
              <span className="qs-pdp__size-label">
                Seleccioná tu talle (AR)
                {selectedEntry
                  ? `: ${selectedEntry.label}${selectedEntry.cm ? ` (${selectedEntry.cm} cm)` : ''}`
                  : ''}
              </span>
              <button
                type="button"
                className="qs-pdp__size-guide-btn"
                onClick={() => onOpenSizeGuide(product)}
              >
                <Ruler size={14} aria-hidden="true" />
                Guía de talles
              </button>
            </div>

            <div className="qs-pdp__size-grid" role="group" aria-label="Talles disponibles">
              {sizeEntries.map(({ talle, label, stock, cm }) => {
                const isSelected = String(selectedSize) === String(talle);
                return (
                  <button
                    key={talle}
                    type="button"
                    disabled={stock <= 0}
                    aria-pressed={isSelected}
                    className={`qs-pdp__size-btn${
                      isSelected ? ' qs-pdp__size-btn--selected' : ''
                    }`}
                    onClick={() => {
                      setSelectedSize(talle);
                      setSizeError('');
                    }}
                  >
                    <span>{label}</span>
                    {cm != null && <span className="qs-pdp__size-cm">{cm} cm</span>}
                  </button>
                );
              })}
            </div>

            {showScarcityAlert && (
              <div className="qs-pdp__scarcity" role="status">
                <AlertTriangle size={15} aria-hidden="true" />
                <span>
                  ¡No te lo pierdas, quedan solo {selectedEntry.stock}{' '}
                  {selectedEntry.stock === 1 ? 'par' : 'pares'}!
                </span>
              </div>
            )}

            {sizeError && (
              <p className="qs-pdp__error" role="alert">
                {sizeError}
              </p>
            )}
          </div>

          {/* Cantidad (limitada al stock real del talle) + Agregar al carrito + WhatsApp */}
          <div className="qs-pdp__purchase-row">
            <div className="qs-pdp__qty-box">
              <div className="qs-pdp__stepper" aria-label="Selector de cantidad">
                <button
                  type="button"
                  className="qs-pdp__step-btn"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Disminuir cantidad"
                >
                  <Minus size={15} aria-hidden="true" />
                </button>
                <span className="qs-pdp__step-value">{quantity}</span>
                <button
                  type="button"
                  className="qs-pdp__step-btn"
                  disabled={!selectedEntry || quantity >= maxStock}
                  onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                  aria-label="Aumentar cantidad"
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
              </div>
              {selectedEntry && (
                <span className="qs-pdp__stock-cap">Stock disp.: {selectedEntry.stock}</span>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary qs-pdp__add-cta"
              onClick={handleAddToCart}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              Agregar al carrito
            </button>
          </div>

          <a
            href={buildWhatsAppConsultUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn qs-pdp__wa-btn"
          >
            <MessageCircle size={17} aria-hidden="true" />
            Consultar este talle por WhatsApp
          </a>
        </div>
      </div>

      {/* 3. Secciones inferiores de la ficha */}
      <div className="qs-pdp__lower">
        {/* Descripción estructurada con viñetas */}
        <section className="qs-pdp__section" aria-labelledby="pdp-desc-title">
          <h2 id="pdp-desc-title" className="qs-pdp__section-title">
            Descripción y detalles del producto
          </h2>

          <div className="qs-pdp__desc-grid">
            <div>
              <p className="qs-pdp__desc-copy">{product.descripcion}</p>
              <ul className="qs-pdp__bullet-list">
                <li className="qs-pdp__bullet-item">
                  <Check size={16} className="qs-pdp__bullet-icon" aria-hidden="true" />
                  <span>
                    <strong>Calidad de materiales:</strong> confección seleccionada con costuras
                    reforzadas, interior acolchado y suela de caucho antideslizante.
                  </span>
                </li>
                <li className="qs-pdp__bullet-item">
                  <Check size={16} className="qs-pdp__bullet-icon" aria-hidden="true" />
                  <span>
                    <strong>Presentación cuidada:</strong> cada par se entrega en caja protectora
                    con papel de seda.
                  </span>
                </li>
                <li className="qs-pdp__bullet-item">
                  <Check size={16} className="qs-pdp__bullet-icon" aria-hidden="true" />
                  <span>
                    <strong>Numeración argentina (AR):</strong> todos los talles mostrados ya están
                    adaptados a la numeración oficial de Argentina.
                  </span>
                </li>
              </ul>
            </div>

            <div className="qs-pdp__spec-cards">
              <div className="qs-pdp__spec-card">
                <span className="qs-pdp__spec-icon" aria-hidden="true">
                  <Package size={18} />
                </span>
                <div>
                  <h3 className="qs-pdp__spec-title">Caja y papel de seda incluidos</h3>
                  <p className="qs-pdp__spec-text">
                    Embalaje reforzado pensado para proteger la caja y el calzado.
                  </p>
                </div>
              </div>

              <div className="qs-pdp__spec-card">
                <span className="qs-pdp__spec-icon" aria-hidden="true">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <h3 className="qs-pdp__spec-title">Cambios de talle (30 días)</h3>
                  <p className="qs-pdp__spec-text">
                    Si necesitás otro número, gestionamos el cambio de forma rápida y simple.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Reseñas de clientes con filtros por estrellas */}
        <section
          id="resenas-clientes"
          className="qs-pdp__section"
          aria-labelledby="pdp-reviews-title"
        >
          <h2 id="pdp-reviews-title" className="qs-pdp__section-title">
            Reseñas de clientes
          </h2>

          <div className="qs-pdp__reviews-top">
            <div className="qs-pdp__score-block">
              <span className="qs-pdp__score-num">{averageRating}</span>
              <div className="qs-pdp__score-meta">
                <span className="qs-pdp__stars" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={16} fill="currentColor" />
                  ))}
                </span>
                <span className="qs-pdp__score-count">
                  Basado en {applicableReviews.length} opiniones verificadas
                </span>
              </div>
            </div>

            <div className="qs-pdp__star-filters" role="group" aria-label="Filtrar por estrellas">
              {[0, 5, 4, 3].map((stars) => (
                <button
                  key={stars}
                  type="button"
                  aria-pressed={starFilter === stars}
                  className={`qs-pdp__star-pill${
                    starFilter === stars ? ' qs-pdp__star-pill--active' : ''
                  }`}
                  onClick={() => setStarFilter(stars)}
                >
                  {stars === 0 ? 'Todas' : `${stars} ★`}
                </button>
              ))}
            </div>
          </div>

          {filteredReviews.length > 0 ? (
            <div className="qs-pdp__reviews-grid">
              {filteredReviews.map((review) => (
                <article key={review.id} className="qs-pdp__review-card">
                  <div className="qs-pdp__review-head">
                    <div>
                      <p className="qs-pdp__review-author">{review.author}</p>
                      <p className="qs-pdp__review-loc">{review.location}</p>
                    </div>
                    <span className="qs-pdp__stars" aria-label={`${review.rating} de 5 estrellas`}>
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star key={idx} size={13} fill="currentColor" aria-hidden="true" />
                      ))}
                    </span>
                  </div>

                  <p className="qs-pdp__review-text">&ldquo;{review.comment}&rdquo;</p>

                  <div className="qs-pdp__review-foot">
                    {review.verified ? (
                      <span className="qs-pdp__verified">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        Compra verificada
                        {review.sizePurchased ? ` · Talle ${review.sizePurchased}` : ''}
                      </span>
                    ) : (
                      <span>Opinión de cliente</span>
                    )}
                    <span>{review.date}</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)' }}>
              No hay reseñas con {starFilter} estrellas todavía.
            </p>
          )}
        </section>

        {/* Carrusel "Productos relacionados" */}
        {relatedProducts.length > 0 && (
          <section className="qs-pdp__section" aria-labelledby="pdp-related-title">
            <div className="qs-pdp__related-header">
              <h2 id="pdp-related-title" className="qs-pdp__section-title" style={{ margin: 0 }}>
                Productos relacionados
              </h2>
              <div className="qs-pdp__carousel-controls">
                <button
                  type="button"
                  className="qs-pdp__carousel-btn"
                  onClick={() => scrollRelated(-1)}
                  aria-label="Ver relacionados anteriores"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="qs-pdp__carousel-btn"
                  onClick={() => scrollRelated(1)}
                  aria-label="Ver más productos relacionados"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="qs-pdp__related-track" ref={relatedRef}>
              {relatedProducts.map((item) => (
                <div key={item.id} className="qs-pdp__related-slide">
                  <ProductCard product={item} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
