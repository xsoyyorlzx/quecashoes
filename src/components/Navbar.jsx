import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Menu,
  Ruler,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { buildMegaMenuGroups } from '../api/navigation';
import { formatARS } from '../api/pricing';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import MegaMenu from './MegaMenu';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { products, portadas, searchProducts } = useCatalog();
  const { itemCount, openCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isMegaPinned, setIsMegaPinned] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openMobileGroup, setOpenMobileGroup] = useState('zapatillas');

  const mobileGroups = useMemo(
    () => buildMegaMenuGroups(products, portadas),
    [products, portadas],
  );

  const [query, setQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const searchContainerRef = useRef(null);
  const megaContainerRef = useRef(null);
  const searchInputId = useId();
  const megaMenuId = useId();

  // Close menus on route change
  useEffect(() => {
    setIsMegaOpen(false);
    setIsMegaPinned(false);
    setIsMobileOpen(false);
    setIsSearchOpen(false);
  }, [location.pathname, location.search]);

  // Close predictive search and MegaMenu on outside pointer down or Escape
  useEffect(() => {
    function handleOutsideClick(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
      if (megaContainerRef.current && !megaContainerRef.current.contains(event.target)) {
        setIsMegaOpen(false);
        setIsMegaPinned(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setIsMegaOpen(false);
        setIsMegaPinned(false);
        setIsSearchOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const searchMatches = useMemo(() => searchProducts(query).slice(0, 6), [query, searchProducts]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    if (activeIndex >= 0 && searchMatches[activeIndex]) {
      navigate(`/producto/${searchMatches[activeIndex].id}`);
      setQuery('');
      setIsSearchOpen(false);
      return;
    }
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/productos?q=${encodeURIComponent(trimmed)}`);
      setIsSearchOpen(false);
    } else {
      navigate('/productos');
    }
  }

  function handleSearchKeyDown(event) {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      setIsSearchOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!isSearchOpen || searchMatches.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % searchMatches.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? searchMatches.length - 1 : prev - 1));
    }
  }

  return (
    <header className={styles.wrapper} ref={megaContainerRef}>
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      {/* Sticky Header Bar */}
      <div
        className={styles.headerBar}
        onMouseLeave={() => {
          if (!isMegaPinned) setIsMegaOpen(false);
        }}
      >
        <div className={`container ${styles.headerInner}`}>
          <div className={styles.leftGroup}>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.mobileMenuBtn}`}
              onClick={() => setIsMobileOpen((prev) => !prev)}
              aria-expanded={isMobileOpen}
              aria-label={isMobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            >
              {isMobileOpen ? (
                <X size={20} aria-hidden="true" />
              ) : (
                <Menu size={20} aria-hidden="true" />
              )}
            </button>

            <Link to="/" className={styles.logo} aria-label="QuecaShoes — Ir al inicio">
              <span className={styles.logoMark} aria-hidden="true">
                Q
              </span>
              <span>
                QUECA<span className={styles.logoAccent}>SHOES</span>
              </span>
            </Link>

            <nav className={styles.desktopNav} aria-label="Navegación principal">
              <ul className={styles.navList}>
                <li>
                  <NavLink to="/" end className={styles.navLink}>
                    Inicio
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/productos" className={styles.navLink}>
                    Catálogo
                  </NavLink>
                </li>
                <li
                  onMouseEnter={() => {
                    setIsSearchOpen(false);
                    setIsMegaOpen(true);
                  }}
                >
                  <button
                    type="button"
                    className={`${styles.megaTrigger} ${isMegaOpen ? styles.megaTriggerActive : ''}`}
                    aria-expanded={isMegaOpen}
                    aria-controls={megaMenuId}
                    onClick={() => {
                      if (isMegaOpen && !isMegaPinned) {
                        setIsMegaPinned(true);
                      } else if (isMegaOpen && isMegaPinned) {
                        setIsMegaOpen(false);
                        setIsMegaPinned(false);
                      } else {
                        setIsSearchOpen(false);
                        setIsMegaOpen(true);
                        setIsMegaPinned(true);
                      }
                    }}
                  >
                    Marcas &amp; Categorías
                    <ChevronDown
                      size={15}
                      aria-hidden="true"
                      className={`${styles.chevron} ${isMegaOpen ? styles.chevronOpen : ''}`}
                    />
                  </button>
                </li>
                <li>
                  <NavLink to="/categoria/lanzamientos" className={styles.navLink}>
                    Lanzamientos
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/guia-de-talles" className={styles.navLink}>
                    Guía de Talles
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/preguntas-frecuentes" className={styles.navLink}>
                    FAQ
                  </NavLink>
                </li>
              </ul>
            </nav>
          </div>

          <div className={styles.rightGroup}>
            {/* Predictive Search */}
            <div className={styles.searchContainer} ref={searchContainerRef}>
              <form
                role="search"
                className={styles.searchForm}
                onSubmit={handleSearchSubmit}
              >
                <label htmlFor={searchInputId} className="visually-hidden">
                  Buscar sneakers, marcas o modelos
                </label>
                <Search size={16} className={styles.searchIcon} aria-hidden="true" />
                <input
                  id={searchInputId}
                  type="search"
                  value={query}
                  placeholder="Buscar..."
                  className={styles.searchInput}
                  autoComplete="off"
                  onFocus={() => {
                    setIsMegaOpen(false);
                    setIsMegaPinned(false);
                    setIsSearchOpen(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(-1);
                    setIsSearchOpen(true);
                  }}
                />
                {query && (
                  <button
                    type="button"
                    className={styles.clearSearch}
                    onClick={() => {
                      setQuery('');
                      setActiveIndex(-1);
                    }}
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </form>

              {isSearchOpen && query.trim().length > 0 && (
                <div className={styles.searchDropdown}>
                  <div className={styles.searchDropdownHeader}>
                    <span>Resultados predictivos</span>
                    <span>{searchMatches.length} encontrados</span>
                  </div>

                  {searchMatches.length > 0 ? (
                    <>
                      <ul className={styles.searchResults}>
                        {searchMatches.map((product, idx) => (
                          <li key={product.id}>
                            <Link
                              to={`/producto/${product.id}`}
                              className={`${styles.searchItem} ${
                                idx === activeIndex ? styles.searchItemActive : ''
                              }`}
                              onClick={() => {
                                setIsSearchOpen(false);
                                setQuery('');
                              }}
                            >
                              <img
                                src={product.fotos?.[0] || ''}
                                alt={product.nombre}
                                className={styles.searchThumb}
                              />
                              <div className={styles.searchItemInfo}>
                                <span className={styles.searchItemBrand}>{product.marca}</span>
                                <span className={styles.searchItemName}>{product.nombre}</span>
                                <div className={styles.searchItemPrices}>
                                  <span className={styles.searchTransferPrice}>
                                    {formatARS(product.precioLista)}
                                  </span>
                                </div>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        className={styles.searchViewAll}
                        onClick={handleSearchSubmit}
                      >
                        Ver todos los resultados para &ldquo;{query.trim()}&rdquo;
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <div className={styles.searchEmpty}>
                      No encontramos modelos para <strong>&ldquo;{query.trim()}&rdquo;</strong>.
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.iconBtn} ${styles.cartBtn}`}
                onClick={openCart}
                aria-label={`Abrir carrito (${itemCount} productos)`}
              >
                <ShoppingBag size={18} aria-hidden="true" />
                <span className={styles.cartLabel}>Carrito</span>
                <span className={styles.cartBadge}>{itemCount}</span>
              </button>
            </div>
          </div>
        </div>

        {/* MegaMenu Dropdown */}
        <MegaMenu
          id={megaMenuId}
          isOpen={isMegaOpen}
          onClose={() => {
            setIsMegaOpen(false);
            setIsMegaPinned(false);
          }}
        />

        {/* Mobile Navigation Drawer */}
        {isMobileOpen && (
          <nav className={styles.mobileDrawer} aria-label="Menú móvil">
            <div className="container">
              <ul className={styles.mobileNavList}>
                <li>
                  <NavLink to="/" end className={styles.mobileNavLink}>
                    Inicio
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/productos" className={styles.mobileNavLink}>
                    Ver todo el catálogo
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/categoria/lanzamientos" className={styles.mobileNavLink}>
                    Lanzamientos
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/guia-de-talles" className={styles.mobileNavLink}>
                    <span>Guía de Talles</span>
                    <Ruler size={16} aria-hidden="true" />
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/preguntas-frecuentes" className={styles.mobileNavLink}>
                    Preguntas Frecuentes (FAQ)
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/cambios-y-devoluciones" className={styles.mobileNavLink}>
                    Cambios y Devoluciones
                  </NavLink>
                </li>
              </ul>

              {mobileGroups.map((group) => {
                const isExpanded = openMobileGroup === group.key;
                return (
                  <div key={group.key} className={styles.mobileSubGroup}>
                    <button
                      type="button"
                      className={styles.mobileAccordionTrigger}
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setOpenMobileGroup((prev) => (prev === group.key ? null : group.key))
                      }
                    >
                      <span>{group.title}</span>
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className={`${styles.chevron} ${isExpanded ? styles.chevronOpen : ''}`}
                      />
                    </button>

                    {isExpanded && (
                      <div className={styles.mobileChips}>
                        {group.items.map((item) => (
                          <Link key={item.slug} to={item.to} className={styles.mobileChip}>
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
