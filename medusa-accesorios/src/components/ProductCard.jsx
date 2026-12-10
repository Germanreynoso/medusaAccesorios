import React from 'react';
import './ProductCard.css';

const ProductCard = ({ product }) => {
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
    </article>
  );
};

export default ProductCard;
