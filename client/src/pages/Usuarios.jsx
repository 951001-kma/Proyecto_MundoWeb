import React, { useState, useEffect } from 'react';
import './Usuarios.css';

const Usuarios = () => {
  const [usuarios, setUsuarios] = useState([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(false);
  const [roles, setRoles] = useState([]);
  const [modalVincular, setModalVincular] = useState(false);
  const [usuarioVincular, setUsuarioVincular] = useState(null);
  const [dniVincular, setDniVincular] = useState('');

  // Estado para el formulario
  const [formData, setFormData] = useState({
    id_usuario: null, nombres: '', apellidos: '', email: '', password: '', id_rol: 2, estado: 'activo'
  });
  
  const [errorMensaje, setErrorMensaje] = useState('');

  const token = localStorage.getItem('token');

  // 1. Cargar usuarios
  const cargarUsuarios = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/usuarios', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setUsuarios(data);
    } catch (error) {
      console.error("Error al cargar usuarios", error);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  // Función para cargar los roles
  const cargarRoles = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/roles', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setRoles(data);
    } catch (error) {
      console.error("Error al cargar roles", error);
    }
  };

  useEffect(() => {
    cargarUsuarios();
    cargarRoles(); // <-- Llamamos a la nueva función
  }, []);

  // 2. Manejar cambios en el formulario
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 3. Abrir modal para Crear
  const abrirModalCrear = () => {
    setFormData({ id_usuario: null, nombres: '', apellidos: '', email: '', password: '', id_rol: 2, estado: 'activo' });
    setEditando(false);
    setErrorMensaje('');
    setModalAbierto(true);
  };

  // 4. Abrir modal para Editar
  const abrirModalEditar = (user) => {
    setFormData({
      id_usuario: user.id_usuario,
      nombres: user.nombres,
      apellidos: user.apellidos,
      email: user.email,
      password: '', 
      id_rol: user.id_rol, // <-- Ahora toma el ID directo del backend
      estado: user.estado
    });
    setEditando(true);
    setErrorMensaje('');
    setModalAbierto(true);
  };

  // 5. Guardar (Crear o Editar)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMensaje('');

    const url = editando 
      ? `http://localhost:5000/api/usuarios/${formData.id_usuario}` 
      : 'http://localhost:5000/api/usuarios';
      
    const method = editando ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method: method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Error al guardar');
      }

      setModalAbierto(false);
      cargarUsuarios(); // Recargar la tabla
    } catch (error) {
      setErrorMensaje(error.message);
    }
  };

  const handleVincular = async (e) => {
  e.preventDefault();
  try {
    const res = await fetch(`http://localhost:5000/api/usuarios/${usuarioVincular.id_usuario}/vincular-apoderado`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ numero_documento: dniVincular })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    alert(data.message);
    setModalVincular(false);
    setDniVincular('');
    cargarUsuarios(); // Recargar tabla
  } catch (error) {
    alert(error.message);
  }
};

  return (
    <div className="usuarios-wrapper">
      <div className="usuarios-header">
        <h3>Gestión de Usuarios</h3>
        <button className="btn-nuevo" onClick={abrirModalCrear}>+ Nuevo Usuario</button>
      </div>

      <div className="tabla-usuarios">
        <table>
          <thead>
            <tr>
              <th>Nombre Completo</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map(user => (
              <tr key={user.id_usuario}>
                <td>{user.nombres} {user.apellidos}</td>
                <td>{user.email}</td>
                <td><span className="badge">{user.rol}</span></td>
                <td><span className={`status ${user.estado}`}>{user.estado}</span></td>
                <td>
                  <button className="btn-edit" onClick={() => abrirModalEditar(user)}>Editar</button>
                </td>
                <td>
                  <button className="btn-edit" onClick={() => abrirModalEditar(user)}>Editar</button>
                  
                  {/* Si el rol es Apoderado (id_rol === 3), mostramos el botón de vincular */}
                  {user.id_rol === 3 && (
                    <button 
                      className="btn-edit" 
                      style={{ backgroundColor: '#27ae60', color: 'white' }}
                      onClick={() => {
                        setUsuarioVincular(user);
                        setDniVincular('');
                        setModalVincular(true);
                      }}
                    >
                      Vincular Apoderado
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL FLOTANTE */}
      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{editando ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
            
            {errorMensaje && <div className="error-msg">{errorMensaje}</div>}

            <form onSubmit={handleSubmit} className="user-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Nombres</label>
                  <input type="text" name="nombres" value={formData.nombres} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Apellidos</label>
                  <input type="text" name="apellidos" value={formData.apellidos} onChange={handleChange} required />
                </div>
              </div>

              <div className="form-group">
                <label>Correo Electrónico</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} required />
              </div>

              {!editando && (
                <div className="form-group">
                  <label>Contraseña</label>
                  <input type="password" name="password" value={formData.password} onChange={handleChange} required minLength="6" />
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Rol</label>
                    <select name="id_rol" value={formData.id_rol} onChange={handleChange} required>
                        <option value="">Seleccione un rol</option>
                        {roles.map(rol => (
                        <option key={rol.id_rol} value={rol.id_rol}>
                            {rol.nombre_rol}
                        </option>
                        ))}
                    </select>
                </div>

                {editando && (
                  <div className="form-group">
                    <label>Estado</label>
                    <select name="estado" value={formData.estado} onChange={handleChange}>
                      <option value="activo">Activo</option>
                      <option value="inactivo">Inactivo</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={() => setModalAbierto(false)}>Cancelar</button>
                <button type="submit" className="btn-guardar-user">{editando ? 'Actualizar' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalVincular && usuarioVincular && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Vincular a {usuarioVincular.nombres}</h3>
            <p>Ingresa el DNI del apoderado para vincular la cuenta con sus hijos.</p>
            
            <form onSubmit={handleVincular} className="user-form">
              <div className="form-group">
                <label>DNI del Apoderado</label>
                <input 
                  type="text" 
                  value={dniVincular} 
                  onChange={(e) => setDniVincular(e.target.value)} 
                  required 
                  maxLength="8"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={() => setModalVincular(false)}>Cancelar</button>
                <button type="submit" className="btn-guardar-user">Vincular</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Usuarios;