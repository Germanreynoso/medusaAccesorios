import { whatsappLink } from './contact';

export const BADGE_LABELS = { nuevo: 'Nuevo', oferta: 'Oferta', agotado: 'Agotado' };

export const consultLink = (product) =>
  whatsappLink(`Hola! Quiero consultar por este producto: ${product.name} (${product.price}).`);
