import { useEffect } from 'react';

const BRAND_NAME = (import.meta.env?.VITE_BRAND_NAME || 'QuecaShoes').trim();
const DEFAULT_TITLE = `${BRAND_NAME} | Sneakers & Calzado Urbano Argentina`;
const DEFAULT_DESCRIPTION = `${BRAND_NAME} — Tienda de sneakers y calzado urbano en Argentina. Stock real actualizado y atención personalizada.`;

function upsertMeta(selector, attributes) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null && value !== '') {
      el.setAttribute(key, String(value));
    }
  }
}

export function useDocumentMeta({
  title,
  description = DEFAULT_DESCRIPTION,
  image,
  type = 'website',
  priceAmount,
  priceCurrency = 'ARS',
} = {}) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const fullTitle = title ? `${title} | ${BRAND_NAME}` : DEFAULT_TITLE;
    const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

    document.title = fullTitle;

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: BRAND_NAME });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: description,
    });
    if (currentUrl) {
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: currentUrl });
    }
    if (image) {
      upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image });
      upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image });
    }
    if (priceAmount != null && Number(priceAmount) > 0) {
      upsertMeta('meta[property="product:price:amount"]', {
        property: 'product:price:amount',
        content: String(Math.round(Number(priceAmount))),
      });
      upsertMeta('meta[property="product:price:currency"]', {
        property: 'product:price:currency',
        content: priceCurrency,
      });
    }
    upsertMeta('meta[name="twitter:card"]', {
      name: 'twitter:card',
      content: image ? 'summary_large_image' : 'summary',
    });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: description,
    });
  }, [title, description, image, type, priceAmount, priceCurrency]);
}
