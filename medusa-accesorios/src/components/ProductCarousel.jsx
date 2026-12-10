import React, { useEffect, useRef, useState } from 'react';
import ProductCard from './ProductCard';
import { useMotion } from '../lib/motion';
import './ProductCarousel.css';

const AUTOPLAY_MS = 5000;

const ProductCarousel = ({ products, label = 'Productos', autoPlay = false }) => {
  const trackRef = useRef(null);
  const prevRef = useRef(null);
  const nextRef = useRef(null);
  const pendingRef = useRef(null);
  const settledRef = useRef(0);
  const perViewRef = useRef(1);
  const autoRef = useRef(false);

  const [scrollable, setScrollable] = useState(false);
  const [perView, setPerView] = useState(1);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState('');
  const [userPaused, setUserPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const { allowed: motionAllowed } = useMotion();

  const count = products.length;
  const pageCount = Math.max(1, Math.ceil(count / perView));

  // Página actual según la posición real del scroll, no según un contador aparte.
  const pageFromScroll = () => {
    const track = trackRef.current;
    const per = perViewRef.current;
    const pages = Math.max(1, Math.ceil(count / per));
    if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) return pages - 1;

    const start = track.getBoundingClientRect().left;
    let first = 0;
    let bestDistance = Infinity;
    Array.from(track.children).forEach((slide, index) => {
      const distance = Math.abs(slide.getBoundingClientRect().left - start);
      if (distance < bestDistance) {
        bestDistance = distance;
        first = index;
      }
    });
    return Math.min(pages - 1, Math.round(first / per));
  };

  // Desplaza solo la pista hasta dejar el primer producto de la página al inicio.
  const goToPage = (target) => {
    const track = trackRef.current;
    const per = perViewRef.current;
    const pages = Math.max(1, Math.ceil(count / per));
    const next = Math.max(0, Math.min(pages - 1, target));
    const slide = track.children[Math.min(next * per, Math.max(0, count - per))];
    if (!slide) return;

    const delta = slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    setPage(next);
    if (Math.abs(delta) < 1) {
      pendingRef.current = null;
      return;
    }
    pendingRef.current = next;
    track.scrollBy({ left: delta });
  };

  // Los clics rápidos parten de la página a la que ya se está yendo.
  const step = (direction) => {
    autoRef.current = false;
    const base = pendingRef.current ?? pageFromScroll();
    goToPage(base + direction);
  };

  const goToMarker = (index) => {
    autoRef.current = false;
    goToPage(index);
  };

  // Avance automático: se detiene con el cursor o el foco encima, con la pestaña
  // oculta, con el botón de pausa o con las animaciones del sitio desactivadas.
  const autoPlaying = autoPlay && scrollable && motionAllowed && !userPaused;
  useEffect(() => {
    if (!autoPlaying || interacting) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const pages = Math.max(1, Math.ceil(count / perViewRef.current));
      const base = pendingRef.current ?? pageFromScroll();
      autoRef.current = true;
      goToPage(base >= pages - 1 ? 0 : base + 1);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
    // goToPage y pageFromScroll solo leen refs y count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlaying, interacting, count]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    let frame = 0;
    let debounce = 0;

    const settle = () => {
      pendingRef.current = null;
      const per = perViewRef.current;
      const pages = Math.max(1, Math.ceil(count / per));
      const current = pageFromScroll();
      setPage(current);

      // Un botón que se deshabilita con el foco puesto lo pierde: se pasa al opuesto.
      const active = document.activeElement;
      if (current === 0 && active === prevRef.current) nextRef.current?.focus();
      if (current === pages - 1 && active === nextRef.current) prevRef.current?.focus();

      if (current !== settledRef.current) {
        settledRef.current = current;
        // El avance automático no se anuncia: interrumpiría al lector cada pocos segundos.
        if (!autoRef.current) {
          const first = Math.min(current * per, Math.max(0, count - per));
          setStatus(`Productos ${first + 1} a ${Math.min(count, first + per)} de ${count}`);
        }
      }
      autoRef.current = false;
    };

    const onScroll = () => {
      if (pendingRef.current !== null || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (pendingRef.current === null) setPage(pageFromScroll());
      });
    };

    const onScrollDebounced = () => {
      clearTimeout(debounce);
      debounce = setTimeout(settle, 150);
    };

    const measure = () => {
      const canScroll = track.scrollWidth > track.clientWidth + 1;
      const slide = track.children[0];
      let per = 1;
      if (canScroll && slide) {
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        per = Math.max(1, Math.round((track.clientWidth + gap) / (slide.offsetWidth + gap)));
      }
      perViewRef.current = per;
      setPerView(per);
      setScrollable(canScroll);
      if (canScroll) {
        const current = pageFromScroll();
        settledRef.current = current;
        setPage(current);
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
    // pageFromScroll solo lee refs y count: no hace falta volver a suscribir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  if (count === 0) return null;

  const carouselProps = scrollable
    ? { role: 'region', 'aria-roledescription': 'carousel', 'aria-label': label }
    : {};

  return (
    <div
      className="carousel"
      {...carouselProps}
      onPointerEnter={() => setInteracting(true)}
      onPointerLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={() => setInteracting(false)}
    >
      <div className="carousel-viewport">
        {scrollable && (
          <div className="carousel-controls">
            <button
              type="button"
              ref={prevRef}
              aria-label="Productos anteriores"
              disabled={page === 0}
              onClick={() => step(-1)}
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              type="button"
              ref={nextRef}
              aria-label="Productos siguientes"
              disabled={page === pageCount - 1}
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

      {scrollable && pageCount > 1 && (
        <div className="carousel-footer">
          <nav className="carousel-markers" aria-label="Elegir página de productos">
            {Array.from({ length: pageCount }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Ir a la página ${index + 1} de ${pageCount}`}
                aria-current={index === page ? 'true' : undefined}
                onClick={() => goToMarker(index)}
              />
            ))}
          </nav>
          {autoPlay && motionAllowed && (
            <button
              type="button"
              className="carousel-pause"
              onClick={() => setUserPaused((value) => !value)}
            >
              {userPaused ? 'Reproducir' : 'Pausar'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductCarousel;
