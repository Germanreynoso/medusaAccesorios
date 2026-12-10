import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import './Login.css';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) throw error;

            navigate('/admin');
        } catch (error) {
            setError('Credenciales inválidas. Verifica tu correo y contraseña.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <h1>Medusa Admin</h1>
                <p>Ingresa tus credenciales para gestionar la tienda</p>

                <div role="alert">
                    {error && <p className="error-message">{error}</p>}
                </div>

                <form className="login-form" onSubmit={handleLogin}>
                    <div className="form-group">
                        <label htmlFor="email">Email de usuario</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            autoComplete="username"
                            spellCheck="false"
                            enterKeyHint="next"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@medusa.com"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="current-password">Contraseña</label>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            id="current-password"
                            name="password"
                            autoComplete="current-password"
                            enterKeyHint="done"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <button
                            type="button"
                            className="toggle-password"
                            aria-pressed={showPassword}
                            onClick={() => setShowPassword((shown) => !shown)}
                        >
                            Mostrar contraseña
                        </button>
                    </div>

                    <button type="submit" className="login-btn" disabled={loading}>
                        {loading ? 'Entrando...' : 'Iniciar Sesión'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;
