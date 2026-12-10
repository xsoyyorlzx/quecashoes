export const TRANSFER_DISCOUNT_RATE = 0.25;
export const INSTALLMENTS_COUNT = 3;

export function getTransferPrice(listPrice) {
  return Math.round(Number(listPrice || 0) * (1 - TRANSFER_DISCOUNT_RATE));
}

export function getInstallmentAmount(listPrice, installments = INSTALLMENTS_COUNT) {
  return Math.round(Number(listPrice || 0) / installments);
}

export function getTransferSavings(listPrice) {
  return Math.max(0, Math.round(Number(listPrice || 0) - getTransferPrice(listPrice)));
}

const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export function formatARS(amount) {
  return arsFormatter.format(Math.round(Number(amount || 0)));
}
