import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { resizeImage, storagePathFromUrl } from '../lib/image';
import Modal from '../components/Modal';
import { Plus, Trash2, Edit2, Upload, Save, Package, Star, BarChart3, X } from 'lucide-react';
import './Admin.css';

const EMPTY_FORM = {
    name: '',
    price: '',
    category: 'collares',
    image_url: '',
    description: '',
    images: [],
    badge: '',
    is_featured: false
};

const BADGES = { nuevo: 'Nuevo', oferta: 'Oferta', agotado: 'Agotado' };
const CATEGORY_OPTIONS = ['Collares', 'Pulseras', 'Aros', 'Anillos', 'Tobilleras', 'Esclavas', 'Conjuntos', 'Sets'];
const STATS_DAYS = 30;

const Admin = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [storageFiles, setStorageFiles] = useState([]);
    const [stats, setStats] = useState(null);
    const [view, setView] = useState('inventory'); // 'inventory', 'storage' o 'stats'
    const [notice, setNotice] = useState(null); // { type: 'ok' | 'error', text }
    const [confirmation, setConfirmation] = useState(null); // { text, action }
    const noticeTimer = useRef(null);

    // Aviso propio en lugar de las ventanas del navegador.
    const notify = (type, text) => {
        setNotice({ type, text });
        clearTimeout(noticeTimer.current);
        if (type === 'ok') noticeTimer.current = setTimeout(() => setNotice(null), 5000);
    };

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setProducts(data || []);
            return data || [];
        } catch (error) {
            console.error('Error fetching products:', error.message);
            notify('error', 'No se pudieron cargar los productos: ' + error.message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const fetchStorageFiles = async () => {
        try {
            const { data, error } = await supabase.storage
                .from('product-images')
                .list('products', {
                    limit: 1000,
                    offset: 0,
                    sortBy: { column: 'name', order: 'desc' },
                });

            if (error) throw error;
            setStorageFiles((data || []).map(file => {
                const { data: { publicUrl } } = supabase.storage
                    .from('product-images')
                    .getPublicUrl(`products/${file.name}`);
                return { ...file, url: publicUrl };
            }));
        } catch (error) {
            console.error('Error fetching storage files:', error.message);
        }
    };

    const fetchStats = async () => {
        try {
            const since = new Date(Date.now() - (STATS_DAYS - 1) * 86400000).toISOString().slice(0, 10);
            const { data, error } = await supabase
                .from('stats_daily')
                .select('day, event, product_id, count')
                .gte('day', since);

            if (error) throw error;
            setStats(data || []);
        } catch (error) {
            notify('error', 'No se pudieron cargar las estadísticas: ' + error.message);
        }
    };

    useEffect(() => {
        fetchProducts();
        fetchStorageFiles();
        return () => clearTimeout(noticeTimer.current);
        // Carga inicial: las funciones solo usan setters y el cliente de Supabase.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (view === 'stats') fetchStats();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [view]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    // Achica la foto y la sube; devuelve su URL pública.
    const uploadImage = async (file) => {
        const { blob, extension } = await resizeImage(file);
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${extension}`;
        const filePath = `products/${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('product-images')
            .upload(filePath, blob, { contentType: blob.type || file.type });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
            .from('product-images')
            .getPublicUrl(filePath);
        return publicUrl;
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        try {
            setUploading(true);
            const url = await uploadImage(file);
            setFormData(prev => ({ ...prev, image_url: url }));
            fetchStorageFiles();
        } catch (error) {
            notify('error', 'Error al subir la imagen: ' + error.message);
        } finally {
            setUploading(false);
        }
    };

    const handleExtraUpload = async (e) => {
        const files = Array.from(e.target.files);
        e.target.value = '';
        if (files.length === 0) return;
        try {
            setUploading(true);
            for (const file of files) {
                const url = await uploadImage(file);
                setFormData(prev => ({ ...prev, images: [...prev.images, url] }));
            }
            fetchStorageFiles();
        } catch (error) {
            notify('error', 'Error al subir la imagen: ' + error.message);
        } finally {
            setUploading(false);
        }
    };

    const removeExtra = (url) => {
        setFormData(prev => ({ ...prev, images: prev.images.filter(item => item !== url) }));
    };

    // Borra del servidor las fotos que ya no usa ningún producto.
    const removeUnusedImages = async (urls, currentProducts) => {
        const inUse = new Set(currentProducts.flatMap(p => [p.image_url, ...(p.images || [])]));
        const paths = [...new Set(urls)]
            .filter(url => url && !inUse.has(url))
            .map(storagePathFromUrl)
            .filter(Boolean);
        if (paths.length === 0) return;

        const { error } = await supabase.storage.from('product-images').remove(paths);
        if (error) console.warn('No se pudo borrar el archivo:', error.message);
    };

    const resetForm = () => {
        setEditingProduct(null);
        setFormData(EMPTY_FORM);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.image_url) {
            notify('error', 'Subí una imagen del producto antes de guardar.');
            return;
        }
        const payload = {
            ...formData,
            name: formData.name.trim(),
            price: formData.price.trim(),
            description: formData.description.trim() || null,
            badge: formData.badge || null
        };

        try {
            if (editingProduct) {
                const { error } = await supabase
                    .from('products')
                    .update(payload)
                    .eq('id', editingProduct.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from('products')
                    .insert([payload]);
                if (error) throw error;
            }

            const previous = editingProduct
                ? [editingProduct.image_url, ...(editingProduct.images || [])]
                : [];
            resetForm();
            const current = await fetchProducts();
            // Solo con la lista actualizada se sabe qué fotos quedaron sin uso.
            if (current && previous.length > 0) {
                await removeUnusedImages(previous, current);
                fetchStorageFiles();
            }
            notify('ok', 'Producto guardado correctamente.');
        } catch (error) {
            notify('error', 'Error al guardar: ' + error.message);
        }
    };

    const handleEdit = (product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            price: product.price,
            category: product.category,
            image_url: product.image_url,
            description: product.description || '',
            images: product.images || [],
            badge: product.badge || '',
            is_featured: Boolean(product.is_featured)
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const toggleFeatured = async (product) => {
        const next = !product.is_featured;
        const { error } = await supabase
            .from('products')
            .update({ is_featured: next })
            .eq('id', product.id);
        if (error) {
            notify('error', 'No se pudo cambiar el destacado: ' + error.message);
            return;
        }
        setProducts(prev => prev.map(p => (p.id === product.id ? { ...p, is_featured: next } : p)));
    };

    const deleteProduct = async (product) => {
        try {
            const { error: dbError } = await supabase
                .from('products')
                .delete()
                .eq('id', product.id);

            if (dbError) throw dbError;

            if (editingProduct?.id === product.id) resetForm();
            const current = await fetchProducts();
            if (current) {
                await removeUnusedImages([product.image_url, ...(product.images || [])], current);
            }
            fetchStorageFiles();
            notify('ok', `"${product.name}" se eliminó junto con sus fotos.`);
        } catch (error) {
            notify('error', 'Error al eliminar: ' + error.message);
        }
    };

    const deleteStorageFile = async (fileName) => {
        try {
            const { error } = await supabase.storage
                .from('product-images')
                .remove([`products/${fileName}`]);

            if (error) throw error;
            fetchStorageFiles();
            notify('ok', 'Imagen eliminada del servidor.');
        } catch (error) {
            notify('error', 'Error al borrar imagen: ' + error.message);
        }
    };

    const usedUrls = new Set(products.flatMap(p => [p.image_url, ...(p.images || [])]));
    const featuredCount = products.filter(p => p.is_featured).length;

    // Totales y ranking de los últimos 30 días.
    const totals = { visit: 0, view: 0, consult: 0 };
    const perProduct = new Map();
    (stats || []).forEach(row => {
        totals[row.event] += row.count;
        if (!row.product_id) return;
        const entry = perProduct.get(row.product_id) || { view: 0, consult: 0 };
        entry[row.event] += row.count;
        perProduct.set(row.product_id, entry);
    });
    const ranking = [...perProduct.entries()]
        .map(([id, counts]) => ({ product: products.find(p => p.id === id), ...counts }))
        .filter(row => row.product)
        .sort((a, b) => b.consult - a.consult || b.view - a.view)
        .slice(0, 15);

    const tab = (key, Icon, label) => (
        <button className={`tab-btn ${view === key ? 'active' : ''}`} onClick={() => setView(key)}>
            <Icon size={18} /> {label}
        </button>
    );

    return (
        <div className="admin-container">
            <header className="admin-header">
                <div>
                    <h1>Panel de Control</h1>
                    <div className="status-badge">Supabase Conectado</div>
                </div>
                <button
                    onClick={() => supabase.auth.signOut()}
                    className="btn-logout"
                    style={{ background: '#ff4d4d', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '12px', cursor: 'pointer', fontWeight: '600' }}
                >
                    Cerrar Sesión
                </button>
            </header>

            <div className="admin-notice-area" role="status">
                {notice && (
                    <div className={`admin-notice is-${notice.type}`}>
                        <span>{notice.text}</span>
                        <button type="button" aria-label="Cerrar aviso" onClick={() => setNotice(null)}>
                            <X size={16} aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>

            <div className="admin-tabs">
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {tab('inventory', Package, 'Inventario')}
                    {tab('storage', Upload, 'Almacenamiento')}
                    {tab('stats', BarChart3, 'Estadísticas')}
                </div>
            </div>

            <div className="admin-grid">
                {view === 'inventory' && (
                    <>
                        <div className="admin-card">
                            <h2>{editingProduct ? 'Editar Producto' : 'Crear Nuevo Producto'}</h2>
                            <form onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label>Imagen principal</label>
                                    <label className="image-preview">
                                        {formData.image_url ? (
                                            <img src={formData.image_url} alt="Vista previa" />
                                        ) : (
                                            <div className="placeholder">
                                                <Upload size={32} />
                                                <span>Subir imagen</span>
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            style={{ display: 'none' }}
                                        />
                                    </label>
                                    {uploading && <p>Subiendo imagen...</p>}
                                </div>

                                <div className="form-group">
                                    <label>Más fotos (opcional)</label>
                                    <div className="extra-photos">
                                        {formData.images.map(url => (
                                            <div key={url} className="extra-photo">
                                                <img src={url} alt="" />
                                                <button type="button" aria-label="Quitar foto" onClick={() => removeExtra(url)}>
                                                    <X size={14} aria-hidden="true" />
                                                </button>
                                            </div>
                                        ))}
                                        <label className="extra-photo-add">
                                            <Plus size={20} aria-hidden="true" />
                                            <span className="visually-hidden">Agregar fotos</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                onChange={handleExtraUpload}
                                                style={{ display: 'none' }}
                                            />
                                        </label>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="product-name">Nombre</label>
                                    <input
                                        id="product-name"
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        placeholder="Collar de Plata..."
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="product-price">Precio</label>
                                    <input
                                        id="product-price"
                                        type="text"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleInputChange}
                                        placeholder="$0.00"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="product-description">Descripción (opcional)</label>
                                    <textarea
                                        id="product-description"
                                        name="description"
                                        rows="3"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Material, medidas, cuidados..."
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="product-category">Categoría</label>
                                    <select
                                        id="product-category"
                                        name="category"
                                        value={formData.category}
                                        onChange={handleInputChange}
                                    >
                                        {CATEGORY_OPTIONS.map(name => (
                                            <option key={name} value={name.toLowerCase()}>{name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="product-badge">Etiqueta</label>
                                    <select
                                        id="product-badge"
                                        name="badge"
                                        value={formData.badge}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Sin etiqueta</option>
                                        {Object.entries(BADGES).map(([value, label]) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                </div>

                                <label className="form-check">
                                    <input
                                        type="checkbox"
                                        name="is_featured"
                                        checked={formData.is_featured}
                                        onChange={handleInputChange}
                                    />
                                    Mostrar en Productos Destacados
                                </label>

                                <button type="submit" className="btn-primary" disabled={uploading}>
                                    {editingProduct ? <Save size={20} /> : <Plus size={20} />}
                                    {editingProduct ? 'Guardar Cambios' : 'Añadir Producto'}
                                </button>

                                {editingProduct && (
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={resetForm}
                                        style={{ marginTop: '10px', width: '100%', background: '#eee', border: 'none', padding: '10px', borderRadius: '12px', cursor: 'pointer' }}
                                    >
                                        Cancelar Edición
                                    </button>
                                )}
                            </form>
                        </div>

                        <div className="admin-card">
                            <h2>Inventario Actual</h2>
                            <p className="admin-hint">
                                {featuredCount > 0
                                    ? `${featuredCount} destacados. Tocá la estrella para sumar o quitar.`
                                    : 'Sin destacados elegidos: el sitio muestra los últimos 8 cargados. Tocá la estrella para elegirlos.'}
                            </p>
                            {loading ? (
                                <p>Cargando productos...</p>
                            ) : (
                                <div className="products-table-container">
                                    <table className="products-table">
                                        <thead>
                                            <tr>
                                                <th>Imagen</th>
                                                <th>Nombre</th>
                                                <th>Precio</th>
                                                <th>Categoría</th>
                                                <th>Etiqueta</th>
                                                <th>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {products.map(product => (
                                                <tr key={product.id}>
                                                    <td>
                                                        <img src={product.image_url} alt="" className="product-img-mini" loading="lazy" />
                                                    </td>
                                                    <td><strong>{product.name}</strong></td>
                                                    <td>{product.price}</td>
                                                    <td><span className="category-tag">{product.category}</span></td>
                                                    <td>{product.badge ? BADGES[product.badge] : '—'}</td>
                                                    <td>
                                                        <div className="action-btns">
                                                            <button
                                                                className={`btn-icon star${product.is_featured ? ' active' : ''}`}
                                                                aria-pressed={Boolean(product.is_featured)}
                                                                aria-label={`Destacar ${product.name}`}
                                                                title={product.is_featured ? 'Quitar de destacados' : 'Destacar'}
                                                                onClick={() => toggleFeatured(product)}
                                                            >
                                                                <Star size={18} fill={product.is_featured ? 'currentColor' : 'none'} />
                                                            </button>
                                                            <button className="btn-icon" aria-label={`Editar ${product.name}`} onClick={() => handleEdit(product)}>
                                                                <Edit2 size={18} />
                                                            </button>
                                                            <button
                                                                className="btn-icon delete"
                                                                aria-label={`Eliminar ${product.name}`}
                                                                onClick={() => setConfirmation({
                                                                    text: `¿Eliminar "${product.name}" y sus fotos? No se puede deshacer.`,
                                                                    action: () => deleteProduct(product)
                                                                })}
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {products.length === 0 && (
                                                <tr>
                                                    <td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>
                                                        <Package size={48} style={{ opacity: 0.2, marginBottom: '10px' }} />
                                                        <p>No hay productos en la base de datos.</p>
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {view === 'storage' && (
                    <div className="admin-card full-width">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2>Archivos en el Servidor</h2>
                            <button className="btn-secondary" onClick={fetchStorageFiles}>Actualizar Lista</button>
                        </div>
                        <p style={{ marginBottom: '20px', color: '#666' }}>
                            Imágenes subidas a Supabase Storage. Las marcadas "Sin uso" no pertenecen a ningún producto y se pueden borrar.
                        </p>
                        <div className="storage-grid">
                            {storageFiles.map(file => {
                                const used = usedUrls.has(file.url);
                                return (
                                    <div key={file.id} className="storage-item">
                                        <img src={file.url} alt={file.name} title={file.name} loading="lazy" />
                                        <div className="storage-overlay">
                                            <button
                                                className="btn-delete-file"
                                                aria-label={`Borrar ${file.name}`}
                                                onClick={() => setConfirmation({
                                                    text: used
                                                        ? 'Esta imagen la usa un producto, que dejará de mostrarla. ¿Borrarla igual? No se puede deshacer.'
                                                        : '¿Borrar esta imagen del servidor? No se puede deshacer.',
                                                    action: () => deleteStorageFile(file.name)
                                                })}
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </div>
                                        <span className="file-name">{used ? 'En uso' : 'Sin uso'} · {file.name}</span>
                                    </div>
                                );
                            })}
                            {storageFiles.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '40px', gridColumn: '1 / -1' }}>
                                    <p>No hay archivos en el servidor.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {view === 'stats' && (
                    <div className="admin-card full-width">
                        <h2>Últimos {STATS_DAYS} días</h2>
                        {stats === null ? (
                            <p>Cargando estadísticas...</p>
                        ) : (
                            <>
                                <dl className="stats-totals">
                                    <div><dt>Visitas al sitio</dt><dd>{totals.visit}</dd></div>
                                    <div><dt>Productos abiertos</dt><dd>{totals.view}</dd></div>
                                    <div><dt>Clics en Consultar</dt><dd>{totals.consult}</dd></div>
                                </dl>
                                <p className="admin-hint">
                                    Son conteos anónimos: no se guarda ningún dato de quien visita. Una visita es una pestaña abierta, no una persona.
                                </p>
                                <h3 className="stats-subtitle">Productos con más interés</h3>
                                {ranking.length === 0 ? (
                                    <p>Todavía no hay datos de productos.</p>
                                ) : (
                                    <div className="products-table-container">
                                        <table className="products-table">
                                            <thead>
                                                <tr>
                                                    <th>Imagen</th>
                                                    <th>Producto</th>
                                                    <th>Consultas</th>
                                                    <th>Veces abierto</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {ranking.map(row => (
                                                    <tr key={row.product.id}>
                                                        <td><img src={row.product.image_url} alt="" className="product-img-mini" loading="lazy" /></td>
                                                        <td><strong>{row.product.name}</strong></td>
                                                        <td>{row.consult}</td>
                                                        <td>{row.view}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>

            <Modal
                open={Boolean(confirmation)}
                onClose={() => setConfirmation(null)}
                labelledBy="confirm-title"
                className="confirm-dialog"
            >
                <div className="confirm-body">
                    <h2 id="confirm-title">{confirmation?.text}</h2>
                    <form method="dialog" className="confirm-actions">
                        <button className="confirm-cancel" autoFocus>Cancelar</button>
                        <button className="confirm-accept" onClick={() => confirmation?.action()}>Eliminar</button>
                    </form>
                </div>
            </Modal>
        </div>
    );
};

export default Admin;
