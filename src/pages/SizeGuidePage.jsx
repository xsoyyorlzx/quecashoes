import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { storeSettingsService } from '../api/storeSettingsService';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import './Institutional.css';

const ADULT_TABLE = [
  { ar: '34', eu: '35', usM: '4', usW: '5.5', cm: '22.0 cm' },
  { ar: '35', eu: '36', usM: '4.5', usW: '6', cm: '22.5 cm' },
  { ar: '36', eu: '37', usM: '5', usW: '6.5', cm: '23.0 cm' },
  { ar: '37', eu: '38', usM: '5.5', usW: '7', cm: '23.8 cm' },
  { ar: '38', eu: '39', usM: '6.5', usW: '8', cm: '24.5 cm' },
  { ar: '39', eu: '40', usM: '7', usW: '8.5', cm: '25.2 cm' },
  { ar: '40', eu: '41', usM: '8', usW: '9.5', cm: '26.0 cm' },
  { ar: '41', eu: '42', usM: '8.5', usW: '10', cm: '26.5 cm' },
  { ar: '42', eu: '43', usM: '9.5', usW: '11', cm: '27.5 cm' },
  { ar: '43', eu: '44', usM: '10', usW: '11.5', cm: '28.0 cm' },
  { ar: '44', eu: '45', usM: '11', usW: '12.5', cm: '29.0 cm' },
  { ar: '45', eu: '46', usM: '12', usW: '13.5', cm: '30.0 cm' },
];

const KIDS_TABLE = [
  { ar: '26', eu: '27', us: '10C', cm: '16.5 cm' },
  { ar: '27', eu: '28', us: '11C', cm: '17.0 cm' },
  { ar: '28', eu: '29', us: '11.5C', cm: '17.8 cm' },
  { ar: '29', eu: '30', us: '12.5C', cm: '18.5 cm' },
  { ar: '30', eu: '31', us: '13C', cm: '19.0 cm' },
  { ar: '31', eu: '32', us: '1Y', cm: '19.8 cm' },
  { ar: '32', eu: '33', us: '1.5Y', cm: '20.5 cm' },
  { ar: '33', eu: '34', us: '2.5Y', cm: '21.2 cm' },
];

