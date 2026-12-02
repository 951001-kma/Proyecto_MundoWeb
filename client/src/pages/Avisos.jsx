import React, { useState, useEffect } from 'react';
import './Avisos.css';

const Avisos = () => {
  const [comunicados, setComunicados] = useState([]);
  const [cargando, setCargando] = useState(true);
  
  // Estados para los modales
  const [modalVer, setModalVer] = useState(false);
  const [modalEditar, setModalEditar] = useState(false);
  const [comunicadoSeleccionado, setComunicadoSeleccionado] = useState(null);
  
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('usuario');
  const usuario = userStr ? JSON.parse(userStr) : null;
  const puedeCrear = usuario?.id_rol === 1 || usuario?.id_rol === 2;

  // Estado del formulario para crear/editar
  const [formData, setFormData] = useState({
    titulo: '', contenido: '', estado: 'borrador',
    fecha_publicacion: new Date().toISOString().slice(0, 16),
    fecha_expiracion: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  });

  const cargarComunicados = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/comunicaciones', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setComunicados(data);
    } catch (error) {
      console.error(error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarComunicados(); }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  // Crear nuevo comunicado
  const handleCrear = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/comunicaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        alert('Comunicado guardado con éxito');
        setFormData({ ...formData, titulo: '', contenido: '' });
        cargarComunicados();
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Abrir modal de edición
  const abrirModalEditar = (com) => {
    setComunicadoSeleccionado(com);
    setFormData({
      titulo: com.titulo,
      contenido: com.contenido,
      estado: com.estado,
      fecha_publicacion: new Date(com.fecha_publicacion).toISOString().slice(0, 16),
      fecha_expiracion: new Date(com.fecha_expiracion).toISOString().slice(0, 16)
    });
    setModalEditar(true);
  };

  // Guardar edición
  const handleEditar = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5000/api/comunicaciones/${comunicadoSeleccionado.id_comunicacion}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        alert('Comunicado actualizado');
        setModalEditar(false);
        cargarComunicados();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const cambiarEstado = async (id, nuevoEstado) => {
    try {
      const res = await fetch(`http://localhost:5000/api/comunicaciones/${id}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ estado: nuevoEstado })
      });
      if (res.ok) cargarComunicados();
    } catch (error) {
      console.error(error);
    }
  };

  if (cargando) return <div>Cargando comunicados...</div>;

  return (
    <div className="avisos-layout">
      
      {/* COLUMNA IZQUIERDA: HISTORIAL */}
      <div className="avisos-historial">
        <h2>Historial de Comunicados</h2>
        <div className="tabla-avisos-container">
          <table className="tabla-avisos">
            <thead>
              <tr>
                <th>Título</th>
                <th>Publicación</th>
                <th>Expiración</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {comunicados.length === 0 ? (
                <tr><td colSpan="5" style={{textAlign: 'center'}}>No hay comunicados.</td></tr>
              ) : (
                comunicados.map(com => (
                  <tr key={com.id_comunicacion}>
                    <td><strong>{com.titulo}</strong></td>
                    <td>{new Date(com.fecha_publicacion).toLocaleDateString()}</td>
                    <td>{new Date(com.fecha_expiracion).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge-estado-aviso ${com.estado}`}>
                        {com.estado}
                      </span>
                    </td>
                    <td className="acciones-cell">
                      {/* Botón Ver (Todos) */}
                      <button className="btn-icono ver" title="Ver" onClick={() => { setComunicadoSeleccionado(com); setModalVer(true); }}>👁️</button>
                      
                      {/* Botones Admin/Docente */}
                      {puedeCrear && (
                        <>
                          <button className="btn-icono editar" title="Editar" onClick={() => abrirModalEditar(com)}>✏️</button>
                          
                          {com.estado === 'borrador' && (
                            <button className="btn-icono publicar" title="Publicar" onClick={() => cambiarEstado(com.id_comunicacion, 'publicado')}>✅</button>
                          )}
                          {com.estado === 'publicado' && (
                            <button className="btn-icono archivar" title="Archivar" onClick={() => cambiarEstado(com.id_comunicacion, 'archivado')}>📁</button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* COLUMNA DERECHA: FORMULARIO DE CREACIÓN (Solo Admin/Docente) */}
      {puedeCrear && (
        <div className="avisos-formulario">
          <h2>Nuevo Comunicado</h2>
          <form onSubmit={handleCrear} className="form-aviso">
            <div className="form-group">
              <label>Título del Comunicado</label>
              <input type="text" name="titulo" value={formData.titulo} onChange={handleChange} required />
            </div>
            
            <div className="form-group">
              <label>Contenido del Mensaje</label>
              <textarea name="contenido" value={formData.contenido} onChange={handleChange} rows="6" required></textarea>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Fecha de Publicación</label>
                <input type="datetime-local" name="fecha_publicacion" value={formData.fecha_publicacion} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Fecha de Expiración</label>
                <input type="datetime-local" name="fecha_expiracion" value={formData.fecha_expiracion} onChange={handleChange} required />
              </div>
            </div>

            <div className="form-group">
              <label>Estado Inicial</label>
              <select name="estado" value={formData.estado} onChange={handleChange}>
                <option value="borrador">Borrador (Oculto para padres)</option>
                <option value="publicado">Publicado (Visible para padres)</option>
              </select>
            </div>

            <button type="submit" className="btn-guardar-comunicado">GUARDAR COMUNICADO</button>
          </form>
        </div>
      )}

      {/* MODAL VER COMUNICADO */}
      {modalVer && comunicadoSeleccionado && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h3 style={{ color: '#1f497d' }}>{comunicadoSeleccionado.titulo}</h3>
            <p style={{ fontSize: '0.8rem', color: '#888', marginBottom: '20px' }}>
              Publicado: {new Date(comunicadoSeleccionado.fecha_publicacion).toLocaleString()} | 
              Expira: {new Date(comunicadoSeleccionado.fecha_expiracion).toLocaleString()}
            </p>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6', color: '#333' }}>
              {comunicadoSeleccionado.contenido}
            </div>
            <div className="modal-actions" style={{ marginTop: '25px' }}>
              <button className="btn-cancelar" onClick={() => setModalVer(false)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR COMUNICADO */}
      {modalEditar && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h3>Editar Comunicado</h3>
            <form onSubmit={handleEditar} className="form-aviso">
              <div className="form-group">
                <label>Título</label>
                <input type="text" name="titulo" value={formData.titulo} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Contenido</label>
                <textarea name="contenido" value={formData.contenido} onChange={handleChange} rows="6" required></textarea>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Fecha Publicación</label>
                  <input type="datetime-local" name="fecha_publicacion" value={formData.fecha_publicacion} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Fecha Expiración</label>
                  <input type="datetime-local" name="fecha_expiracion" value={formData.fecha_expiracion} onChange={handleChange} required />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={() => setModalEditar(false)}>Cancelar</button>
                <button type="submit" className="btn-guardar-user">Guardar Cambios</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Avisos;