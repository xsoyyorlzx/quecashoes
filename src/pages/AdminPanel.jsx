import { useEffect, useId, useMemo, useState } from 'react';
import {
  BadgePercent,
  Check,
  CloudOff,
  CloudUpload,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
} from 'lucide-react';
import { ORDER_STATUSES, ordersService } from '../api/ordersService';
import { formatARS } from '../api/pricing';
import { reviewsService } from '../api/reviewsService';
import { storeSettingsService } from '../api/storeSettingsService';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useToast } from '../context/ToastContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import './AdminPanel.css';

const PROMO_BADGE_OPTIONS = [
  { value: '', label: 'Ninguno' },
  { value: '3x2', label: '3x2' },
  { value: 'Nuevo', label: 'Nuevo' },
  { value: 'Últimas', label: 'Últimas' },
];

const ADMIN_PAGE_SIZE = 25;

function formatDateTime(isoString) {
  if (!isoString) return 'Sin sincronizar todavía';
  try {
    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

function ProductInlineRow({ product, onSave }) {
  const [precioLista, setPrecioLista] = useState(
    product.precioLista != null && Number(product.precioLista) > 0
      ? String(product.precioLista)
      : '',
  );
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setPrecioLista(
      product.precioLista != null && Number(product.precioLista) > 0
        ? String(product.precioLista)
        : '',
    );
  }, [product.precioLista]);

  function flashSaved() {
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1400);
  }

  async function commitPrice(nextListaStr = precioLista) {
    const parsedLista = Math.max(0, Number(nextListaStr) || 0);

    await onSave(product.id, {
      precioLista: parsedLista,
    });
    flashSaved();
  }

  const stockEntries = Object.entries(product.stockPorTalle || {}).filter(
    ([, qty]) => Number(qty) > 0,
  );

  return (
    <tr>
      <td>
        <div className="qs-admin-prod-cell">
          {product.fotos?.[0] ? (
            <img src={product.fotos[0]} alt="" className="qs-admin-thumb" loading="lazy" />
          ) : (
            <div className="qs-admin-thumb" aria-hidden="true" />
          )}
          <div>
            <span className="qs-admin-prod-name">{product.nombre}</span>
            <span className="qs-admin-prod-meta">
              ID #{product.id} · {product.marca} · {(product.categorias || []).join(', ')}
            </span>

            {/* Vista rápida de stock real por talle sincronizado del proveedor */}
            <div className="qs-admin-stock-chips" aria-label="Stock real por talle">
              {!product.enStockProveedor ? (
                <span className="badge" style={{ background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}>
                  Sin stock proveedor
                </span>
              ) : stockEntries.length > 0 ? (
                stockEntries.slice(0, 8).map(([talle, qty]) => {
                  const label = product.guiaTallesLabel?.[talle] || talle;
                  const isLow = Number(qty) <= 2;
                  return (
                    <span
                      key={talle}
                      className={`qs-admin-stock-chip${isLow ? ' qs-admin-stock-chip--low' : ''}`}
                      title={`Talle ${label}: ${qty} pares`}
                    >
                      {label}: {qty}
                    </span>
                  );
                })
              ) : (
                <span className="qs-admin-stock-chip">Sin talles</span>
              )}
            </div>
          </div>
        </div>
      </td>

      <td>
        <input
          type="number"
          min="0"
          step="500"
          aria-label={`Precio de ${product.nombre}`}
          value={precioLista}
          placeholder="Sin precio"
          onChange={(e) => setPrecioLista(e.target.value)}
          onBlur={() => commitPrice()}
          className="qs-admin-inline-input"
        />
      </td>

      <td>
        <select
          aria-label={`Badge promocional de ${product.nombre}`}
          value={product.promoBadge || ''}
          onChange={async (e) => {
            await onSave(product.id, { promoBadge: e.target.value || null });
            flashSaved();
          }}
          className="qs-admin-inline-select"
        >
          {PROMO_BADGE_OPTIONS.map((opt) => (
            <option key={opt.label} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </td>

      <td>
        <button
          type="button"
          aria-pressed={Boolean(product.destacadoManual)}
          aria-label={`Marcar ${product.nombre} como destacado`}
          className={`qs-admin-star-btn${
            product.destacadoManual ? ' qs-admin-star-btn--active' : ''
          }`}
          onClick={async () => {
            await onSave(product.id, { destacadoManual: !product.destacadoManual });
            flashSaved();
          }}
        >
          <Star
            size={16}
            fill={product.destacadoManual ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      </td>

      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            role="switch"
            aria-checked={Boolean(product.publicado)}
            aria-label={`Publicar ${product.nombre}`}
            checked={Boolean(product.publicado)}
            onChange={async (e) => {
              await onSave(product.id, { publicado: e.target.checked });
              flashSaved();
            }}
            className="qs-admin-switch"
          />
          {savedFlash && (
            <Check size={15} style={{ color: 'var(--color-accent)' }} aria-label="Guardado" />
          )}
        </div>
      </td>
    </tr>
  );
}

export default function AdminPanel() {
  const { user, isAuthenticated, login, logout } = useAuth();
  const { showToast } = useToast();
  useDocumentMeta({
    title: 'Panel Administrador',
    description: 'Panel de gestión de catálogo, precios masivos y pedidos de QuecaShoes.',
  });
  const {
    products: publicProducts,
    allProducts,
    generadoProveedor,
    ultimaSincronizacion,
    syncLogs,
    syncStatus,
    syncError,
    supplierUrl,
    supplierTargetUrl,
    isSupplierConfigured,
    syncIntervalMinutes,
    syncNow,
    applyBulkPricingRules,
    updateProduct,
    clearCatalog,
  } = useCatalog();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('productos'); // 'productos' | 'reglas' | 'pedidos' | 'tienda'
  const [productFilter, setProductFilter] = useState('all'); // 'all' | 'pending' | 'published' | 'hidden'
  const [searchText, setSearchText] = useState('');
  const [visibleRows, setVisibleRows] = useState(ADMIN_PAGE_SIZE);

  // Configuración global de reglas de precios y tienda
  const [settings, setSettings] = useState(() => storeSettingsService.loadSettings());
  const [newRuleMatch, setNewRuleMatch] = useState('');
  const [newRulePrice, setNewRulePrice] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  // Pedidos, cupones y reseñas
  const [orders, setOrders] = useState(() => ordersService.loadOrders());
  const [orderStatusFilter, setOrderStatusFilter] = useState('Todos');
  const [coupons, setCoupons] = useState(() => ordersService.loadCoupons());
  const [couponForm, setCouponForm] = useState({ code: '', type: 'percent', value: '10' });
  const [reviews, setReviews] = useState(() => reviewsService.loadReviews());
  const [reviewForm, setReviewForm] = useState({
    author: '',
    location: '',
    rating: '5',
    sizePurchased: '40',
    comment: '',
  });

  const emailId = useId();
  const passwordId = useId();
  const searchId = useId();

  useEffect(() => {
    const refreshOrders = () => setOrders(ordersService.loadOrders());
    window.addEventListener('storage', refreshOrders);
    window.addEventListener('quecashoes-orders-updated', refreshOrders);
    return () => {
      window.removeEventListener('storage', refreshOrders);
      window.removeEventListener('quecashoes-orders-updated', refreshOrders);
    };
  }, []);

  const kpis = useMemo(() => {
    const activeSynced = allProducts.filter((p) => p.enStockProveedor === true).length;
    const pendingPrice = allProducts.filter(
      (p) => p.enStockProveedor === true && (!p.precioLista || Number(p.precioLista) <= 0),
    ).length;
    const outOfStock = allProducts.filter((p) => p.enStockProveedor === false).length;
    const newOrders = orders.filter((o) => o.status === 'Nuevo' || o.status === 'Pendiente').length;
    return {
      activeSynced,
      pendingPrice,
      outOfStock,
      totalOrders: orders.length,
      newOrders,
    };
  }, [allProducts, orders]);

  const filteredProducts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return allProducts.filter((item) => {
      const hasPrice = Number(item.precioLista) > 0;
      const isPublished = item.enStockProveedor && item.publicado && hasPrice;

      if (productFilter === 'pending' && !(item.enStockProveedor && !hasPrice)) return false;
      if (productFilter === 'published' && !isPublished) return false;
      if (productFilter === 'hidden' && isPublished) return false;

      if (!q) return true;
      return `${item.id} ${item.nombre} ${item.marca} ${(item.categorias || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allProducts, productFilter, searchText]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'Todos') return orders;
    return orders.filter((o) => {
      const norm = o.status === 'Pendiente' ? 'Nuevo' : o.status === 'Despachado' ? 'Enviado' : o.status;
      return norm === orderStatusFilter;
    });
  }, [orders, orderStatusFilter]);

  function showNotice(message) {
    setFeedbackBanner(message);
    showToast({ title: 'Cambios guardados', message, type: 'success' });
    window.setTimeout(() => setFeedbackBanner(''), 4500);
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    const res = login(email, password);
    if (!res.ok) {
      setAuthError(res.error);
    } else {
      setAuthError('');
    }
  }

  function handleSavePricingRules() {
    const saved = storeSettingsService.saveSettings(settings);
    setSettings(saved);
    showNotice('Reglas de precios guardadas correctamente.');
  }

  async function handleApplyRules(mode) {
    const saved = storeSettingsService.saveSettings(settings);
    setSettings(saved);
    const affected = await applyBulkPricingRules({
      mode,
      pricingRules: saved.pricingRules,
      publishPriced: true,
    });
    showNotice(
      affected > 0
        ? `Reglas aplicadas con éxito a ${affected} ${affected === 1 ? 'modelo' : 'modelos'}.`
        : 'No había modelos que requirieran actualización con ese criterio.',
    );
  }

  function handleAddCategoryRule(event) {
    event.preventDefault();
    if (!newRuleMatch.trim() || !Number(newRulePrice)) return;
    const nextRule = {
      id: `rule-${Date.now().toString(36)}`,
      match: newRuleMatch.trim(),
      price: Number(newRulePrice),
    };
    setSettings((prev) => ({
      ...prev,
      pricingRules: {
        ...prev.pricingRules,
        categoryRules: [...prev.pricingRules.categoryRules, nextRule],
      },
    }));
    setNewRuleMatch('');
    setNewRulePrice('');
  }

  function handleSaveStoreConfig(event) {
    event.preventDefault();
    const saved = storeSettingsService.saveSettings(settings);
    setSettings(saved);
    showNotice('Configuración de tienda guardada y aplicada en vivo.');
  }

  if (!isAuthenticated) {
    return (
      <div className="container qs-admin">
        <div className="qs-admin-login">
          <div className="qs-admin-login__header">
            <span className="badge badge-neutral" style={{ alignSelf: 'flex-start' }}>
              <ShieldCheck size={12} aria-hidden="true" />
              Acceso Protegido
            </span>
            <h1 className="qs-admin-login__title">Panel de Administrador</h1>
            <p className="qs-admin-login__copy">
              Gestioná la sincronización del proveedor, reglas de precios masivas, pedidos web y
              configuración general de QuecaShoes.
            </p>
          </div>

          <form className="qs-admin-form" onSubmit={handleLoginSubmit}>
            <div className="qs-admin-field">
              <label htmlFor={emailId} className="qs-admin-label">
                Email administrador
              </label>
              <input
                id={emailId}
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="qs-admin-input"
                placeholder="Ingresá tu email"
              />
            </div>

            <div className="qs-admin-field">
              <label htmlFor={passwordId} className="qs-admin-label">
                Contraseña
              </label>
              <input
                id={passwordId}
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="qs-admin-input"
                placeholder="••••••••"
              />
            </div>

            {authError && (
              <p className="qs-admin-error" role="alert">
                {authError}
              </p>
            )}

            <button type="submit" className="btn btn-primary">
              Ingresar al panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container qs-admin">
      {/* Header */}
      <div className="qs-admin__topbar">
        <div>
          <h1 className="qs-admin__title">Panel de Control · QuecaShoes</h1>
          <p className="qs-admin__meta">
            Sesión: <strong>{user.name}</strong> ({user.email}) · {publicProducts.length} modelos
            visibles en tienda
          </p>
        </div>

        <div className="qs-admin__top-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={async () => {
              await clearCatalog();
              showNotice('Caché local limpiado. Sincronizá para traer el catálogo actualizado.');
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Limpiar caché
          </button>
          <button type="button" className="btn btn-secondary" onClick={logout}>
            <LogOut size={15} aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* 1. Dashboard Resumen (KPIs) */}
      <section className="qs-admin__kpis" aria-label="Indicadores principales">
        <div className="qs-admin__kpi">
          <div className="qs-admin__kpi-head">
            <span>Modelos activos sincronizados</span>
            <Package size={16} aria-hidden="true" />
          </div>
          <span className="qs-admin__kpi-value qs-admin__kpi-value--accent">
            {kpis.activeSynced}
          </span>
          <span className="qs-admin__kpi-sub">Con stock real en el proveedor</span>
        </div>

        <div className="qs-admin__kpi">
          <div className="qs-admin__kpi-head">
            <span>Pendientes de precio</span>
            <BadgePercent size={16} aria-hidden="true" />
          </div>
          <span
            className={`qs-admin__kpi-value${
              kpis.pendingPrice > 0 ? ' qs-admin__kpi-value--warn' : ''
            }`}
          >
            {kpis.pendingPrice}
          </span>
          <span className="qs-admin__kpi-sub">Ocultos hasta asignar precio</span>
        </div>

        <div className="qs-admin__kpi">
          <div className="qs-admin__kpi-head">
            <span>Modelos sin stock</span>
            <CloudOff size={16} aria-hidden="true" />
          </div>
          <span className="qs-admin__kpi-value">{kpis.outOfStock}</span>
          <span className="qs-admin__kpi-sub">Pausados con precios preservados</span>
        </div>

        <div className="qs-admin__kpi">
          <div className="qs-admin__kpi-head">
            <span>Pedidos recibidos</span>
            <ShoppingBag size={16} aria-hidden="true" />
          </div>
          <span className="qs-admin__kpi-value">{kpis.totalOrders}</span>
          <span className="qs-admin__kpi-sub">
            {kpis.newOrders} {kpis.newOrders === 1 ? 'pedido nuevo' : 'pedidos nuevos'}
          </span>
        </div>
      </section>

      {/* Sync Engine Card + Progress Bar + Log de Novedades */}
      <section className="qs-admin-sync" aria-label="Sincronización con proveedor Supabase">
        <div className="qs-admin-sync__top">
          <div className="qs-admin-sync__info">
            <div className="qs-admin-sync__title-row">
              <h2 className="qs-admin-sync__title">Sincronización con Proveedor (Supabase)</h2>
              {isSupplierConfigured ? (
                <span className="badge badge-accent">
                  <CloudUpload size={12} aria-hidden="true" />
                  Conectado
                </span>
              ) : (
                <span className="badge badge-neutral">
                  <CloudOff size={12} aria-hidden="true" />
                  Configurar VITE_SUPPLIER_SUPABASE_KEY en .env
                </span>
              )}
            </div>
            <p className="qs-admin-sync__sub">
              <strong>Última sincronización:</strong> {formatDateTime(ultimaSincronizacion)} ·{' '}
              <strong>Catálogo proveedor:</strong> {generadoProveedor || '—'} · Automática cada{' '}
              {syncIntervalMinutes} min · Endpoint: <code>{supplierUrl}</code> ({supplierTargetUrl})
            </p>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={syncStatus === 'syncing'}
            onClick={() => syncNow()}
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className={syncStatus === 'syncing' ? 'qs-spin' : undefined}
            />
            {syncStatus === 'syncing' ? 'Sincronizando...' : 'Sincronizar catálogo ahora'}
          </button>
        </div>

        {/* Barra de progreso */}
        {(syncStatus === 'syncing' || syncStatus === 'success') && (
          <div className="qs-admin-sync__progress" role="progressbar" aria-label="Progreso de sincronización">
            <div
              className={`qs-admin-sync__progress-bar${
                syncStatus === 'syncing' ? ' qs-admin-sync__progress-bar--indeterminate' : ''
              }`}
              style={{ width: syncStatus === 'success' ? '100%' : undefined }}
            />
          </div>
        )}

        {syncError && (
          <p className="qs-admin-error" role="alert">
            {syncError}
          </p>
        )}

        {/* Log de novedades */}
        <div className="qs-admin-sync__log">
          <span className="qs-admin-sync__log-title">Log de novedades de sincronización</span>
          {syncLogs.length === 0 ? (
            <p className="qs-admin-sync__sub">
              Todavía no se ejecutó ninguna sincronización en esta sesión. Presioná{' '}
              <strong>&ldquo;Sincronizar catálogo ahora&rdquo;</strong> para importar los modelos
              reales del proveedor.
            </p>
          ) : (
            <ul className="qs-admin-sync__log-list">
              {syncLogs.slice(0, 5).map((entry) => (
                <li key={entry.id} className="qs-admin-sync__log-item">
                  <span>
                    <strong>{formatDateTime(entry.syncedAt)}</strong>
                    {entry.generadoProveedor ? ` (Proveedor ${entry.generadoProveedor})` : ''}
                  </span>
                  <span>
                    +{entry.added} modelos nuevos · {entry.sizesUpdated ?? entry.updated} talles
                    actualizados · {entry.markedOutOfStock} pausados · {entry.coversCount} portadas
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {feedbackBanner && (
        <div className="qs-admin-success" role="status" style={{ marginBlockEnd: 'var(--space-5)' }}>
          {feedbackBanner}
        </div>
      )}

      {/* Navegación por pestañas */}
      <div className="qs-admin__tabs" role="tablist" aria-label="Secciones del panel administrador">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'productos'}
          className={`qs-admin__tab${activeTab === 'productos' ? ' qs-admin__tab--active' : ''}`}
          onClick={() => setActiveTab('productos')}
        >
          <Package size={16} aria-hidden="true" />
          Productos
          <span className="qs-admin__tab-count">{allProducts.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'reglas'}
          className={`qs-admin__tab${activeTab === 'reglas' ? ' qs-admin__tab--active' : ''}`}
          onClick={() => setActiveTab('reglas')}
        >
          <BadgePercent size={16} aria-hidden="true" />
          Reglas de Precios
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pedidos'}
          className={`qs-admin__tab${activeTab === 'pedidos' ? ' qs-admin__tab--active' : ''}`}
          onClick={() => setActiveTab('pedidos')}
        >
          <ShoppingBag size={16} aria-hidden="true" />
          Pedidos
          <span className="qs-admin__tab-count">{orders.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tienda'}
          className={`qs-admin__tab${activeTab === 'tienda' ? ' qs-admin__tab--active' : ''}`}
          onClick={() => setActiveTab('tienda')}
        >
          <Settings size={16} aria-hidden="true" />
          Configuración de Tienda
        </button>
      </div>

      {/* =========================================================
          TAB 1: TABLA EDITABLE INLINE DE PRODUCTOS
          ========================================================= */}
      {activeTab === 'productos' && (
        <section aria-label="Tabla editable de productos">
          <div className="qs-admin-toolbar">
            <div className="qs-admin-filter-pills" role="group" aria-label="Filtrar productos">
              {[
                { key: 'all', label: `Todos (${allProducts.length})` },
                { key: 'pending', label: `Pendientes de precio (${kpis.pendingPrice})` },
                { key: 'published', label: `Publicados (${publicProducts.length})` },
                {
                  key: 'hidden',
                  label: `Ocultos (${Math.max(0, allProducts.length - publicProducts.length)})`,
                },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`qs-admin-pill${
                    productFilter === tab.key ? ' qs-admin-pill--active' : ''
                  }`}
                  onClick={() => {
                    setProductFilter(tab.key);
                    setVisibleRows(ADMIN_PAGE_SIZE);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ inlineSize: 'min(290px, 100%)' }}>
              <label htmlFor={searchId} className="visually-hidden">
                Buscar productos
              </label>
              <input
                id={searchId}
                type="search"
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setVisibleRows(ADMIN_PAGE_SIZE);
                }}
                placeholder="Buscar modelo, ID o marca..."
                className="qs-admin-input"
              />
            </div>
          </div>

          <div className="qs-admin-table-wrap">
            {filteredProducts.length === 0 ? (
              <div style={{ padding: 'var(--space-10)', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                {allProducts.length === 0
                  ? 'Aún no hay productos sincronizados. Presioná "Sincronizar catálogo ahora" arriba para cargar los modelos reales de Supabase.'
                  : 'No hay productos que coincidan con este filtro.'}
              </div>
            ) : (
              <table className="qs-admin-table">
                <thead>
                  <tr>
                    <th scope="col">Modelo y stock por talle (AR)</th>
                    <th scope="col">Precio</th>
                    <th scope="col">Badge promo</th>
                    <th scope="col">Destacado</th>
                    <th scope="col">Publicado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.slice(0, visibleRows).map((product) => (
                    <ProductInlineRow
                      key={product.id}
                      product={product}
                      onSave={async (prodId, updates) => {
                        await updateProduct(prodId, updates);
                        showToast({
                          title: 'Producto actualizado',
                          message: `Se guardaron los cambios en #${prodId}.`,
                          type: 'success',
                        });
                      }}
                    />
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {filteredProducts.length > visibleRows && (
            <div style={{ textAlign: 'center', marginBlockStart: 'var(--space-5)' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setVisibleRows((prev) => prev + ADMIN_PAGE_SIZE)}
              >
                Mostrar más modelos ({filteredProducts.length - visibleRows} restantes)
              </button>
            </div>
          )}
        </section>
      )}

      {/* =========================================================
          TAB 2: REGLAS DE PRECIOS MASIVAS (AUTOMATIZACIÓN)
          ========================================================= */}
      {activeTab === 'reglas' && (
        <section className="qs-admin-grid-2" aria-label="Reglas de precios masivas">
          <div className="qs-admin-card">
            <div>
              <h2 className="qs-admin-card__title">Precios base por Categoría / Marca</h2>
              <p className="qs-admin-card__copy">
                Definí precios de lista por categoría o marca. Cuando llega un modelo nuevo del
                proveedor, el sistema busca coincidencia en orden y si no coincide usa el precio de
                &ldquo;Resto&rdquo;.
              </p>
            </div>

            <div className="qs-admin-form">
              {settings.pricingRules.categoryRules.map((rule) => (
                <div key={rule.id} className="qs-admin-rule-row">
                  <input
                    type="text"
                    aria-label="Categoría o marca"
                    value={rule.match}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        pricingRules: {
                          ...prev.pricingRules,
                          categoryRules: prev.pricingRules.categoryRules.map((r) =>
                            r.id === rule.id ? { ...r, match: e.target.value } : r,
                          ),
                        },
                      }))
                    }
                    className="qs-admin-input"
                  />
                  <input
                    type="number"
                    min="1000"
                    step="500"
                    aria-label={`Precio base para ${rule.match}`}
                    value={rule.price}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        pricingRules: {
                          ...prev.pricingRules,
                          categoryRules: prev.pricingRules.categoryRules.map((r) =>
                            r.id === rule.id ? { ...r, price: Number(e.target.value) } : r,
                          ),
                        },
                      }))
                    }
                    className="qs-admin-input"
                  />
                  <button
                    type="button"
                    className="qs-admin-icon-btn qs-admin-icon-btn--danger"
                    aria-label={`Eliminar regla ${rule.match}`}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        pricingRules: {
                          ...prev.pricingRules,
                          categoryRules: prev.pricingRules.categoryRules.filter(
                            (r) => r.id !== rule.id,
                          ),
                        },
                      }))
                    }
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}

              {/* Precio base Resto */}
              <div className="qs-admin-rule-row">
                <strong style={{ fontSize: 'var(--text-sm)', paddingInline: '0.4rem' }}>
                  Resto del catálogo (por defecto)
                </strong>
                <input
                  type="number"
                  min="1000"
                  step="500"
                  aria-label="Precio por defecto para el resto del catálogo"
                  value={settings.pricingRules.defaultPrice}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      pricingRules: {
                        ...prev.pricingRules,
                        defaultPrice: Number(e.target.value),
                      },
                    }))
                  }
                  className="qs-admin-input"
                />
                <span style={{ inlineSize: 32 }} />
              </div>

              {/* Agregar nueva regla */}
              <form className="qs-admin-rule-row" onSubmit={handleAddCategoryRule}>
                <input
                  type="text"
                  placeholder="Nueva categoría o marca (ej. Nike)"
                  value={newRuleMatch}
                  onChange={(e) => setNewRuleMatch(e.target.value)}
                  className="qs-admin-input"
                />
                <input
                  type="number"
                  min="1000"
                  step="500"
                  placeholder="Precio $"
                  value={newRulePrice}
                  onChange={(e) => setNewRulePrice(e.target.value)}
                  className="qs-admin-input"
                />
                <button type="submit" className="btn btn-secondary" style={{ minBlockSize: 38 }}>
                  <Plus size={15} aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>

          <div className="qs-admin-card">
            <div>
              <h2 className="qs-admin-card__title">Automatización de Precios</h2>
              <p className="qs-admin-card__copy">
                Configurá la asignación automática de precios en cada sincronización con el catálogo
                del proveedor.
              </p>
            </div>

            <label htmlFor="rule-auto-new" className="qs-admin-switch-row">
              <div>
                <strong style={{ display: 'block', fontSize: 'var(--text-sm)' }}>
                  Aplicar regla automáticamente a modelos nuevos
                </strong>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                  Asigna el precio base configurado y publica automáticamente cada modelo nuevo
                  traído del proveedor.
                </span>
              </div>
              <input
                id="rule-auto-new"
                type="checkbox"
                role="switch"
                aria-checked={Boolean(settings.pricingRules.autoApplyToNew)}
                checked={Boolean(settings.pricingRules.autoApplyToNew)}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    pricingRules: {
                      ...prev.pricingRules,
                      autoApplyToNew: e.target.checked,
                    },
                  }))
                }
                className="qs-admin-switch"
              />
            </label>

            <div className="qs-admin-form">
              <button type="button" className="btn btn-primary" onClick={handleSavePricingRules}>
                Guardar reglas de precios
              </button>
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => handleApplyRules('pending')}
              >
                Aplicar ahora a modelos pendientes de precio ({kpis.pendingPrice})
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleApplyRules('all')}
              >
                Recalcular precios de todo el catálogo ({allProducts.length})
              </button>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================
          TAB 3: GESTIÓN DE PEDIDOS RECIBIDOS
          ========================================================= */}
      {activeTab === 'pedidos' && (
        <section aria-label="Gestión de pedidos recibidos">
          <div className="qs-admin-toolbar">
            <div className="qs-admin-filter-pills" role="group" aria-label="Filtrar pedidos por estado">
              {['Todos', ...ORDER_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`qs-admin-pill${
                    orderStatusFilter === st ? ' qs-admin-pill--active' : ''
                  }`}
                  onClick={() => setOrderStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="qs-admin-table-wrap">
            {filteredOrders.length === 0 ? (
              <div style={{ padding: 'var(--space-10)', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                No hay pedidos registrados en este estado todavía.
              </div>
            ) : (
              <table className="qs-admin-table">
                <thead>
                  <tr>
                    <th scope="col">Pedido</th>
                    <th scope="col">Cliente y dirección</th>
                    <th scope="col">Detalle de pares</th>
                    <th scope="col">Total</th>
                    <th scope="col">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => {
                    const normalizedStatus =
                      order.status === 'Pendiente'
                        ? 'Nuevo'
                        : order.status === 'Despachado'
                          ? 'Enviado'
                          : order.status;
                    const waDigits = String(order.customer?.whatsapp || '').replace(/[^\d]/g, '');

                    return (
                      <tr key={order.id}>
                        <td>
                          <span className="qs-admin-prod-name">#{order.id}</span>
                          <span className="qs-admin-prod-meta">
                            {formatDateTime(order.createdAt)}
                          </span>
                        </td>
                        <td>
                          <span className="qs-admin-prod-name">{order.customer?.nombre}</span>
                          <span className="qs-admin-prod-meta">
                            {order.customer?.direccion} · {order.customer?.localidadCp}
                          </span>
                          {waDigits && (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: 'var(--color-accent)',
                                marginBlockStart: '0.2rem',
                              }}
                            >
                              <MessageCircle size={12} aria-hidden="true" />
                              WA: {order.customer?.whatsapp}
                            </a>
                          )}
                        </td>
                        <td>
                          {(order.items || []).map((it) => (
                            <div key={it.key} className="qs-admin-prod-meta">
                              {it.name} · T.{it.sizeLabel || it.sizeAr} ×{it.quantity}
                            </div>
                          ))}
                        </td>
                        <td>
                          <span
                            className="qs-admin-prod-name"
                            style={{ color: 'var(--color-accent)' }}
                          >
                            {formatARS(order.finalTotal)}
                          </span>
                          {order.couponCode && (
                            <span className="qs-admin-prod-meta">Cupón {order.couponCode}</span>
                          )}
                        </td>
                        <td>
                          <select
                            aria-label={`Cambiar estado del pedido ${order.id}`}
                            value={normalizedStatus}
                            onChange={(e) =>
                              setOrders(ordersService.updateOrderStatus(order.id, e.target.value))
                            }
                            className="qs-admin-inline-select"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* =========================================================
          TAB 4: CONFIGURACIÓN DE TIENDA, CUPONES Y RESEÑAS
          ========================================================= */}
      {activeTab === 'tienda' && (
        <section className="qs-admin-form" aria-label="Configuración general de la tienda">
          <form className="qs-admin-card" onSubmit={handleSaveStoreConfig}>
            <div>
              <h2 className="qs-admin-card__title">Canal comercial de WhatsApp</h2>
              <p className="qs-admin-card__copy">
                Este número impacta automáticamente en el carrito, fichas de producto y botón
                flotante de WhatsApp de toda la tienda.
              </p>
            </div>

            <div className="qs-admin-field" style={{ maxInlineSize: 420 }}>
              <label htmlFor="cfg-wa" className="qs-admin-label">
                Número de WhatsApp comercial (con código de país)
              </label>
              <input
                id="cfg-wa"
                type="text"
                required
                value={settings.store.whatsappNumber}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    store: { ...prev.store, whatsappNumber: e.target.value },
                  }))
                }
                placeholder="+54 9 2281 35-2836"
                className="qs-admin-input"
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary">
                Guardar configuración de tienda
              </button>
            </div>
          </form>

          {/* Cupones y Reseñas configurables */}
          <div className="qs-admin-grid-2">
            <div className="qs-admin-card">
              <h2 className="qs-admin-card__title">Cupones de descuento ({coupons.length})</h2>
              <form
                className="qs-admin-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!couponForm.code.trim()) return;
                  setCoupons(ordersService.addCoupon(couponForm));
                  setCouponForm({ code: '', type: 'percent', value: '10' });
                  showNotice('Cupón agregado correctamente.');
                }}
              >
                <div className="qs-admin-grid-3">
                  <input
                    type="text"
                    required
                    placeholder="Código (ej. QUECA15)"
                    value={couponForm.code}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                    }
                    className="qs-admin-input"
                  />
                  <select
                    value={couponForm.type}
                    onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })}
                    className="qs-admin-select"
                  >
                    <option value="percent">% OFF</option>
                    <option value="fixed">$ Fijo</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    required
                    value={couponForm.value}
                    onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
                    className="qs-admin-input"
                  />
                </div>
                <button type="submit" className="btn btn-secondary">
                  <Plus size={15} aria-hidden="true" />
                  Agregar cupón
                </button>
              </form>

              <div className="qs-admin-table-wrap">
                <table className="qs-admin-table">
                  <tbody>
                    {coupons.map((cpn) => (
                      <tr key={cpn.code}>
                        <td>
                          <strong>{cpn.code}</strong>
                        </td>
                        <td>{cpn.description}</td>
                        <td style={{ textAlign: 'end' }}>
                          <button
                            type="button"
                            className="qs-admin-icon-btn qs-admin-icon-btn--danger"
                            onClick={() => setCoupons(ordersService.deleteCoupon(cpn.code))}
                            aria-label={`Eliminar cupón ${cpn.code}`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="qs-admin-card">
              <h2 className="qs-admin-card__title">Reseñas verificadas ({reviews.length})</h2>
              <form
                className="qs-admin-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!reviewForm.author.trim() || !reviewForm.comment.trim()) return;
                  const next = reviewsService.addReview({ ...reviewForm, verified: true });
                  setReviews(next);
                  window.dispatchEvent(new Event('quecashoes-reviews-updated'));
                  setReviewForm({
                    author: '',
                    location: '',
                    rating: '5',
                    sizePurchased: '40',
                    comment: '',
                  });
                  showNotice('Reseña verificada publicada.');
                }}
              >
                <div className="qs-admin-grid-2">
                  <input
                    type="text"
                    required
                    placeholder="Cliente (ej. Julián M.)"
                    value={reviewForm.author}
                    onChange={(e) => setReviewForm({ ...reviewForm, author: e.target.value })}
                    className="qs-admin-input"
                  />
                  <input
                    type="text"
                    placeholder="Localidad (ej. CABA)"
                    value={reviewForm.location}
                    onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                    className="qs-admin-input"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="Comentario del cliente..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="qs-admin-textarea"
                />
                <button type="submit" className="btn btn-secondary">
                  <Plus size={15} aria-hidden="true" />
                  Agregar reseña
                </button>
              </form>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
