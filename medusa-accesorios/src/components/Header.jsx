import React, { useEffect, useRef } from 'react';
import logoImg from '../assets/Logo.jpeg';
import './Header.css';

const NAV_LINKS = [
  { id: 'hero', label: 'Inicio', icon: '🏠' },
  { id: 'collares', label: 'Collares', icon: '📿' },
  { id: 'pulseras', label: 'Pulseras', icon: '💍' },
  { id: 'aros', label: 'Aros', icon: '👂' },
  { id: 'anillos', label: 'Anillos', icon: '💎' },
  { id: 'tobilleras', label: 'Tobilleras', icon: '🦵' },
  { id: 'esclavas', label: 'Esclavas', icon: '⛓️' },
  { id: 'conjuntos', label: 'Conjuntos', icon: '👑' },
  { id: 'sets', label: 'Sets', icon: '✨' },
];

const isPopoverOpen = (el) => {
  try {
    return el.matches(':popover-open');
  } catch {
    // Con el polyfill no existe la pseudo-clase: usa una clase equivalente.
    return el.classList.contains(':popover-open');
  }
};

const Header = () => {
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    let cancelled = false;
    let observer;
    let lastWidth = 0;

    // Decide el layout midiendo si la fila completa entra, sin breakpoint fijo.
    const sync = () => {
      const width = header.clientWidth;
      const collapsed = !header.classList.contains('is-wide');
      // Colapsado solo se vuelve a medir si el header creció, para no oscilar.
      if (collapsed && lastWidth !== 0 && width <= lastWidth) return;
      lastWidth = width;

      const wasOpen = menu.hasAttribute('popover') && isPopoverOpen(menu);
      menu.removeAttribute('popover');
      header.classList.add('is-measuring', 'is-wide');
      const wide = inner.scrollWidth <= inner.clientWidth;
      header.classList.toggle('is-wide', wide);

      if (!wide) {
        menu.setAttribute('popover', 'auto');
        if (wasOpen) menu.showPopover?.();
      }
      requestAnimationFrame(() => header.classList.remove('is-measuring'));
    };

    const start = () => {
      if (cancelled) return;
      sync();
      observer = new ResizeObserver(sync);
      observer.observe(header);
      observer.observe(menu);
    };

    // El polyfill se carga solo si el navegador no trae popover nativo.
    if (Object.hasOwn(HTMLElement.prototype, 'popover')) {
      start();
    } else {
      import('@oddbird/popover-polyfill').then(start, start);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, []);

  // Un popover no se cierra solo al elegir un enlace interno.
  const handleMenuClick = (event) => {
    const menu = menuRef.current;
    if (!event.target.closest('a') || !menu.hasAttribute('popover')) return;
    if (isPopoverOpen(menu)) menu.hidePopover?.();
  };

  return (
    <header className="site-header" ref={headerRef}>
      <div className="header-inner" ref={innerRef}>
        <a className="site-logo" href="/#hero">
          <img src={logoImg} alt="" width="45" height="45" />
          <span>Medusa</span>
        </a>

        <nav className="site-nav" aria-label="Principal">
          <button
            className="menu-button"
            type="button"
            popoverTarget="site-menu"
            popoverTargetAction="toggle"
            aria-controls="site-menu"
          >
            <span className="menu-button-icon" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
            </span>
            <span>Menú</span>
          </button>

          <ul
            id="site-menu"
            className="site-menu"
            popover="auto"
            ref={menuRef}
            onClick={handleMenuClick}
          >
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                <a href={`/#${link.id}`}>
                  <span aria-hidden="true">{link.icon}</span> {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Header;
