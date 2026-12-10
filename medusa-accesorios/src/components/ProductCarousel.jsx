import React, { useEffect, useRef, useState } from 'react';
import ProductCard from './ProductCard';
import './ProductCarousel.css';

const MAX_MARKERS = 15;

const ProductCarousel = ({ products, label = 'Productos' }) => {
  const trackRef = useRef(null);
  const prevRef = useRef(null);
  const nextRef = useRef(null);
  const pendingRef = useRef(null);
  const settledRef = useRef(0);

  const [scrollable, setScrollable] = useState(false);
  const [current, setCurrent] = useState(0);
  const [status, setStatus] = useState('');

  const count = products.length;

  const nearestIndex = () => {
    const track = trackRef.current;
    const trackRect = track.getBoundingClientRect();
    const center = trackRect.left + trackRect.width / 2;
    let best = 0;
    let bestDistance = Infinity;
    Array.from(track.children).forEach((slide, index) => {
      const rect = slide.getBoundingClientRect();
      const distance = Math.abs(rect.left + rect.width / 2 - center);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    return best;
  };

  // Desplaza solo la pista, hasta la posición de ajuste de esa diapositiva.
  const scrollToIndex = (index) => {
    const track = trackRef.current;
    const slide = track.children[index];
    if (!slide) return;
    const trackRect = track.getBoundingClientRect();
    const rect = slide.getBoundingClientRect();
    const delta = rect.left + rect.width / 2 - (trackRect.left + trackRect.width / 2);
    if (Math.abs(delta) < 1) {
      pendingRef.current = null;
      return;
    }
    track.scrollBy({ left: delta });
  };

  const goTo = (index) => {
    const target = Math.max(0, Math.min(count - 1, index));
    pendingRef.current = target;
    setCurrent(target);
    scrollToIndex(target);
  };

  // Los clics rápidos parten de la diapositiva a la que ya se está yendo.
  const step = (direction) => {
    const base = pendingRef.current ?? nearestIndex();
    goTo(base + direction);
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    let frame = 0;
    let debounce = 0;

    const settle = () => {
      pendingRef.current = null;
      const index = nearestIndex();
      setCurrent(index);

      // Un botón que se deshabilita con el foco puesto lo pierde: se pasa al opuesto.
      const active = document.activeElement;
      if (index === 0 && active === prevRef.current) nextRef.current?.focus();
      if (index === count - 1 && active === nextRef.current) prevRef.current?.focus();

      if (index !== settledRef.current) {
        settledRef.current = index;
        setStatus(`Producto ${index + 1} de ${count}`);
      }
    };

    const onScroll = () => {
      if (pendingRef.current !== null || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (pendingRef.current === null) setCurrent(nearestIndex());
      });
    };

    const onScrollDebounced = () => {
      clearTimeout(debounce);
      debounce = setTimeout(settle, 150);
    };

    const measure = () => {
      const canScroll = track.scrollWidth > track.clientWidth + 1;
      setScrollable(canScroll);
      if (canScroll) {
        const index = nearestIndex();
        settledRef.current = index;
        setCurrent(index);
      }
    };

    const supportsScrollEnd = 'onscrollend' in window;
    track.addEventListener('scroll', onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', settle);
    } else {
      track.addEventListener('scroll', onScrollDebounced, { passive: true });
    }

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    measure();

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(debounce);
      observer.disconnect();
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('scrollend', settle);
      track.removeEventListener('scroll', onScrollDebounced);
    };
  }, [count]);

  if (count === 0) return null;

  const carouselProps = scrollable
    ? { role: 'region', 'aria-roledescription': 'carousel', 'aria-label': label }
    : {};

  return (
    <div className="carousel" {...carouselProps}>
      <div className="carousel-viewport">
        {scrollable && (
          <div className="carousel-controls">
            <button
              type="button"
              ref={prevRef}
              aria-label="Producto anterior"
              disabled={current === 0}
              onClick={() => step(-1)}
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              type="button"
              ref={nextRef}
              aria-label="Producto siguiente"
              disabled={current === count - 1}
              onClick={() => step(1)}
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>
        )}

        <div
          className="carousel-track"
          ref={trackRef}
          {...(scrollable ? { tabIndex: 0, role: 'group', 'aria-label': 'Productos' } : {})}
        >
          {products.map((product, index) => (
            <div
              key={product.id}
              className="carousel-slide"
              {...(scrollable
                ? {
                    role: 'group',
                    'aria-roledescription': 'slide',
                    'aria-label': `${index + 1} de ${count}`,
                  }
                : {})}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {status}
      </p>

      {scrollable && count <= MAX_MARKERS && (
        <nav className="carousel-markers" aria-label="Elegir producto">
          {products.map((product, index) => (
            <button
              key={product.id}
              type="button"
              aria-label={`Ir al producto ${index + 1}`}
              aria-current={index === current ? 'true' : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </nav>
      )}
    </div>
  );
};

export default ProductCarousel;
