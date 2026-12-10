import { createStore } from './store';
import { whatsappLink } from './contact';

// Lista de consulta: productos que el cliente junta para preguntar todos en un mensaje.
const STORAGE_KEY = 'medusa-lista';

const read = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

const store = createStore(read());

const update = (next) => {
  store.set(next);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.get()));
  } catch {
    // Sin almacenamiento la lista dura solo esta visita.
  }
};

export const useConsultList = store.use;

export const toggleInList = (product) =>
  update((items) =>
    items.some((item) => item.id === product.id)
      ? items.filter((item) => item.id !== product.id)
      : [...items, { id: product.id, name: product.name, price: product.price, image: product.image }]
  );

export const removeFromList = (id) => update((items) => items.filter((item) => item.id !== id));

export const clearList = () => update([]);

export const listWhatsappLink = (items) =>
  whatsappLink(
    `Hola! Me interesan estos productos:\n${items
      .map((item) => `• ${item.name} (${item.price})`)
      .join('\n')}`
  );
