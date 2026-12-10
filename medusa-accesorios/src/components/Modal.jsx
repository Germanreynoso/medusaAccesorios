import React, { useEffect, useRef } from 'react';
import './Modal.css';

// Diálogo modal nativo: el navegador se ocupa del foco, de Esc y de bloquear la página.
const Modal = ({ open, onClose, labelledBy, className = '', children }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    const handleClose = () => onClose?.();
    dialog.addEventListener('close', handleClose);

    // Donde closedby no existe, se replica el cierre al hacer clic afuera.
    let cleanup = () => {};
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (event) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      const onDown = (event) => {
        pressedOutside = outside(event);
      };
      const onUp = (event) => {
        if (pressedOutside && outside(event)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanup = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanup();
    };
  }, [onClose]);

  return (
    <dialog ref={ref} className={`modal ${className}`} aria-labelledby={labelledBy} closedby="any">
      {open && children}
    </dialog>
  );
};

export default Modal;