export default function SizeGuidePage() {
  useDocumentMeta({
    title: 'Guía de Talles (Adultos y Niños)',
    description:
      'Medí tu plantilla en centímetros y encontrá tu talle exacto AR, EU y US en Nike, Adidas, Vans, New Balance, Puma y Converse.',
  });
  const waUrl = storeSettingsService.formatWhatsAppUrl(
    'Hola QuecaShoes! Medí mi plantilla en centímetros y necesito ayuda para elegir mi talle.',
  );

  return (
    <div className="container qs-inst">
      <nav aria-label="Ruta de navegación" className="qs-inst__breadcrumbs">
        <Link to="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span>Guía de Talles</span>
      </nav>

      <header className="qs-inst__hero">
        <span className="badge badge-accent">Medición exacta en CM</span>
        <h1 className="qs-inst__title">Guía de Talles · Adultos y Niños</h1>
        <p className="qs-inst__lead">
          La forma más precisa de elegir tu número en cualquier marca (Nike, Adidas, Vans, New
          Balance, Puma, Converse u ojotas) es medir la plantilla en centímetros.
        </p>
      </header>

      {/* Instrucciones ilustradas */}
      <section className="qs-inst__steps" aria-label="Cómo medir tu plantilla paso a paso">
        <article className="qs-inst__step-card">
          <div className="qs-inst__illustration" aria-hidden="true">
            <svg viewBox="0 0 220 110" width="100%" height="100%" fill="none">
              <rect x="20" y="34" width="180" height="42" rx="21" stroke="#5B3329" strokeWidth="2.5" fill="#FAF5F3" />
              <line x1="20" y1="90" x2="200" y2="90" stroke="#E3A494" strokeWidth="2.5" strokeDasharray="4 4" />
              <line x1="20" y1="82" x2="20" y2="98" stroke="#E3A494" strokeWidth="2.5" />
              <line x1="200" y1="82" x2="200" y2="98" stroke="#E3A494" strokeWidth="2.5" />
              <text x="110" y="60" textAnchor="middle" fill="#5B3329" fontSize="13" fontWeight="700" fontFamily="Open Sans, sans-serif">
                PLANTILLA (CM)
              </text>
            </svg>
          </div>
          <div>
            <span className="qs-inst__step-num">Paso 1</span>
            <h2 className="qs-inst__step-title">Medí una plantilla cómoda</h2>
            <p className="qs-inst__step-copy">
              Retirá la plantilla de un par de zapatillas que te quede bien y medila en línea recta
              desde el talón hasta la punta más larga.
            </p>
          </div>
        </article>

        <article className="qs-inst__step-card">
          <div className="qs-inst__illustration" aria-hidden="true">
            <svg viewBox="0 0 220 110" width="100%" height="100%" fill="none">
              <line x1="34" y1="14" x2="34" y2="96" stroke="#5B3329" strokeWidth="3" />
              <path d="M36 74 C60 74, 82 54, 118 54 C150 54, 174 62, 176 74 C178 86, 150 92, 100 92 L36 92 Z" fill="#FAF5F3" stroke="#5B3329" strokeWidth="2.2" />
              <line x1="176" y1="54" x2="176" y2="98" stroke="#E3A494" strokeWidth="2.2" strokeDasharray="3 3" />
              <text x="108" y="34" textAnchor="middle" fill="#5B3329" fontSize="12" fontWeight="700" fontFamily="Open Sans, sans-serif">
                + 0.5 CM HOLGURA
              </text>
            </svg>
          </div>
          <div>
            <span className="qs-inst__step-num">Paso 2</span>
            <h2 className="qs-inst__step-title">Alternativa: medí tu pie</h2>
            <p className="qs-inst__step-copy">
              Apoyá el talón contra la pared sobre una hoja, marcá el dedo más largo y sumá 0.5 cm
              para contemplar el grosor de la media.
            </p>
          </div>
        </article>

        <article className="qs-inst__step-card">
          <div className="qs-inst__illustration" aria-hidden="true">
            <svg viewBox="0 0 220 110" width="100%" height="100%" fill="none">
              <rect x="24" y="20" width="172" height="70" rx="0" stroke="#5B3329" strokeWidth="2" fill="#FAF5F3" />
              <line x1="24" y1="44" x2="196" y2="44" stroke="#E3A494" strokeWidth="2" />
              <line x1="110" y1="20" x2="110" y2="90" stroke="#E3A494" strokeWidth="2" />
              <text x="67" y="36" textAnchor="middle" fill="#7C564C" fontSize="11" fontWeight="700" fontFamily="Open Sans, sans-serif">AR</text>
              <text x="153" y="36" textAnchor="middle" fill="#7C564C" fontSize="11" fontWeight="700" fontFamily="Open Sans, sans-serif">CM</text>
              <text x="67" y="72" textAnchor="middle" fill="#5B3329" fontSize="16" fontWeight="800" fontFamily="Open Sans, sans-serif">40</text>
              <text x="153" y="72" textAnchor="middle" fill="#E3A494" fontSize="16" fontWeight="800" fontFamily="Open Sans, sans-serif">26.0</text>
            </svg>
          </div>
          <div>
            <span className="qs-inst__step-num">Paso 3</span>
            <h2 className="qs-inst__step-title">Buscá tu medida en la tabla</h2>
            <p className="qs-inst__step-copy">
              Ubicá los centímetros obtenidos en las tablas de abajo. Si estás entre dos talles,
              elegí siempre el superior. ¡El primer cambio es gratis!
            </p>
          </div>
        </article>
      </section>

      {/* Tablas Adultos y Niños */}
      <section className="qs-inst__tables" aria-label="Tablas de talles Adultos y Niños">
        <div className="qs-inst__table-card">
          <div className="qs-inst__table-wrap">
            <table className="qs-inst__table">
              <caption>Tabla Adultos · Talles 34 al 45</caption>
              <thead>
                <tr>
                  <th scope="col">Talle AR</th>
                  <th scope="col">EU</th>
                  <th scope="col">US Hombre</th>
                  <th scope="col">US Mujer</th>
                  <th scope="col">Plantilla (CM)</th>
                </tr>
              </thead>
              <tbody>
                {ADULT_TABLE.map((row) => (
                  <tr key={row.ar}>
                    <th scope="row">{row.ar}</th>
                    <td>{row.eu}</td>
                    <td>{row.usM}</td>
                    <td>{row.usW}</td>
                    <td className="qs-inst__cm">{row.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="qs-inst__table-card">
          <div className="qs-inst__table-wrap">
            <table className="qs-inst__table">
              <caption>Tabla Niños · Talles 26 al 33</caption>
              <thead>
                <tr>
                  <th scope="col">Talle AR</th>
                  <th scope="col">EU</th>
                  <th scope="col">US Kids</th>
                  <th scope="col">Plantilla (CM)</th>
                </tr>
              </thead>
              <tbody>
                {KIDS_TABLE.map((row) => (
                  <tr key={row.ar}>
                    <th scope="row">{row.ar}</th>
                    <td>{row.eu}</td>
                    <td>{row.us}</td>
                    <td className="qs-inst__cm">{row.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="qs-inst__cta-banner">
        <div>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 800 }}>
            ¿Seguís dudando entre dos talles?
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-accent-dark)' }}>
            Mandanos la medida de tu plantilla por WhatsApp y te confirmamos el talle exacto para el
            modelo que elegiste.
          </p>
        </div>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-accent"
        >
          <MessageCircle size={17} aria-hidden="true" />
          Consultar por WhatsApp
        </a>
      </div>
    </div>
  );
}
