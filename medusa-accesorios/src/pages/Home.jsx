import React, { useState, useEffect, useMemo } from 'react';
import ProductCarousel from '../components/ProductCarousel';
import Marquee from '../components/Marquee';
import ProductCard from '../components/ProductCard';
import { normalizeText, parsePrice } from '../lib/price';
import { trackVisit } from '../lib/track';
import { supabase } from '../lib/supabase';
import logoImg from '../assets/Logo.jpeg';
import clienta1 from '../assets/Clientas.jpeg';
import clienta2 from '../assets/Clientas2.jpeg';
import clienta3 from '../assets/Clientas3.jpeg';
import clienta4 from '../assets/Clientas4.jpeg';
import clienta5 from '../assets/Clientas5.jpeg';
import clienta6 from '../assets/Clientas6.jpeg';
import './Home.css';

const CLIENT_PHOTOS = [clienta1, clienta2, clienta3, clienta4, clienta5, clienta6];

const TICKER_MESSAGES = [
  'Envíos en Tucumán',
  'Consultá por WhatsApp',
  'Collares · Aros · Anillos · Pulseras',
  'Seguinos en Instagram @medusa_accesorios.1',
  'Elegancia y estilo que se transforman en poder',
];

// Destellos del hero: posiciones y tiempos fijos para que no cambien en cada render.
const SPARKLES = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 47 + 9) % 100}%`,
  top: `${(i * 31 + 13) % 100}%`,
  size: `${6 + (i % 4) * 4}px`,
  delay: `${((i * 0.43) % 4).toFixed(2)}s`,
  duration: `${(3 + (i % 5) * 0.7).toFixed(1)}s`,
}));

// Capas del canto de la moneda, de -5px a 5px de profundidad.
const COIN_LAYERS = Array.from({ length: 11 }, (_, i) => i - 5);

const CATEGORIES = [
  { key: 'collares', name: 'Collares' },
  { key: 'pulseras', name: 'Pulseras' },
  { key: 'aros', name: 'Aros' },
  { key: 'anillos', name: 'Anillos' },
  { key: 'tobilleras', name: 'Tobilleras' },
  { key: 'esclavas', name: 'Esclavas' },
  { key: 'conjuntos', name: 'Conjuntos' },
  { key: 'sets', name: 'Sets' },
];

const SORTERS = {
  recent: null, // el orden en que llegan: más nuevos primero
  'price-asc': (a, b) => parsePrice(a.price) - parsePrice(b.price),
  'price-desc': (a, b) => {
    // Los productos sin precio numérico quedan al final en ambos sentidos.
    const [pa, pb] = [parsePrice(a.price), parsePrice(b.price)];
    if (!Number.isFinite(pa) || !Number.isFinite(pb)) return pa - pb;
    return pb - pa;
  },
};

const Home = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('recent');

  useEffect(() => {
    trackVisit();

    const fetchSupabaseProducts = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setItems((data || []).map((item) => ({ ...item, image: item.image_url })));
      } catch (err) {
        console.error("Error cargando productos de Supabase:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSupabaseProducts();
  }, []);

  const sorted = useMemo(
    () => (SORTERS[sort] ? [...items].sort(SORTERS[sort]) : items),
    [items, sort]
  );

  const products = useMemo(() => {
    const grouped = {};
    sorted.forEach((item) => {
      const key = String(item.category || '').toLowerCase();
      (grouped[key] ||= []).push(item);
    });
    // Destacados elegidos desde el panel; si no hay ninguno, los últimos 8 cargados.
    const chosen = items.filter((item) => item.is_featured);
    grouped.destacados = chosen.length > 0 ? chosen : items.slice(0, 8);
    return grouped;
  }, [items, sorted]);

  const search = normalizeText(query).trim();
  const results = useMemo(
    () =>
      search
        ? sorted.filter((item) =>
            normalizeText(`${item.name} ${item.category} ${item.description || ''}`).includes(search)
          )
        : [],
    [sorted, search]
  );

  const categories = CATEGORIES;

  // Las secciones llegan después de la carga: si la URL trae #categoria, ir a ella.
  useEffect(() => {
    if (loading || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [loading]);

  if (loading) {
    return (
      <div className="home-loading" role="status">
        <img src={logoImg} alt="" width="100" height="100" />
        <p>Cargando elegancia...</p>
      </div>
    );
  }

  return (
    <div className="home">
      <section id="hero" className="hero">
        <div className="hero-sparkles" aria-hidden="true">
          {SPARKLES.map((sparkle, index) => (
            <span
              key={index}
              style={{
                '--x': sparkle.left,
                '--y': sparkle.top,
                '--size': sparkle.size,
                '--delay': sparkle.delay,
                '--duration': sparkle.duration,
              }}
            />
          ))}
        </div>
        <div className="container">
          {/* Moneda 3D: dos caras con el logo y un canto dorado hecho de capas. */}
          <div className="hero-coin">
            <div className="coin">
              <img
                src={logoImg}
                alt=""
                className="coin-face"
                width="150"
                height="150"
                fetchPriority="high"
              />
              {COIN_LAYERS.map((z) => (
                <span key={z} className="coin-edge" style={{ '--z': `${z}px` }} aria-hidden="true" />
              ))}
              <img
                src={logoImg}
                alt=""
                className="coin-face coin-back"
                width="150"
                height="150"
                aria-hidden="true"
              />
            </div>
          </div>
          <h1>Medusa Accesorios</h1>
          <p className="slogan">Bienvenidos a Medusa accesorios, en donde la elegancia y el estilo se transforman en poder 💎🐍</p>
        </div>
      </section>

      <Marquee className="ticker" label="Novedades" duration="45s">
        {TICKER_MESSAGES.map((message) => (
          <React.Fragment key={message}>
            <span>{message}</span>
            <span className="ticker-separator" aria-hidden="true">✦</span>
          </React.Fragment>
        ))}
      </Marquee>

      <search className="catalog-tools">
        <label htmlFor="catalog-search">Buscar productos</label>
        <input
          id="catalog-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Collar, aros, plata..."
          autoComplete="off"
          enterKeyHint="search"
        />
        <label htmlFor="catalog-sort">Ordenar por</label>
        <select id="catalog-sort" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="recent">Más nuevos</option>
          <option value="price-asc">Menor precio</option>
          <option value="price-desc">Mayor precio</option>
        </select>
      </search>

      <p className="visually-hidden" role="status">
        {search ? `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}` : ''}
      </p>

      {search ? (
        <section className="search-results" aria-labelledby="results-title">
          <div className="container">
            <h2 id="results-title">
              {results.length > 0 ? `Resultados (${results.length})` : 'Sin resultados'}
            </h2>
            {results.length > 0 ? (
              <ul className="results-grid">
                {results.map((product) => (
                  <li key={product.id}>
                    <ProductCard product={product} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="results-empty">
                No encontramos productos para “{query.trim()}”. Probá con otra palabra.
              </p>
            )}
          </div>
        </section>
      ) : (
        <>
          {products.destacados && products.destacados.length > 0 && (
            <section className="featured">
              <div className="container">
                <h2 className="reveal">Productos Destacados</h2>
                <div className="reveal reveal-block">
                  <ProductCarousel products={products.destacados} label="Productos destacados" autoPlay />
                </div>
              </div>
            </section>
          )}

          <section className="clients" aria-labelledby="clients-title">
            <h2 id="clients-title" className="reveal">Nuestras clientas</h2>
            <Marquee className="clients-strip" label="Fotos y mensajes de clientas" duration="50s">
              {CLIENT_PHOTOS.map((photo, index) => (
                <img
                  key={photo}
                  src={photo}
                  alt={`Mensaje de una clienta de Medusa Accesorios, foto ${index + 1}`}
                  width="270"
                  height="480"
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </Marquee>
          </section>

          {categories.map(category => (
            products[category.key] && products[category.key].length > 0 && (
              <section key={category.key} id={category.key} className="category-section">
                <div className="container">
                  <h2 className="reveal">{category.name}</h2>
                  <div className="reveal reveal-block">
                    <ProductCarousel products={products[category.key]} label={category.name} />
                  </div>
                </div>
              </section>
            )
          ))}
        </>
      )}
    </div>
  );
};

export default Home;
