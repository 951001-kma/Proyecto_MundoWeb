import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('admin@mundoweb.com'); // Correo de prueba
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(false);

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al iniciar sesión');
      }

      // Guardamos el token en el localStorage del navegador
      localStorage.setItem('token', data.token);
      localStorage.setItem('usuario', JSON.stringify(data.usuario));

      // Redirigimos al panel
      navigate('/admin');

    } catch (err) {
      console.error(err);
      setError(true); // Mostramos el mensaje de error rojo
    }
  };

  return (
    <div className="login-container">
      {/* ... (Lado Izquierdo igual) ... */}
      <div className="login-left">
        <div className="brand-content">
          <h1 className="brand-title">MundoWeb</h1>
          <p className="brand-subtitle">Centro de Estimulación<br />Temprana Mundo de Colores</p>
          <div className="dots-container">
            <span className="dot yellow"></span>
            <span className="dot blue"></span>
            <span className="dot green"></span>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="form-container">
          <h2 className="form-title">Iniciar sesión</h2>
          
          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Correo electrónico</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label>Contraseña</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={error ? 'input-error' : ''}
                required
              />
              {error && <span className="error-text">Credenciales incorrectas (mensaje genérico)</span>}
            </div>

            <button type="submit" className="login-btn">
              Ingresar
            </button>
          </form>

          <a href="#" className="forgot-password">¿Olvidaste tu contraseña?</a>
        </div>
      </div>
    </div>
  );
};

export default Login;