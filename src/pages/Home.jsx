import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Package,
  RefreshCw,
} from 'lucide-react';
import { buildVisualCategories, productHasCategory } from '../api/navigation';
import { formatARS } from '../api/pricing';
import { storeSettingsService } from '../api/storeSettingsService';
import { useCatalog } from '../context/CatalogContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import ProductCard from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/Skeletons';
import './Home.css';

function VisualCategoryCard({ category }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(category.fotoUrl && !imgFailed);
  const monogram = String(category.name || 'Q')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Link to={`/categoria/${category.slug}`} className="qs-visual-cat">
      {showImage ? (
        <img
          src={category.fotoUrl}
          alt={category.name}
          loading="lazy"
          className="qs-visual-cat__img"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="qs-visual-cat__fallback" aria-hidden="true">
          {monogram}
        </div>
      )}
      <div className="qs-visual-cat__scrim" aria-hidden="true" />
      <div className="qs-visual-cat__info">
        <h3 className="qs-visual-cat__name">{category.name}</h3>
        <span className="qs-visual-cat__sub">{category.subtitle}</span>
      </div>
    </Link>
  );
}

export default function Home() {
  const { products, allProducts, portadas, loading, syncStatus, isSupplierConfigured } =
    useCatalog();
  const carouselRef = useRef(null);

  useDocumentMeta({
    title: 'Sneakers & Calzado Urbano Argentina',
    description:
      'QuecaShoes — Catálogo de sneakers y calzado urbano con stock real actualizado y talles argentinos.',
    image: products[0]?.fotos?.[0] || Object.values(portadas || {})[0]?.fotoUrl || undefined,
  });

  const visualCategories = useMemo(
    () => buildVisualCategories(portadas, products),
    [portadas, products],
  );

  const destacadosProducts = useMemo(() => {
    const exact = products.filter(
      (p) => productHasCategory(p, 'Destacados') || p.destacadoManual === true,
    );
    return (exact.length > 0 ? exact : products.filter((p) => p.featured)).slice(0, 8);
  }, [products]);

  const lanzamientosDeportivas = useMemo(() => {
    const matched = products.filter(
      (p) =>
        productHasCategory(p, 'Lanzamientos') ||
        productHasCategory(p, 'Deportivas') ||
        productHasCategory(p, 'Running') ||
        productHasCategory(p, 'Básquet'),
    );
    return matched.slice(0, 4);
  }, [products]);

  const outletProducts = useMemo(() => {
    const exact = products.filter((p) => productHasCategory(p, 'Outlet'));
    if (exact.length > 0) return exact.slice(0, 4);

    return products
      .filter((p) =>
        Object.values(p.stockPorTalle || {}).some((qty) => Number(qty) > 0 && Number(qty) <= 2),
      )
      .slice(0, 4);
  }, [products]);

  const heroProduct = destacadosProducts[0] || products[0];

  function scrollCategories(direction) {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: direction * 300,
      behavior: 'smooth',
    });
  }

  const waUrl = storeSettingsService.formatWhatsAppUrl(
    'Hola QuecaShoes! Necesito asesoramiento para elegir mi par.',
  );

  return (
    <div className="qs-home">
      {/* 1. Hero Banner Principal */}
      <section className="qs-home-hero">
        <div className="container qs-home-hero__inner">
          <div className="qs-home-hero__content">

            <h1 className="qs-home-hero__title">
              Tu próximo par <span className="qs-home-hero__accent">empieza acá.</span>
            </h1>

            <p className="qs-home-hero__copy">
              Toda la colección de Nike, Adidas, Vans, New Balance, Puma y Converse en un solo
              lugar. Filtrá por tu talle y recibí asesoramiento personalizado por WhatsApp.
            </p>

            <div className="qs-home-hero__actions">
              <Link to="/productos" className="btn btn-primary">
                Ver catálogo completo
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/categoria/destacados" className="btn btn-secondary">
                Destacados de la semana
              </Link>
            </div>
          </div>

          {heroProduct && (
            <Link to={`/producto/${heroProduct.id}`} className="qs-home-hero__card">
              <div className="qs-home-hero__media">
                <img
                  src={heroProduct.fotos?.[0] || ''}
                  alt={heroProduct.nombre}
                  className="qs-home-hero__img"
                />
              </div>
              <div className="qs-home-hero__card-footer">
                <div>
                  <span className="qs-home-hero__card-brand">{heroProduct.marca}</span>
                  <p className="qs-home-hero__card-name">{heroProduct.nombre}</p>
                </div>
                <div className="qs-home-hero__card-prices">
                  <span className="qs-home-hero__card-transfer">
                    {formatARS(heroProduct.precioLista)}
                  </span>
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* 2. Carrusel / Grid de Categorías Visuales (mayorista_portadas) */}
      <section className="container" aria-labelledby="home-cats-title">
        <div className="qs-home-section__header">
          <div>
            <span className="qs-home-section__eyebrow">Categorías Visuales</span>
            <h2 id="home-cats-title" className="qs-home-section__title">
              Explorá por estilo
            </h2>
          </div>

          <div className="qs-home-section__controls">
            <button
              type="button"
              className="qs-carousel-btn"
              onClick={() => scrollCategories(-1)}
              aria-label="Desplazar categorías a la izquierda"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="qs-carousel-btn"
              onClick={() => scrollCategories(1)}
              aria-label="Desplazar categorías a la derecha"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="qs-visual-cats" ref={carouselRef}>
          {visualCategories.map((cat) => (
            <VisualCategoryCard key={cat.slug} category={cat} />
          ))}
        </div>
      </section>

      {/* 3. Skeleton loaders mientras se carga o sincroniza el catálogo */}
      {(loading || (syncStatus === 'syncing' && products.length === 0)) && (
        <section className="container" aria-label="Cargando catálogo">
          <div className="qs-home-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </section>
      )}

      {/* 3b. Estado real cuando aún no hay productos publicados */}
      {!loading && syncStatus !== 'syncing' && products.length === 0 && (
        <section className="container" aria-live="polite">
          <div
            style={{
              padding: 'var(--space-10) var(--space-6)',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--space-3)',
            }}
          >
            <h2 className="qs-home-section__title">
              {allProducts.length > 0
                ? `${allProducts.length} modelos sincronizados pendientes de publicación`
                : 'Catálogo listo para sincronizar con Supabase'}
            </h2>
            <p
              style={{
                color: 'var(--color-text-secondary)',
                maxInlineSize: '52ch',
                fontSize: 'var(--text-sm)',
              }}
            >
              {allProducts.length > 0
                ? 'Los productos reales del proveedor ya fueron importados. Asigná precios y publicalos desde el Panel Administrador para mostrarlos en la tienda.'
                : isSupplierConfigured
                  ? 'Iniciá la sincronización desde el Panel Administrador para cargar los productos reales y portadas del proveedor.'
                  : 'Configurá VITE_SUPPLIER_SUPABASE_KEY en .env y sincronizá desde el Panel Administrador para poblar la tienda con datos reales.'}
            </p>
            <Link to="/admin" className="btn btn-primary">
              Ir al Panel Administrador
            </Link>
          </div>
        </section>
      )}

      {/* 4. Sección "Destacados de la semana" */}
      {destacadosProducts.length > 0 && (
        <section className="container" aria-labelledby="home-destacados-title">
          <div className="qs-home-section__header">
            <div>
              <span className="qs-home-section__eyebrow">Selección QuecaShoes</span>
              <h2 id="home-destacados-title" className="qs-home-section__title">
                Destacados de la semana
              </h2>
            </div>
            <Link to="/categoria/destacados" className="qs-home-section__link">
              Ver todos los destacados
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="qs-home-grid">
            {destacadosProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Sección "Lanzamientos / Deportivas" */}
      {lanzamientosDeportivas.length > 0 && (
        <section className="container" aria-labelledby="home-deportivas-title">
          <div className="qs-home-section__header">
            <div>
              <span className="qs-home-section__eyebrow">Drops &amp; Performance</span>
              <h2 id="home-deportivas-title" className="qs-home-section__title">
                Lanzamientos / Deportivas
              </h2>
            </div>
            <Link to="/categoria/deportivas" className="qs-home-section__link">
              Ver deportivas
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="qs-home-grid">
            {lanzamientosDeportivas.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Bloque "Últimas unidades / Outlet" */}
      {outletProducts.length > 0 && (
        <section className="qs-home-outlet" aria-labelledby="home-outlet-title">
          <div className="container">
            <div className="qs-home-section__header">
              <div>
                <span className="badge badge-dark qs-home-outlet__badge">Stock limitado</span>
                <h2 id="home-outlet-title" className="qs-home-section__title">
                  Últimas unidades / Outlet
                </h2>
              </div>
              <Link to="/categoria/outlet" className="qs-home-section__link">
                Ver todo el Outlet
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="qs-home-grid">
              {outletProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Franja de confianza antes del footer */}
      <section className="container qs-home-trust" aria-label="Garantía y confianza QuecaShoes">
        <div className="qs-home-trust__grid">
          <div className="qs-home-trust__card">
            <span className="qs-home-trust__icon qs-home-trust__icon--accent" aria-hidden="true">
              <Package size={24} strokeWidth={1.6} />
            </span>
            <h2 className="qs-home-trust__title">Presentación cuidada en caja</h2>
            <p className="qs-home-trust__copy">
              Cada par pasa por control de calidad y se entrega en caja protectora con papel de
              seda.
            </p>
          </div>

          <div className="qs-home-trust__card">
            <span className="qs-home-trust__icon" aria-hidden="true">
              <RefreshCw size={24} strokeWidth={1.6} />
            </span>
            <h2 className="qs-home-trust__title">Cambios de talle simples</h2>
            <p className="qs-home-trust__copy">
              Tenés hasta 30 días para cambiar tu talle fácilmente y guía exacta en centímetros.
            </p>
          </div>

          <div className="qs-home-trust__card">
            <span className="qs-home-trust__icon qs-home-trust__icon--accent" aria-hidden="true">
              <MessageCircle size={24} strokeWidth={1.6} />
            </span>
            <h2 className="qs-home-trust__title">Atención personalizada por WhatsApp</h2>
            <p className="qs-home-trust__copy">
              ¿Dudas con tu talle en centímetros o disponibilidad? Te asesoramos en minutos antes y
              después de comprar.
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="qs-home-trust__cta"
            >
              Chatear ahora
              <ArrowRight size={13} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
