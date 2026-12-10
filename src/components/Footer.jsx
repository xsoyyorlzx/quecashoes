import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { storeSettingsService } from '../api/storeSettingsService';
import styles from './Footer.module.css';

export default function Footer({ onOpenWithdrawal }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [storeConfig, setStoreConfig] = useState(() => storeSettingsService.loadSettings().store);
  const emailId = useId();

  useEffect(() => {
    const sync = () => setStoreConfig(storeSettingsService.loadSettings().store);
    window.addEventListener('storage', sync);
    window.addEventListener('quecashoes-settings-updated', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('quecashoes-settings-updated', sync);
    };
  }, []);

  function handleSubscribe(event) {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  }

  const waUrl = storeSettingsService.formatWhatsAppUrl(
    'Hola QuecaShoes! Quiero realizar una consulta comercial.',
  );

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.topGrid}>
          {/* Columna 1: Marca, Contacto y Redes Sociales */}
          <div className={styles.brandCol}>
            <Link to="/" className={styles.logo}>
              <span className={styles.logoMark} aria-hidden="true">
                Q
              </span>
              <span>
                QUECA<span className={styles.logoAccent}>SHOES</span>
              </span>
            </Link>

            <p className={styles.brandCopy}>
              Tienda argentina de sneakers y calzado urbano. Stock real sincronizado y atención
              personalizada por WhatsApp.
            </p>

            <div className={styles.contactList}>
              <span className={styles.contactItem}>
                <MessageCircle size={14} aria-hidden="true" />
                <a href={waUrl} target="_blank" rel="noopener noreferrer">
                  WhatsApp: {storeSettingsService.formatWhatsAppDisplay(storeConfig.whatsappNumber)}
                </a>
              </span>
              <span className={styles.contactItem}>
                <Mail size={14} aria-hidden="true" />
                <a href="mailto:hola@quecashoes.com.ar">hola@quecashoes.com.ar</a>
              </span>
              <span className={styles.contactItem}>
                <MapPin size={14} aria-hidden="true" />
                <span>Buenos Aires, Argentina</span>
              </span>
            </div>

            <div className={styles.socials} aria-label="Redes sociales de QuecaShoes">
              <a
                href="https://instagram.com/quecashoes"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="Instagram de QuecaShoes"
              >
                <Instagram size={17} aria-hidden="true" />
              </a>
              <a
                href="https://tiktok.com/@quecashoes"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="TikTok de QuecaShoes"
              >
                <Share2 size={16} aria-hidden="true" />
              </a>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="WhatsApp de QuecaShoes"
              >
                <MessageCircle size={17} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Columna 2: Navegación */}
          <div>
            <p className={styles.colTitle}>Navegación</p>
            <ul className={styles.linkList}>
              <li>
                <Link to="/" className={styles.footerLink}>
                  Inicio
                </Link>
              </li>
              <li>
                <Link to="/productos" className={styles.footerLink}>
                  Catálogo completo
                </Link>
              </li>
              <li>
                <Link to="/categoria/destacados" className={styles.footerLink}>
                  Destacados de la semana
                </Link>
              </li>
              <li>
                <Link to="/categoria/deportivas" className={styles.footerLink}>
                  Lanzamientos / Deportivas
                </Link>
              </li>
              <li>
                <Link to="/categoria/outlet" className={styles.footerLink}>
                  Últimas unidades / Outlet
                </Link>
              </li>
              <li>
                <Link to="/admin" className={styles.footerLink}>
                  Panel Administrador
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna 3: Ayuda, Políticas y Botón de Arrepentimiento */}
          <div>
            <p className={styles.colTitle}>Ayuda y Políticas</p>
            <ul className={styles.linkList}>
              <li>
                <Link to="/guia-de-talles" className={styles.footerLink}>
                  Guía de Talles (Adultos y Niños)
                </Link>
              </li>
              <li>
                <Link to="/preguntas-frecuentes" className={styles.footerLink}>
                  Preguntas Frecuentes (FAQ)
                </Link>
              </li>
              <li>
                <Link to="/cambios-y-devoluciones" className={styles.footerLink}>
                  Política de Cambios y Devoluciones
                </Link>
              </li>
            </ul>

            <button
              type="button"
              className={styles.arrepentimientoBtn}
              onClick={onOpenWithdrawal}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Botón de Arrepentimiento
            </button>
          </div>

          {/* Columna 4: Club QuecaShoes */}
          <div>
            <p className={styles.colTitle}>Club QuecaShoes</p>
            <p className={styles.brandCopy} style={{ marginBlockEnd: 'var(--space-3)' }}>
              Suscribite para enterarte primero de nuevos ingresos, reposiciones de talles y
              selecciones exclusivas.
            </p>
            <form className={styles.newsletterForm} onSubmit={handleSubscribe}>
              <label htmlFor={emailId} className="visually-hidden">
                Tu correo electrónico
              </label>
              <input
                id={emailId}
                type="email"
                required
                autoComplete="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={styles.newsletterInput}
              />
              <button type="submit" className="btn btn-primary" style={{ minBlockSize: 40 }}>
                Unirme
              </button>
            </form>
            {subscribed && (
              <p className={styles.newsletterFeedback} role="status">
                ¡Listo! Te avisaremos antes de los próximos drops.
              </p>
            )}
          </div>
        </div>

        <div className={styles.bottomRow}>
          <p>© {new Date().getFullYear()} QuecaShoes Argentina. Todos los derechos reservados.</p>
          <div className={styles.legalLinks}>
            <Link to="/cambios-y-devoluciones">Cambios y devoluciones</Link>
            <Link to="/preguntas-frecuentes">Preguntas frecuentes</Link>
            <button type="button" onClick={onOpenWithdrawal}>
              Botón de Arrepentimiento (Ley 24.240)
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
