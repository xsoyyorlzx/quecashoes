import { slugifyText } from './supplierSync.js';

export const ZAPATILLAS_BRANDS = [
  { name: 'Nike', slug: 'nike' },
  { name: 'Adidas', slug: 'adidas' },
  { name: 'Vans', slug: 'vans' },
  { name: 'Puma', slug: 'puma' },
  { name: 'New Balance', slug: 'new-balance' },
  { name: 'All Star Converse', slug: 'all-star-converse' },
  { name: 'DCSHOES', slug: 'dcshoes' },
  { name: 'Straye', slug: 'straye' },
];

const GROUP_MATCHERS = [
  {
    key: 'zapatillas',
    title: 'Zapatillas',
    slug: 'zapatillas',
    description: 'Marcas urbanas, skate y streetwear.',
    keywords: [
      'nike',
      'adidas',
      'vans',
      'puma',
      'new balance',
      'converse',
      'all star',
      'dc',
      'dcshoes',
      'straye',
      'jordan',
      'zapatillas',
      'urbanas',
      'clasicos',
      'skate',
    ],
  },
  {
    key: 'deportivas',
    title: 'Deportivas',
    slug: 'deportivas',
    description: 'Running, training y rendimiento.',
    keywords: ['deportiv', 'running', 'training', 'basquet', 'futbol', 'gym', 'trail', 'sport'],
  },
  {
    key: 'ninos',
    title: 'Niños',
    slug: 'ninos',
    description: 'Calce cómodo para los más chicos.',
    keywords: ['nino', 'niño', 'kids', 'junior', 'infantil', 'bebe', 'bebé'],
  },
  {
    key: 'ojotas',
    title: 'Ojotas',
    slug: 'ojotas',
    description: 'Slides y descanso diario.',
    keywords: ['ojota', 'slide', 'sandalia', 'chancleta', 'verano'],
  },
  {
    key: 'outlet-destacados',
    title: 'Outlet / Destacados',
    slug: 'outlet',
    description: 'Últimas unidades y elegidos de la semana.',
    keywords: ['outlet', 'destacad', 'lanzamiento', 'oferta', 'promo', 'ultimo', 'último'],
  },
];

