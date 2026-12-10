// Número en formato internacional para wa.me (Argentina, móvil de Tucumán).
export const WHATSAPP_NUMBER = '5493816383652';

export const whatsappLink = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
