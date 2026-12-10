import React, { useState } from 'react';
import { ClipboardList, Trash2, X } from 'lucide-react';
import Modal from './Modal';
import { clearList, listWhatsappLink, removeFromList, useConsultList } from '../lib/consultList';
import { track } from '../lib/track';
import './ConsultList.css';

// Botón flotante con la cantidad elegida y diálogo para enviar todo en un solo WhatsApp.
const ConsultList = () => {
  const items = useConsultList();
  const [open, setOpen] = useState(false);

  if (items.length === 0 && !open) return null;

  return (
    <>
      <button type="button" className="list-button" onClick={() => setOpen(true)}>
        <ClipboardList size={20} aria-hidden="true" />
        <span>Mi lista ({items.length})</span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} labelledBy="list-title" className="list-dialog">
        <form method="dialog">
          <button className="modal-close" aria-label="Cerrar">
            <X size={20} aria-hidden="true" />
          </button>
        </form>
        <div className="list-dialog-body">
          <h2 id="list-title">Mi lista de consulta</h2>
          {items.length === 0 ? (
            <p>Tu lista está vacía. Agregá productos con el botón + de cada tarjeta.</p>
          ) : (
            <>
              <ul className="list-items">
                {items.map((item) => (
                  <li key={item.id}>
                    <img src={item.image} alt="" width="56" height="56" loading="lazy" />
                    <span className="list-item-name">{item.name}</span>
                    <span className="list-item-price">{item.price}</span>
                    <button
                      type="button"
                      className="list-item-remove"
                      aria-label={`Quitar ${item.name} de la lista`}
                      onClick={() => removeFromList(item.id)}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="list-actions">
                <a
                  className="card-action"
                  href={listWhatsappLink(items)}
                  target="_blank"
                  rel="noopener noreferrer"
                  autoFocus
                  onClick={() => items.forEach((item) => track('consult', item.id))}
                >
                  Enviar consulta por WhatsApp
                </a>
                <button type="button" className="list-clear" onClick={clearList}>
                  Vaciar lista
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  );
};

export default ConsultList;
