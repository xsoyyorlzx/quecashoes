import { useEffect, useMemo, useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { MessageCircle, X } from 'lucide-react';
import { storeSettingsService } from '../api/storeSettingsService';
import { useCatalog } from '../context/CatalogContext';
import styles from './WhatsAppFloat.module.css';

export default function WhatsAppFloat({ activeProductContext = null }) {
  const { pathname } = useLocation();
  const { getProductById } = useCatalog();

  const [showTooltip, setShowTooltip] = useState(true);
  const [settingsVersion, setSettingsVersion] = useState(0);

  useEffect(() => {
    const sync = () => setSettingsVersion((v) => v + 1);
    window.addEventListener('storage', sync);
    window.addEventListener('quecashoes-settings-updated', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('quecashoes-settings-updated', sync);
    };
  }, []);

  const productMatch = matchPath('/producto/:id', pathname);
  const viewedProductId = productMatch?.params?.id || null;
  const viewedProduct = viewedProductId ? getProductById(viewedProductId) : null;

  const { waUrl, tooltipText } = useMemo(() => {
    void settingsVersion;

    if (viewedProduct) {
      const hasSelectedSize =
        activeProductContext &&
        String(activeProductContext.productId) === String(viewedProduct.id) &&
        activeProductContext.sizeLabel;

      const sizeFragment = hasSelectedSize
        ? ` en talle ${activeProductContext.sizeLabel}`
        : '';

      const message = `Hola QuecaShoes! Estoy viendo "${viewedProduct.nombre}" (ID #${viewedProduct.id})${sizeFragment} y tengo una consulta.`;

      return {
        waUrl: storeSettingsService.formatWhatsAppUrl(message),
        tooltipText: hasSelectedSize
          ? `¿Consultás por talle ${activeProductContext.sizeLabel}? Escribinos`
          : '¿Dudas con este modelo o tu talle? Escribinos',
      };
    }

    const generalMessage =
      'Hola QuecaShoes! Tengo una consulta sobre talles y disponibilidad.';
    return {
      waUrl: storeSettingsService.formatWhatsAppUrl(generalMessage),
      tooltipText: '¿Dudas con tu talle? Escribinos',
    };
  }, [viewedProduct, activeProductContext, settingsVersion]);

  // No mostrar en el panel administrador
  if (pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <div className={styles.container}>
      {showTooltip && (
        <div className={styles.tooltip} role="note">
          <span>{tooltipText}</span>
          <button
            type="button"
            className={styles.tooltipClose}
            onClick={() => setShowTooltip(false)}
            aria-label="Ocultar aviso de WhatsApp"
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      )}

      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.floating}
        aria-label={`Consultar por WhatsApp con QuecaShoes — ${tooltipText}`}
      >
        <MessageCircle size={20} aria-hidden="true" />
        <span className={styles.label}>WhatsApp</span>
      </a>
    </div>
  );
}
