import React from 'react';
import { Check, Plus } from 'lucide-react';
import { BADGE_LABELS, consultLink } from '../lib/product';
import { toggleInList, useConsultList } from '../lib/consultList';
import { openProduct } from '../lib/productDialog';
import { track } from '../lib/track';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const list = useConsultList();
  const inList = list.some((item) => item.id === product.id);

  return (
    <article className={`product-card${product.badge ? ` is-${product.badge}` : ''}`}>
      <img
        src={product.image}
        alt=""
        width="400"
        height="400"
        loading="lazy"
        decoding="async"
      />
      {product.badge && (
        <p className={`badge badge-${product.badge}`}>{BADGE_LABELS[product.badge]}</p>
      )}
      <h3>
        <button type="button" className="card-link" onClick={() => openProduct(product)}>
          {product.name}
        </button>
      </h3>
      <p className="price">{product.price}</p>
      <footer>
        <a
          className="card-action"
          href={consultLink(product)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('consult', product.id)}
        >
          Consultar<span className="visually-hidden"> por {product.name}</span>
        </a>
        <button
          type="button"
          className="card-list"
          aria-pressed={inList}
          aria-label={`${product.name} en mi lista de consulta`}
          title={inList ? 'Quitar de mi lista' : 'Agregar a mi lista'}
          onClick={() => toggleInList(product)}
        >
          {inList ? <Check size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
        </button>
      </footer>
    </article>
  );
};

export default ProductCard;
