import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { formatARS } from '../api/pricing';
import { useCart } from '../context/CartContext';
import './CartDrawer.css';

export default function CartDrawer() {
  const {
    items,
    isOpen,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    closeCart,
    updateQuantity,
    removeItem,
    itemCount,
    subtotal,
    couponDiscount,
    finalTotal,
    buildWhatsAppOrderUrl,
    submitWebOrder,
  } = useCart();

  const [view, setView] = useState('cart'); // 'cart' | 'checkout' | 'confirmed'
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const [customerForm, setCustomerForm] = useState({
    nombre: '',
    whatsapp: '',
    localidadCp: '',
    direccion: '',
  });
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const dialogRef = useRef(null);
  const titleId = useId();
  const couponId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
      if (view === 'confirmed') {
        setView('cart');
        setConfirmedOrder(null);
      }
    }
  }, [isOpen, view]);

  useEffect(() => {
    const dialog = dialogRef.current;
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
        closeCart();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [closeCart]);

  function handleApplyCoupon(event) {
    event.preventDefault();
    const res = applyCoupon(couponInput);
    if (!res.ok) {
      setCouponError(res.error);
    } else {
      setCouponError('');
      setCouponInput('');
    }
  }

  function handleConfirmWebOrder(event) {
    event.preventDefault();
    const order = submitWebOrder(customerForm);
    setConfirmedOrder(order);
    setCustomerForm({ nombre: '', whatsapp: '', localidadCp: '', direccion: '' });
    setView('confirmed');
  }

  return (
    <dialog
      ref={dialogRef}
      className="qs-cart-drawer"
      aria-labelledby={titleId}
      onClose={closeCart}
    >
      <div className="qs-cart__header">
        <div className="qs-cart__title-group">
          <h1 id={titleId} className="qs-cart__title">
            {view === 'checkout'
              ? 'Confirmar pedido'
              : view === 'confirmed'
                ? '¡Pedido registrado!'
                : 'Tu Carrito'}
          </h1>
          {view === 'cart' && <span className="qs-cart__count-pill">{itemCount}</span>}
        </div>
        <button
          type="button"
          className="qs-cart__close-btn"
          onClick={closeCart}
          aria-label="Cerrar carrito"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {/* VISTA 1: CARRITO */}
      {view === 'cart' && (
        <>
          <div className="qs-cart__body">
            {items.length === 0 ? (
              <div className="qs-cart__empty">
                <span className="qs-cart__empty-icon" aria-hidden="true">
                  <ShoppingBag size={24} />
                </span>
                <h2 className="qs-cart__empty-title">Tu carrito está vacío</h2>
                <p className="qs-cart__empty-copy">
                  Agregá tus pares favoritos y consultá o confirmá tu pedido en segundos.
                </p>
                <Link to="/productos" className="btn btn-primary" onClick={closeCart}>
                  Explorar catálogo
                </Link>
              </div>
            ) : (
              <>
                <ul className="qs-cart__items">
                  {items.map((item) => {
                    const atStockCap = item.quantity >= item.maxStock;
                    return (
                      <li key={item.key} className="qs-cart__item">
                        <img src={item.image} alt={item.name} className="qs-cart__thumb" />
                        <div className="qs-cart__item-info">
                          <div className="qs-cart__item-top">
                            <div>
                              <span className="qs-cart__item-brand">{item.brand}</span>
                              <Link
                                to={`/producto/${item.id}`}
                                className="qs-cart__item-name"
                                onClick={closeCart}
                              >
                                {item.name}
                              </Link>
                              <p className="qs-cart__item-meta">
                                Talle AR {item.sizeLabel || item.sizeAr}
                              </p>
                            </div>
                            <button
                              type="button"
                              className="qs-cart__remove-btn"
                              onClick={() => removeItem(item.key)}
                              aria-label={`Eliminar ${item.name} talle ${item.sizeLabel || item.sizeAr}`}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>

                          <div className="qs-cart__item-bottom">
                            <div className="qs-cart__stepper-wrap">
                              <div className="qs-cart__stepper">
                                <button
                                  type="button"
                                  className="qs-cart__step-btn"
                                  onClick={() => updateQuantity(item.key, item.quantity - 1)}
                                  aria-label={`Disminuir cantidad de ${item.name}`}
                                >
                                  <Minus size={13} aria-hidden="true" />
                                </button>
                                <span className="qs-cart__step-val">{item.quantity}</span>
                                <button
                                  type="button"
                                  className="qs-cart__step-btn"
                                  disabled={atStockCap}
                                  onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                  aria-label={`Aumentar cantidad de ${item.name}`}
                                >
                                  <Plus size={13} aria-hidden="true" />
                                </button>
                              </div>
                              {atStockCap && (
                                <span className="qs-cart__stock-limit">
                                  Máx. {item.maxStock} disp.
                                </span>
                              )}
                            </div>

                            <div className="qs-cart__item-prices">
                              <span className="qs-cart__item-list">
                                {formatARS(item.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Cupón de descuento configurable */}
                <div className="qs-cart__block">
                  <label htmlFor={couponId} className="qs-cart__block-title">
                    Cupón de descuento
                  </label>
                  {appliedCoupon ? (
                    <div className="qs-cart__coupon-applied" role="status">
                      <span
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <Tag size={14} aria-hidden="true" />
                        {appliedCoupon.code} · {appliedCoupon.description}
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        aria-label={`Quitar cupón ${appliedCoupon.code}`}
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <form className="qs-cart__inline-row" onSubmit={handleApplyCoupon}>
                        <input
                          id={couponId}
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value);
                            setCouponError('');
                          }}
                          placeholder="Ingresá tu cupón"
                          className="qs-cart__input"
                        />
                        <button type="submit" className="btn btn-secondary qs-cart__mini-btn">
                          Aplicar
                        </button>
                      </form>
                      {couponError && <p className="qs-cart__feedback-err">{couponError}</p>}
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {items.length > 0 && (
            <div className="qs-cart__footer">
              <div className="qs-cart__totals">
                <div className="qs-cart__total-row">
                  <span>Subtotal</span>
                  <strong>{formatARS(subtotal)}</strong>
                </div>
                {couponDiscount > 0 && (
                  <div className="qs-cart__total-row qs-cart__savings-row">
                    <span>Cupón ({appliedCoupon?.code})</span>
                    <span>-{formatARS(couponDiscount)}</span>
                  </div>
                )}

                <div className="qs-cart__final-row">
                  <span className="qs-cart__final-label">Total</span>
                  <span className="qs-cart__final-amount">{formatARS(finalTotal)}</span>
                </div>
              </div>

              <div className="qs-cart__cta-stack">
                <a
                  href={buildWhatsAppOrderUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn qs-cart__wa-cta"
                >
                  <MessageCircle size={17} aria-hidden="true" />
                  Finalizar pedido por WhatsApp
                </a>

                <button
                  type="button"
                  className="btn btn-primary qs-cart__web-cta"
                  onClick={() => setView('checkout')}
                >
                  Confirmar pedido en la web
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* VISTA 2: FORMULARIO RÁPIDO "CONFIRMAR PEDIDO EN LA WEB" */}
      {view === 'checkout' && (
        <div className="qs-cart__body">
          <button
            type="button"
            className="qs-cart__back-btn"
            onClick={() => setView('cart')}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Volver al carrito
          </button>

          <div className="qs-cart__checkout-summary">
            <strong>
              {itemCount} {itemCount === 1 ? 'par' : 'pares'} · Total: {formatARS(finalTotal)}
            </strong>
          </div>

          <form className="qs-cart__form" onSubmit={handleConfirmWebOrder}>
            <div className="qs-cart__field">
              <label htmlFor="order-name" className="qs-cart__label">
                Nombre y apellido *
              </label>
              <input
                id="order-name"
                type="text"
                required
                autoComplete="name"
                value={customerForm.nombre}
                onChange={(e) => setCustomerForm({ ...customerForm, nombre: e.target.value })}
                placeholder="Ej. Lucas Martínez"
                className="qs-cart__input"
              />
            </div>

            <div className="qs-cart__field">
              <label htmlFor="order-wa" className="qs-cart__label">
                WhatsApp de contacto *
              </label>
              <input
                id="order-wa"
                type="tel"
                required
                autoComplete="tel"
                value={customerForm.whatsapp}
                onChange={(e) => setCustomerForm({ ...customerForm, whatsapp: e.target.value })}
                placeholder="Ej. 11 5555-1234"
                className="qs-cart__input"
              />
            </div>

            <div className="qs-cart__field">
              <label htmlFor="order-loc" className="qs-cart__label">
                Localidad / Código Postal *
              </label>
              <input
                id="order-loc"
                type="text"
                required
                autoComplete="postal-code"
                value={customerForm.localidadCp}
                onChange={(e) =>
                  setCustomerForm({ ...customerForm, localidadCp: e.target.value })
                }
                placeholder="Ej. Palermo, CABA (1414)"
                className="qs-cart__input"
              />
            </div>

            <div className="qs-cart__field">
              <label htmlFor="order-addr" className="qs-cart__label">
                Dirección *
              </label>
              <input
                id="order-addr"
                type="text"
                required
                autoComplete="street-address"
                value={customerForm.direccion}
                onChange={(e) => setCustomerForm({ ...customerForm, direccion: e.target.value })}
                placeholder="Calle, altura, piso / depto"
                className="qs-cart__input"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary qs-cart__web-cta"
              style={{ marginBlockStart: 'var(--space-2)' }}
            >
              Confirmar pedido ({formatARS(finalTotal)})
            </button>
          </form>
        </div>
      )}

      {/* VISTA 3: PEDIDO REGISTRADO */}
      {view === 'confirmed' && confirmedOrder && (
        <div className="qs-cart__body">
          <div className="qs-cart__confirmed" role="status">
            <span className="qs-cart__confirmed-icon" aria-hidden="true">
              <CheckCircle2 size={30} />
            </span>
            <div>
              <h2 className="qs-cart__empty-title">¡Gracias, {confirmedOrder.customer.nombre}!</h2>
              <p className="qs-cart__empty-copy" style={{ marginBlockStart: '0.35rem' }}>
                Registramos tu pedido <strong>#{confirmedOrder.id}</strong>. Nuestro equipo se
                pondrá en contacto por WhatsApp para coordinar.
              </p>
            </div>

            <div className="qs-cart__confirmed-box">
              <span>
                <strong>Orden:</strong> #{confirmedOrder.id}
              </span>
              <span>
                <strong>Dirección:</strong> {confirmedOrder.customer.direccion} ·{' '}
                {confirmedOrder.customer.localidadCp}
              </span>
              <span>
                <strong>Total:</strong> {formatARS(confirmedOrder.finalTotal)}
              </span>
            </div>

            <div className="qs-cart__cta-stack" style={{ inlineSize: '100%' }}>
              <a
                href={buildWhatsAppOrderUrl(confirmedOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn qs-cart__wa-cta"
              >
                <MessageCircle size={17} aria-hidden="true" />
                Enviar pedido por WhatsApp
              </a>
              <button
                type="button"
                className="btn btn-secondary qs-cart__web-cta"
                onClick={closeCart}
              >
                Seguir comprando
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
