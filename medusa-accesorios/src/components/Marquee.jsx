import React from 'react';
import './Marquee.css';

// Cinta que se desliza sola. El contenido se duplica para que el ciclo no tenga cortes;
// la copia queda oculta para lectores de pantalla.
const Marquee = ({ children, label, className = '', duration = '40s' }) => {
  return (
    <div className={`marquee ${className}`} role="group" aria-label={label}>
      <div className="marquee-track" style={{ '--marquee-duration': duration }}>
        <div className="marquee-group">{children}</div>
        <div className="marquee-group marquee-copy" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Marquee;
