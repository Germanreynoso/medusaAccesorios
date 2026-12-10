import React, { useState, useEffect } from 'react';
import ProductCarousel from '../components/ProductCarousel';
import Marquee from '../components/Marquee';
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

const Home = () => {
  const [products, setProducts] = useState({ destacados: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSupabaseProducts = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (data) {
          const categorized = { destacados: [] };

          data.forEach(item => {
            const category = item.category.toLowerCase();
            const productWithImage = {
              ...item,
              image: item.image_url
            };

            if (!categorized[category]) {
              categorized[category] = [];
            }
            categorized[category].push(productWithImage);
          });

          // Definir destacados (últimos 8 productos añadidos)
          categorized.destacados = data.slice(0, 8).map(i => ({ ...i, image: i.image_url }));

          setProducts(categorized);
        }
      } catch (err) {
        console.error("Error cargando productos de Supabase:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSupabaseProducts();
  }, []);

  const categories = [
    { key: 'collares', name: 'Collares' },
    { key: 'pulseras', name: 'Pulseras' },
    { key: 'aros', name: 'Aros' },
    { key: 'anillos', name: 'Anillos' },
    { key: 'tobilleras', name: 'Tobilleras' },
    { key: 'esclavas', name: 'Esclavas' },
    { key: 'conjuntos', name: 'Conjuntos' },
    { key: 'sets', name: 'Sets' }
  ];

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
          <img
            src={logoImg}
            alt=""
            className="hero-logo-img"
            width="150"
            height="150"
            fetchPriority="high"
          />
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
    </div>
  );
};

export default Home;
