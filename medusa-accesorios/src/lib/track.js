import { supabase } from './supabase';

// Estadísticas anónimas: solo suma 1 a un contador diario. Nunca debe romper la página.
export const track = (event, productId = null) => {
  try {
    supabase
      .rpc('track_event', { p_event: event, p_product: productId })
      .then(() => {}, () => {});
  } catch {
    // Sin red o sin configuración: se ignora.
  }
};

// Una visita por pestaña, no una por recarga.
export const trackVisit = () => {
  try {
    if (sessionStorage.getItem('medusa-visit')) return;
    sessionStorage.setItem('medusa-visit', '1');
  } catch {
    // Sin sessionStorage se cuenta igual.
  }
  track('visit');
};
