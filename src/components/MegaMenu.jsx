import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { buildMegaMenuGroups } from '../api/navigation';
import { useCatalog } from '../context/CatalogContext';
import styles from './MegaMenu.module.css';

export default function MegaMenu({ id, isOpen, onClose }) {
  const { products, portadas } = useCatalog();

  const groups = useMemo(
    () => buildMegaMenuGroups(products, portadas),
    [products, portadas],
  );

  if (!isOpen) return null;

  const zapatillasGroup = groups.find((g) => g.key === 'zapatillas');
  const deportivasGroup = groups.find((g) => g.key === 'deportivas');
  const ninosGroup = groups.find((g) => g.key === 'ninos');
  const ojotasGroup = groups.find((g) => g.key === 'ojotas');
  const outletGroup = groups.find((g) => g.key === 'outlet-destacados');

  return (
    <div id={id} className={styles.megaMenu}>
      <div className={`container ${styles.layout}`}>
        {/* Columna 1: Zapatillas (marcas principales) */}
        {zapatillasGroup && (
          <div className={styles.section}>
            <div className={styles.sectionHeader}>
              <Link
                to={zapatillasGroup.to}
                className={styles.sectionTitle}
                onClick={onClose}
              >
                {zapatillasGroup.title}
              </Link>
              <Link to="/productos" className={styles.promoCta} onClick={onClose}>
                Ver todas
              </Link>
            </div>
            <ul className={styles.brandGrid}>
              {zapatillasGroup.items.map((item) => (
                <li key={item.slug}>
                  <Link to={item.to} className={styles.itemLink} onClick={onClose}>
                    <span>{item.label}</span>
                    {item.count > 0 && <span className={styles.countPill}>{item.count}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Columna 2: Deportivas + Niños */}
        <div className={styles.stackedSections}>
          {deportivasGroup && (
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <Link
                  to={deportivasGroup.to}
                  className={styles.sectionTitle}
                  onClick={onClose}
                >
                  {deportivasGroup.title}
                </Link>
              </div>
              <ul className={styles.list}>
                {deportivasGroup.items.map((item) => (
                  <li key={item.slug}>
                    <Link to={item.to} className={styles.itemLink} onClick={onClose}>
                      <span>{item.label}</span>
                      {item.count > 0 && <span className={styles.countPill}>{item.count}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {ninosGroup && (
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <Link to={ninosGroup.to} className={styles.sectionTitle} onClick={onClose}>
                  {ninosGroup.title}
                </Link>
              </div>
              <ul className={styles.list}>
                {ninosGroup.items.map((item) => (
                  <li key={item.slug}>
                    <Link to={item.to} className={styles.itemLink} onClick={onClose}>
                      <span>{item.label}</span>
                      {item.count > 0 && <span className={styles.countPill}>{item.count}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Columna 3: Ojotas + Outlet / Destacados */}
        <div className={styles.stackedSections}>
          {ojotasGroup && (
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <Link to={ojotasGroup.to} className={styles.sectionTitle} onClick={onClose}>
                  {ojotasGroup.title}
                </Link>
              </div>
              <ul className={styles.list}>
                {ojotasGroup.items.map((item) => (
                  <li key={item.slug}>
                    <Link to={item.to} className={styles.itemLink} onClick={onClose}>
                      <span>{item.label}</span>
                      {item.count > 0 && <span className={styles.countPill}>{item.count}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {outletGroup && (
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <Link to={outletGroup.to} className={styles.sectionTitle} onClick={onClose}>
                  {outletGroup.title}
                </Link>
              </div>
              <ul className={styles.list}>
                {outletGroup.items.map((item) => (
                  <li key={item.slug}>
                    <Link to={item.to} className={styles.itemLink} onClick={onClose}>
                      <span>{item.label}</span>
                      {item.count > 0 && <span className={styles.countPill}>{item.count}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Columna 4: Bloque destacado */}
        <aside className={styles.promoCard}>
          <span className={`badge badge-accent ${styles.promoBadge}`}>
            <Sparkles size={12} aria-hidden="true" />
            Stock Actualizado
          </span>
          <h2 className={styles.promoTitle}>Nuevos ingresos y destacados</h2>
          <p className={styles.promoCopy}>
            Stock sincronizado automáticamente por talle argentino. Explorá las siluetas más
            buscadas y las últimas unidades disponibles.
          </p>
          <div className={styles.promoLinks}>
            <Link to="/categoria/destacados" className={styles.promoCta} onClick={onClose}>
              Destacados de la semana
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link to="/categoria/outlet" className={styles.promoCta} onClick={onClose}>
              Últimas unidades / Outlet
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
