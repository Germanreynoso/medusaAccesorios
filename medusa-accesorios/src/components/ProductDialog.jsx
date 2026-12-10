import React, { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import Modal from './Modal';
import { BADGE_LABELS, consultLink } from '../lib/product';
import { toggleInList, useConsultList } from '../lib/consultList';
import { closeProduct, useOpenProduct } from '../lib/productDialog';
import { track } from '../lib/track';
import './ProductDialog.css';

// Vista de detalle: foto grande, galería, descripción y acciones.
const ProductDialog = () => {
  const product = useOpenProduct();
  const list = useConsultList();
  const [photo, setPhoto] = useState(0);

  useEffect(() => {
    if (!product) return;
    setPhoto(0);
    track('view', product.id);
  }, [product]);

  const photos = product ? [product.image, ...(product.images || [])].filter(Boolean) : [];
  const inList = product ? list.some((item) => item.id === product.id) : false;

  return (
    <Modal open={Boolean(product)} onClose={closeProduct} labelledBy="product-dialog-title" className="product-dialog">
      {product && (
        <>
          <form method="dialog">
            <button className="modal-close" aria-label="Cerrar" autoFocus>
              <X size={20} aria-hidden="true" />
            </button>
          </form>
          <div className="product-dialog-body">
            <div className="product-dialog-media">
              <img src={photos[photo]} alt={product.name} width="800" height="800" />
              {photos.length > 1 && (
                <div className="product-dialog-thumbs" role="group" aria-label="Fotos del producto">
                  {photos.map((url, index) => (
                    <button
                      key={url}
                      type="button"
                      aria-label={`Ver foto ${index + 1} de ${photos.length}`}
                      aria-current={index === photo ? 'true' : undefined}
                      onClick={() => setPhoto(index)}
                    >
                      <img src={url} alt="" width="80" height="80" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="product-dialog-info">
              {product.badge && (
                <p className={`badge badge-${product.badge}`}>{BADGE_LABELS[product.badge]}</p>
              )}
              <h2 id="product-dialog-title">{product.name}</h2>
              <p className="product-dialog-price">{product.price}</p>
              {product.description && (
                <p className="product-dialog-description">{product.description}</p>
              )}
              <div className="product-dialog-actions">
                <a
                  className="card-action"
                  href={consultLink(product)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('consult', product.id)}
                >
                  Consultar por WhatsApp
                </a>
                <button
                  type="button"
                  className="product-dialog-list"
                  aria-pressed={inList}
                  onClick={() => toggleInList(product)}
                >
                  {inList ? <Check size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
                  En mi lista
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
};

export default ProductDialog;
