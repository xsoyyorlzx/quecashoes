import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Ruler, X } from 'lucide-react';
import styles from './SizeGuideModal.module.css';

const ADULT_ROWS = [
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

const KIDS_ROWS = [
  { ar: '26', eu: '27', us: '10C', cm: '16.5 cm' },
  { ar: '27', eu: '28', us: '11C', cm: '17.0 cm' },
  { ar: '28', eu: '29', us: '11.5C', cm: '17.8 cm' },
  { ar: '29', eu: '30', us: '12.5C', cm: '18.5 cm' },
  { ar: '30', eu: '31', us: '13C', cm: '19.0 cm' },
  { ar: '31', eu: '32', us: '1Y', cm: '19.8 cm' },
  { ar: '32', eu: '33', us: '1.5Y', cm: '20.5 cm' },
  { ar: '33', eu: '34', us: '2.5Y', cm: '21.2 cm' },
];

function buildProductSpecificRows(product) {
  if (!product) return [];
  const cmMap =
    product.guiaTallesCm && typeof product.guiaTallesCm === 'object' && !Array.isArray(product.guiaTallesCm)
      ? product.guiaTallesCm
      : {};
  const labelMap =
    product.guiaTallesLabel &&
    typeof product.guiaTallesLabel === 'object' &&
    !Array.isArray(product.guiaTallesLabel)
      ? product.guiaTallesLabel
      : {};

  const hasCustomGuide = Object.keys(cmMap).length > 0 || Object.keys(labelMap).length > 0;
  if (!hasCustomGuide) return [];

  const keys = Array.from(
    new Set([
      ...(product.talles || []).map((t) => String(t)),
      ...Object.keys(cmMap),
      ...Object.keys(labelMap),
    ]),
  ).sort((a, b) => Number(a) - Number(b));

  return keys.map((key) => ({
    key,
    label: labelMap[key] || key,
    cm: cmMap[key] != null ? `${Number(cmMap[key]).toFixed(1)} cm` : '—',
    stock: product.stockPorTalle?.[key],
  }));
}

export default function SizeGuideModal({ isOpen, onClose, product = null }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  const productRows = useMemo(() => buildProductSpecificRows(product), [product]);
  const hasProductGuide = productRows.length > 0;

  const [activeTab, setActiveTab] = useState(hasProductGuide ? 'model' : 'adults');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(hasProductGuide ? 'model' : 'adults');
    }
  }, [isOpen, hasProductGuide, product?.id]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without native dialog closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    let pressedOutside = false;

    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event) => {
      pressedOutside = isOutside(event);
    };

    const handlePointerUp = (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      closedby="any"
      onClose={onClose}
    >
      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <span className={styles.iconBox} aria-hidden="true">
            <Ruler size={18} />
          </span>
          <div>
            <h1 id={titleId} className={styles.title}>
              {hasProductGuide && activeTab === 'model'
                ? `Guía de talles · ${product.nombre}`
                : 'Guía de Talles Argentina'}
            </h1>
            <p className={styles.subtitle}>
              Medí tu plantilla en centímetros para elegir el calce exacto sin errores.
            </p>
          </div>
        </div>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Cerrar guía de talles"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.body}>
        {/* Tabs inteligentes: Tabla exacta del modelo (si trae tc/tl) + Adultos 34-45 + Niños 26-33 */}
        <div className={styles.tabs} role="tablist" aria-label="Tipo de tabla de talles">
          {hasProductGuide && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'model'}
              className={`${styles.tabBtn} ${activeTab === 'model' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('model')}
            >
              Tabla de este modelo
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'adults'}
            className={`${styles.tabBtn} ${activeTab === 'adults' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('adults')}
          >
            Adultos (34 al 45)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'kids'}
            className={`${styles.tabBtn} ${activeTab === 'kids' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('kids')}
          >
            Niños (26 al 33)
          </button>
        </div>

        {/* Consejos de medición de plantilla */}
        <div className={styles.tips}>
          <div className={styles.tipCard}>
            <span className={styles.tipStep}>Paso 1 · Medí tu plantilla</span>
            <p className={styles.tipText}>
              Sacá la plantilla de unas zapatillas que te queden cómodas y medila de punta a talón
              con una regla o centímetro.
            </p>
          </div>
          <div className={styles.tipCard}>
            <span className={styles.tipStep}>Paso 2 · O medí tu pie</span>
            <p className={styles.tipText}>
              Apoyá el talón contra una pared sobre una hoja, marcá el dedo más largo y sumá 0.5 cm
              de holgura.
            </p>
          </div>
          <div className={styles.tipCard}>
            <span className={styles.tipStep}>Paso 3 · Primer cambio gratis</span>
            <p className={styles.tipText}>
              Si estás entre dos números, te recomendamos el más grande. ¡El primer cambio de talle
              es sin cargo!
            </p>
          </div>
        </div>

        {/* Tabla dinámica */}
        <div className={styles.tableWrap}>
          {activeTab === 'model' && hasProductGuide && (
            <table className={styles.table}>
              <caption>
                Medidas exactas informadas por el proveedor para {product.nombre}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Talle</th>
                  <th scope="col">Equivalencia / Etiqueta</th>
                  <th scope="col">Plantilla (CM)</th>
                  <th scope="col">Disponibilidad</th>
                </tr>
              </thead>
              <tbody>
                {productRows.map((row) => (
                  <tr key={row.key}>
                    <th scope="row" className={styles.arCell}>
                      AR {row.key}
                    </th>
                    <td>{row.label}</td>
                    <td className={styles.cmCell}>{row.cm}</td>
                    <td>
                      {row.stock === undefined
                        ? 'Disponible'
                        : row.stock <= 0
                          ? 'Sin stock'
                          : row.stock <= 2
                            ? `Últimas (${row.stock})`
                            : 'En stock'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'adults' && (
            <table className={styles.table}>
              <caption>Tabla estándar Adultos · Talles 34 al 45 (CM de plantilla)</caption>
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
                {ADULT_ROWS.map((row) => (
                  <tr key={row.ar}>
                    <th scope="row" className={styles.arCell}>
                      {row.ar}
                    </th>
                    <td>{row.eu}</td>
                    <td>{row.usM}</td>
                    <td>{row.usW}</td>
                    <td className={styles.cmCell}>{row.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'kids' && (
            <table className={styles.table}>
              <caption>Tabla estándar Niños · Talles 26 al 33 (CM de plantilla)</caption>
              <thead>
                <tr>
                  <th scope="col">Talle AR</th>
                  <th scope="col">EU</th>
                  <th scope="col">US Kids</th>
                  <th scope="col">Plantilla (CM)</th>
                </tr>
              </thead>
              <tbody>
                {KIDS_ROWS.map((row) => (
                  <tr key={row.ar}>
                    <th scope="row" className={styles.arCell}>
                      {row.ar}
                    </th>
                    <td>{row.eu}</td>
                    <td>{row.us}</td>
                    <td className={styles.cmCell}>{row.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <p className={styles.note}>
          <strong>Tip QuecaShoes:</strong> Las medidas en centímetros de plantilla son la referencia
          más precisa entre marcas (Nike, Adidas, Vans, New Balance, Converse u ojotas).
        </p>
      </div>
    </dialog>
  );
}
