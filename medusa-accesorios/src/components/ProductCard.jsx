import React from 'react';
import { whatsappLink } from '../lib/contact';
import './ProductCard.css';

const ProductCard = ({ product }) => {
  const consultUrl = whatsappLink(
    `Hola! Quiero consultar por este producto: ${product.name} (${product.price}).`
  );

  return (
    <article className="product-card">
      <img
        src={product.image}
        alt={product.name}
        width="400"
        height="400"
        loading="lazy"
        decoding="async"
      />
      <h3>{product.name}</h3>
      <p className="price">{product.price}</p>
      <footer>
        <a className="card-action" href={consultUrl} target="_blank" rel="noopener noreferrer">
          Consultar<span className="visually-hidden"> por {product.name}</span>
        </a>
      </footer>
    </article>
  );
};

export default ProductCard;