function normalizeKey(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function productHasCategory(product, targetCategory) {
  const target = normalizeKey(targetCategory);
  return (product?.categorias || []).some((cat) => {
    const norm = normalizeKey(cat);
    return norm === target || norm.includes(target);
  });
}

/**
 * Agrupa dinámicamente las categorías recibidas del proveedor (`products` + `portadas`)
 * en las 5 secciones principales del Mega Menú de QuecaShoes.
 */
export function buildMegaMenuGroups(products = [], portadas = {}) {
  const discoveredCategories = new Map();

  for (const product of products) {
    for (const cat of product.categorias || []) {
      const slug = slugifyText(cat);
      if (!slug) continue;
      const existing = discoveredCategories.get(slug);
      discoveredCategories.set(slug, {
        name: existing?.name || cat,
        slug,
        count: (existing?.count || 0) + 1,
        fotoUrl: portadas[slug]?.fotoUrl || existing?.fotoUrl || product.fotos?.[0] || null,
      });
    }
  }

  for (const [slug, cover] of Object.entries(portadas || {})) {
    if (!discoveredCategories.has(slug)) {
      discoveredCategories.set(slug, {
        name: cover.categoria,
        slug,
        count: 0,
        fotoUrl: cover.fotoUrl,
      });
    }
  }

  const brandCounts = new Map();
  for (const product of products) {
    const brandSlug = product.marcaSlug || slugifyText(product.marca);
    if (brandSlug) {
      brandCounts.set(brandSlug, (brandCounts.get(brandSlug) || 0) + 1);
    }
    for (const cat of product.categorias || []) {
      const catSlug = slugifyText(cat);
      if (catSlug) {
        brandCounts.set(catSlug, (brandCounts.get(catSlug) || 0) + 1);
      }
    }
  }

  // 1. Sección Zapatillas (marcas principales siempre accesibles + marcas extra del proveedor)
  const zapatillasItems = ZAPATILLAS_BRANDS.map((brand) => ({
    label: brand.name,
    to: `/productos?marca=${brand.slug}`,
    slug: brand.slug,
    count: brandCounts.get(brand.slug) || 0,
  }));

  // Agregar Jordan u otras marcas sneaker del proveedor si existen
  for (const product of products) {
    const bSlug = product.marcaSlug || slugifyText(product.marca);
    if (
      bSlug &&
      bSlug !== 'quecashoes' &&
      !zapatillasItems.some((item) => item.slug === bSlug)
    ) {
      zapatillasItems.push({
        label: product.marca,
        to: `/productos?marca=${bSlug}`,
        slug: bSlug,
        count: brandCounts.get(bSlug) || 0,
      });
    }
  }

  const buildDynamicSection = (groupDef, defaultLinks) => {
    const map = new Map();

    for (const def of defaultLinks) {
      map.set(def.slug, {
        ...def,
        count: discoveredCategories.get(def.slug)?.count || 0,
      });
    }

    for (const catObj of discoveredCategories.values()) {
      const norm = normalizeKey(catObj.name);
      const matchesGroup = groupDef.keywords.some((kw) => norm.includes(normalizeKey(kw)));
      if (matchesGroup && !map.has(catObj.slug)) {
        map.set(catObj.slug, {
          label: catObj.name,
          to: `/categoria/${catObj.slug}`,
          slug: catObj.slug,
          count: catObj.count,
        });
      }
    }

    return {
      key: groupDef.key,
      title: groupDef.title,
      to: `/categoria/${groupDef.slug}`,
      description: groupDef.description,
      items: Array.from(map.values()),
    };
  };

  return [
    {
      key: 'zapatillas',
      title: 'Zapatillas',
      to: '/productos',
      description: 'Las marcas líderes del streetwear y skate.',
      items: zapatillasItems,
    },
    buildDynamicSection(GROUP_MATCHERS[1], [
      { label: 'Todas las Deportivas', to: '/categoria/deportivas', slug: 'deportivas' },
      { label: 'Running', to: '/categoria/running', slug: 'running' },
      { label: 'Básquet', to: '/categoria/basquet', slug: 'basquet' },
    ]),
    buildDynamicSection(GROUP_MATCHERS[2], [
      { label: 'Ver Niños', to: '/categoria/ninos', slug: 'ninos' },
    ]),
    buildDynamicSection(GROUP_MATCHERS[3], [
      { label: 'Ver Ojotas & Slides', to: '/categoria/ojotas', slug: 'ojotas' },
    ]),
    buildDynamicSection(GROUP_MATCHERS[4], [
      { label: 'Destacados de la semana', to: '/categoria/destacados', slug: 'destacados' },
      { label: 'Outlet · Últimas unidades', to: '/categoria/outlet', slug: 'outlet' },
      { label: 'Lanzamientos', to: '/categoria/lanzamientos', slug: 'lanzamientos' },
    ]),
  ];
}

/**
 * Construye las tarjetas visuales de categorías combinando `/rest/v1/mayorista_portadas`
 * con fotos reales de los productos sincronizados (sin URLs ficticias).
 */
export function buildVisualCategories(portadas = {}, products = []) {
  const curatedBase = [
    { name: 'Destacados', slug: 'destacados', subtitle: 'Los pares más elegidos' },
    { name: 'Urbanas', slug: 'urbanas', subtitle: 'Rotación diaria' },
    { name: 'Deportivas', slug: 'deportivas', subtitle: 'Running & performance' },
    { name: 'Skate', slug: 'skate', subtitle: 'Vans, DC & Straye' },
    { name: 'Niños', slug: 'ninos', subtitle: 'Comodidad junior' },
    { name: 'Ojotas', slug: 'ojotas', subtitle: 'Slides & descanso' },
    { name: 'Outlet', slug: 'outlet', subtitle: 'Últimas unidades' },
  ];

  const bySlug = new Map();

  // Primero incluir todas las portadas reales recibidas de /rest/v1/mayorista_portadas
  for (const [slug, cover] of Object.entries(portadas || {})) {
    bySlug.set(slug, {
      name: cover.categoria,
      slug,
      subtitle: 'Colección proveedor',
      fotoUrl: cover.fotoUrl,
      fromSupplierCover: true,
    });
  }

  // Enriquecer con categorías base usando solo fotos reales del catálogo sincronizado o fallback monograma
  for (const item of curatedBase) {
    const existing = bySlug.get(item.slug);
    const matchedProductImg =
      products.find((p) => productHasCategory(p, item.name))?.fotos?.[0] || null;

    if (existing) {
      bySlug.set(item.slug, {
        ...existing,
        subtitle: item.subtitle,
      });
    } else {
      bySlug.set(item.slug, {
        name: item.name,
        slug: item.slug,
        subtitle: item.subtitle,
        fotoUrl: matchedProductImg || null,
        fromSupplierCover: false,
      });
    }
  }

  return Array.from(bySlug.values());
}
