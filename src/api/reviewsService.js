const REVIEWS_STORAGE_KEY = 'quecashoes_reviews_v2';

export const INITIAL_REVIEWS = [
  {
    id: 'rev-1',
    author: 'Matías G.',
    location: 'Palermo, CABA',
    rating: 5,
    date: '04/12/2026',
    verified: true,
    productId: null, // global / aplica a tienda si no se especifica uno puntual
    sizePurchased: '41',
    comment:
      'Impecable la presentación con caja y papel de seda. La calidad de las costuras y terminaciones superó mis expectativas.',
  },
  {
    id: 'rev-2',
    author: 'Sofía R.',
    location: 'Nueva Córdoba, Córdoba',
    rating: 5,
    date: '01/12/2026',
    verified: true,
    productId: null,
    sizePurchased: '38',
    comment:
      'Me guié por los centímetros de la plantilla de la guía de talles y el calce fue exacto. Los materiales y costuras son un 10.',
  },
  {
    id: 'rev-3',
    author: 'Lucas M.',
    location: 'Rosario, Santa Fe',
    rating: 5,
    date: '28/11/2026',
    verified: true,
    productId: null,
    sizePurchased: '42',
    comment:
      'Segundo par que compro en QuecaShoes. La atención por WhatsApp para confirmar mi talle fue súper rápida y clara.',
  },
  {
    id: 'rev-4',
    author: 'Valentina P.',
    location: 'La Plata, Buenos Aires',
    rating: 5,
    date: '24/11/2026',
    verified: true,
    productId: null,
    sizePurchased: '37',
    comment:
      'Hermoso modelo, súper cómodas para usar todo el día. El calce en talle argentino coincidió perfecto con mi número habitual.',
  },
  {
    id: 'rev-5',
    author: 'Tomás B.',
    location: 'Ciudad de Mendoza',
    rating: 5,
    date: '19/11/2026',
    verified: true,
    productId: null,
    sizePurchased: '43',
    comment:
      'Excelente terminación en gamuza y suela. Llegaron en perfecto estado con su caja y papel protector.',
  },
  {
    id: 'rev-6',
    author: 'Camila F.',
    location: 'Belgrano, CABA',
    rating: 4,
    date: '15/11/2026',
    verified: true,
    productId: null,
    sizePurchased: '39',
    comment:
      'Muy buena calidad y calce cómodo. Tuve que cambiar por medio talle más y el primer cambio fue rapidísimo y sin costo.',
  },
  {
    id: 'rev-7',
    author: 'Federico D.',
    location: 'Mar del Plata, Buenos Aires',
    rating: 5,
    date: '11/11/2026',
    verified: true,
    productId: null,
    sizePurchased: '42',
    comment:
      'Excelente calidad y terminaciones. La caja vino intacta con papel de seda y todos los detalles impecables.',
  },
  {
    id: 'rev-8',
    author: 'Martina S.',
    location: 'San Miguel de Tucumán',
    rating: 5,
    date: '07/11/2026',
    verified: true,
    productId: null,
    sizePurchased: '37',
    comment:
      'Súper recomendables. Me asesoraron por WhatsApp para elegir mi número y quedé encantada con el modelo.',
  },
];

export const reviewsService = {
  STORAGE_KEY: REVIEWS_STORAGE_KEY,

  loadReviews() {
    if (typeof window === 'undefined' || !window.localStorage) {
      return INITIAL_REVIEWS;
    }
    try {
      const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (!raw) {
        window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(INITIAL_REVIEWS));
        return INITIAL_REVIEWS;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_REVIEWS;
    } catch {
      return INITIAL_REVIEWS;
    }
  },

  saveReviews(reviews) {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
      } catch {
        // Ignore storage errors.
      }
    }
    return reviews;
  },

  addReview(reviewInput) {
    const current = this.loadReviews();
    const nextReview = {
      id: `rev-${Date.now().toString(36)}`,
      author: String(reviewInput.author || '').trim(),
      location: String(reviewInput.location || 'Argentina').trim(),
      rating: Math.min(5, Math.max(1, Number(reviewInput.rating) || 5)),
      date: new Intl.DateTimeFormat('es-AR').format(new Date()),
      verified: reviewInput.verified ?? true,
      productId: reviewInput.productId || null,
      sizePurchased: String(reviewInput.sizePurchased || '').trim() || null,
      comment: String(reviewInput.comment || '').trim(),
    };
    const next = [nextReview, ...current];
    return this.saveReviews(next);
  },

  deleteReview(reviewId) {
    const current = this.loadReviews();
    const next = current.filter((rev) => rev.id !== reviewId);
    return this.saveReviews(next);
  },

  resetReviews() {
    return this.saveReviews(INITIAL_REVIEWS);
  },
};
