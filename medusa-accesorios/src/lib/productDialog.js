import { createStore } from './store';

// Producto abierto en la vista de detalle (o null).
const store = createStore(null);

export const useOpenProduct = store.use;
export const openProduct = (product) => store.set(product);
export const closeProduct = () => store.set(null);
