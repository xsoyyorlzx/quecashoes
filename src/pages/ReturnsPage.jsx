import { Link } from 'react-router-dom';
import { PackageCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import './Institutional.css';

export default function ReturnsPage({ onOpenWithdrawal }) {
  useDocumentMeta({
    title: 'Política de Cambios y Devoluciones',
    description:
      'Primer cambio de talle sin cargo dentro de los 30 días y Botón de Arrepentimiento conforme a la Ley 24.240 en QuecaShoes.',
  });
  return (
    <div className="container qs-inst">
      <nav aria-label="Ruta de navegación" className="qs-inst__breadcrumbs">
        <Link to="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span>Cambios y Devoluciones</span>
      </nav>

      <header className="qs-inst__hero">
        <span className="badge badge-accent">Compra Protegida</span>
        <h1 className="qs-inst__title">Política de Cambios y Devoluciones</h1>
        <p className="qs-inst__lead">
          Queremos que disfrutes tu par desde el primer paso. Por eso ofrecemos cambios ágiles sin
          vueltas y cumplimiento estricto de la normativa argentina de Defensa del Consumidor.
        </p>
      </header>

      <section className="qs-policy-grid" aria-label="Condiciones principales">
        <article className="qs-policy-card">
          <span className="qs-policy-icon" aria-hidden="true">
            <RefreshCw size={20} />
          </span>
          <h2 className="qs-policy-title">30 días para cambios de talle</h2>
          <p className="qs-policy-copy">
            Podés cambiar tu par por otro número o modelo dentro de los 30 días corridos desde la
            entrega. El primer cambio de talle es bonificado sin costos ocultos.
          </p>
        </article>

        <article className="qs-policy-card">
          <span className="qs-policy-icon" aria-hidden="true">
            <PackageCheck size={20} />
          </span>
          <h2 className="qs-policy-title">Condiciones del producto</h2>
          <p className="qs-policy-copy">
            El calzado debe encontrarse sin uso (te sugerimos probártelo sobre una superficie limpia
            en interiores), con etiquetas, papel de seda y su caja en buen estado.
          </p>
        </article>

        <article className="qs-policy-card">
          <span className="qs-policy-icon" aria-hidden="true">
            <ShieldAlert size={20} />
          </span>
          <h2 className="qs-policy-title">Derecho de arrepentimiento (10 días)</h2>
          <p className="qs-policy-copy">
            Conforme a la Ley 24.240 y Resolución 424/2020, podés revocar tu compra online dentro de
            los 10 días corridos desde la recepción y recibir el reintegro íntegro de tu compra.
          </p>
        </article>
      </section>

      {/* Botón de Arrepentimiento */}
      <section className="qs-arrepentimiento-box" aria-labelledby="arrepentimiento-heading">
        <div className="qs-arrepentimiento-box__text">
          <span className="badge badge-neutral" style={{ alignSelf: 'flex-start' }}>
            Resolución 424/2020 · Defensa del Consumidor Argentina
          </span>
          <h2 id="arrepentimiento-heading" style={{ fontSize: 'var(--text-2xl)', fontWeight: 800 }}>
            Botón de Arrepentimiento
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
            Si compraste en QuecaShoes en los últimos 10 días corridos y querés cancelar o devolver
            tu pedido, iniciá la solicitud en un paso y te emitimos tu código de trámite al instante
            (respuesta dentro de las 24 hs hábiles).
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={onOpenWithdrawal}>
          Solicitar arrepentimiento de compra
        </button>
      </section>
    </div>
  );
}
