// Los precios se guardan como texto ("$1.500", "37"): se extrae el número para ordenar.
export const parsePrice = (price) => {
  const cleaned = String(price ?? '')
    .replace(/[^\d.,]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
};

export const normalizeText = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
