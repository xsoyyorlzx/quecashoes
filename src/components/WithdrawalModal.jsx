import { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import './WithdrawalModal.css';

const WITHDRAWALS_STORAGE_KEY = 'quecashoes_withdrawals_v1';

export default function WithdrawalModal({ isOpen, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  const [form, setForm] = useState({
    orderNumber: '',
    fullName: '',
    contact: '',
    reason: '',
  });
  const [ticketCode, setTicketCode] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
      if (ticketCode) {
        setTicketCode(null);
      }
    }
  }, [isOpen, ticketCode]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    const code = `ARR-${Date.now().toString().slice(-6)}`;
    const record = {
      code,
      ...form,
      createdAt: new Date().toISOString(),
    };

    try {
      const raw = window.localStorage.getItem(WITHDRAWALS_STORAGE_KEY);
      const prev = raw ? JSON.parse(raw) : [];
      window.localStorage.setItem(
        WITHDRAWALS_STORAGE_KEY,
        JSON.stringify([record, ...(Array.isArray(prev) ? prev : [])]),
      );
    } catch {
      // Ignore storage restrictions.
    }

    setTicketCode(code);
    setForm({ orderNumber: '', fullName: '', contact: '', reason: '' });
  }

  return (
    <dialog
      ref={dialogRef}
      className="qs-withdrawal"
      aria-labelledby={titleId}
      closedby="any"
      onClose={onClose}
    >
      <div className="qs-withdrawal__header">
        <h1 id={titleId} className="qs-withdrawal__title">
          Botón de Arrepentimiento
        </h1>
        <button
          type="button"
          className="qs-withdrawal__close"
          onClick={onClose}
          aria-label="Cerrar botón de arrepentimiento"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="qs-withdrawal__body">
        {ticketCode ? (
          <div className="qs-withdrawal__done" role="status">
            <CheckCircle2 size={42} style={{ color: 'var(--color-accent)' }} aria-hidden="true" />
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 800 }}>
              Solicitud de arrepentimiento registrada
            </h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
              Guardá tu código de identificación de trámite. Te responderemos dentro de las próximas
              24 horas hábiles para coordinar la devolución sin costo.
            </p>
            <span className="qs-withdrawal__code">{ticketCode}</span>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Entendido
            </button>
          </div>
        ) : (
          <>
            <p className="qs-withdrawal__legal">
              En cumplimiento con la <strong>Ley 24.240</strong> y la{' '}
              <strong>Resolución 424/2020</strong> de la Secretaría de Comercio Interior de la
              República Argentina, tenés derecho a revocar la aceptación de tu compra dentro de los{' '}
              <strong>10 días corridos</strong> desde la entrega o celebración del contrato.
            </p>

            <form className="qs-withdrawal__form" onSubmit={handleSubmit}>
              <div className="qs-withdrawal__field">
                <label htmlFor="arr-order" className="qs-withdrawal__label">
                  Número de pedido *
                </label>
                <input
                  id="arr-order"
                  type="text"
                  required
                  value={form.orderNumber}
                  onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                  placeholder="Ej. QS-095805"
                  className="qs-withdrawal__input"
                />
              </div>

              <div className="qs-withdrawal__field">
                <label htmlFor="arr-name" className="qs-withdrawal__label">
                  Nombre y apellido del titular *
                </label>
                <input
                  id="arr-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Ej. Sofía Rodríguez"
                  className="qs-withdrawal__input"
                />
              </div>

              <div className="qs-withdrawal__field">
                <label htmlFor="arr-contact" className="qs-withdrawal__label">
                  Email o WhatsApp de contacto *
                </label>
                <input
                  id="arr-contact"
                  type="text"
                  required
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  placeholder="tu@email.com o 11 5555-1234"
                  className="qs-withdrawal__input"
                />
              </div>

              <div className="qs-withdrawal__field">
                <label htmlFor="arr-reason" className="qs-withdrawal__label">
                  Comentarios (opcional)
                </label>
                <textarea
                  id="arr-reason"
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Podés indicar si preferís cambio o devolución total"
                  className="qs-withdrawal__input"
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ inlineSize: '100%' }}>
                Confirmar solicitud de arrepentimiento
              </button>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
