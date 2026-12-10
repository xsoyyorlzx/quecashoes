import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { storeSettingsService } from '../api/storeSettingsService';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import './Institutional.css';

const FAQ_GROUPS = [
  {
    title: 'Talles y equivalencia Argentina',
    items: [
      {
        id: 'talles-ar',
        question: '¿Los talles publicados en la web están en numeración Argentina (AR)?',
        answer:
          'Sí, todos los talles que ves en QuecaShoes ya están convertidos a numeración Argentina (AR) para que elijas tu número habitual sin cálculos adicionales.',
      },
      {
        id: 'talles-medicion',
        question: '¿Cómo sé qué talle elegir si dudo entre dos números?',
        answer:
          'Te recomendamos medir la plantilla de un par de zapatillas que te quede cómodo desde el talón hasta la punta y compararlo con nuestra Guía de Talles en centímetros. Si estás justo entre dos números, elegí el superior o escribinos por WhatsApp.',
      },
    ],
  },
  {
    title: 'Cambios de talle y devoluciones',
    items: [
      {
        id: 'cambios-talle',
        question: '¿Qué pasa si el talle no me queda bien?',
        answer:
          'Tenés hasta 30 días corridos desde que recibís tu pedido para gestionar un cambio de talle. El primer cambio de talle es sin cargo siempre que el calzado esté sin uso y con su caja original intacta.',
      },
      {
        id: 'cambios-arrepentimiento',
        question: '¿Cómo puedo cancelar una compra o ejercer el botón de arrepentimiento?',
        answer:
          'De acuerdo con la Ley de Defensa del Consumidor (24.240), tenés 10 días corridos desde la recepción para solicitar la devolución sin costo desde nuestro Botón de Arrepentimiento ubicado en el pie de página o en la sección Cambios y Devoluciones.',
      },
    ],
  },
  {
    title: 'Calidad, stock y presentación en caja',
    items: [
      {
        id: 'calidad-caja',
        question: '¿Cómo vienen presentados los sneakers?',
        answer:
          'Todos los pares pasan por un control de calidad previo y se entregan en caja protectora con papel de seda y embalaje exterior reforzado para que lleguen en perfectas condiciones.',
      },
      {
        id: 'calidad-stock',
        question: '¿El stock que figura en la web es real?',
        answer:
          'Sí, nuestro catálogo se sincroniza automáticamente cada 60 minutos con el inventario real disponible por talle. Si un talle figura habilitado, está disponible para reservar.',
      },
    ],
  },
];

export default function FaqPage() {
  useDocumentMeta({
    title: 'Preguntas Frecuentes',
    description:
      'Respondemos tus consultas sobre talles en numeración Argentina, cambios de talle, stock real y presentación en caja de QuecaShoes.',
  });
  const [openId, setOpenId] = useState('talles-ar');

  const waUrl = storeSettingsService.formatWhatsAppUrl(
    'Hola QuecaShoes! Tengo una pregunta que no encontré en las Preguntas Frecuentes.',
  );

  return (
    <div className="container qs-inst">
      <nav aria-label="Ruta de navegación" className="qs-inst__breadcrumbs">
        <Link to="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span>Preguntas Frecuentes</span>
      </nav>

      <header className="qs-inst__hero">
        <span className="badge badge-neutral">Centro de Ayuda</span>
        <h1 className="qs-inst__title">Preguntas Frecuentes</h1>
        <p className="qs-inst__lead">
          Resolvemos tus dudas sobre talles en numeración Argentina, cambios, stock real y
          presentación de nuestros productos.
        </p>
      </header>

      <div className="qs-faq-groups">
        {FAQ_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title}>
            <h2 className="qs-faq-group__title">{group.title}</h2>
            <div className="qs-faq-list">
              {group.items.map((item) => {
                const isOpen = openId === item.id;
                const panelId = `faq-panel-${item.id}`;
                return (
                  <div key={item.id} className="qs-faq-item">
                    <h3 className="qs-faq-heading">
                      <button
                        type="button"
                        className="qs-faq-trigger"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenId((prev) => (prev === item.id ? null : item.id))}
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          size={18}
                          aria-hidden="true"
                          className={`qs-faq-chevron${isOpen ? ' qs-faq-chevron--open' : ''}`}
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div id={panelId} className="qs-faq-panel">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="qs-inst__cta-banner">
        <div>
          <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 800 }}>
            ¿Tenés otra consulta puntual?
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-accent-dark)' }}>
            Nuestro equipo responde en minutos por WhatsApp de lunes a sábado.
          </p>
        </div>
        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-accent">
          <MessageCircle size={17} aria-hidden="true" />
          Hablar con un asesor
        </a>
      </div>
    </div>
  );
}
