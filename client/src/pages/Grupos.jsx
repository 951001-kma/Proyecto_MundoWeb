import React, { useState, useEffect } from 'react';
import './Grupos.css';

const Grupos = () => {
  const [grupos, setGrupos] = useState([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(false);
  const [formData, setFormData] = useState({ id_grupo: null, nombre_grupo: '', capacidad_maxima: 20, anio_academico: new Date().getFullYear() });

  const token = localStorage.getItem('token');

  const cargarGrupos = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/grupos', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setGrupos(data);
    } catch (error) {
      console.error("Error al cargar grupos", error);
    }
  };

  useEffect(() => {
    cargarGrupos();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const abrirModalCrear = () => {
    setFormData({ id_grupo: null, nombre_grupo: '', capacidad_maxima: 20, anio_academico: new Date().getFullYear() });
    setEditando(false);
    setModalAbierto(true);
  };

  const abrirModalEditar = (grupo) => {
    setFormData(grupo);
    setEditando(true);
    setModalAbierto(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editando ? `http://localhost:5000/api/grupos/${formData.id_grupo}` : 'http://localhost:5000/api/grupos';
    const method = editando ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setModalAbierto(false);
        cargarGrupos();
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="grupos-wrapper">
      <div className="grupos-header">
        <h3>Gestión de Grupos y Aulas</h3>
        <button className="btn-nuevo" onClick={abrirModalCrear}>+ Nuevo Grupo</button>
      </div>

      <div className="tabla-grupos-container">
        <table className="tabla-grupos">
          <thead>
            <tr>
              <th>Año Académico</th>
              <th>Nombre del Aula</th>
              <th>Ocupación (Alumnos)</th>
              <th>Vacantes Disponibles</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {grupos.map((grupo) => {
              const ocupados = parseInt(grupo.ocupados);
              const vacantes = grupo.capacidad_maxima - ocupados;
              const porcentajeLleno = (ocupados / grupo.capacidad_maxima) * 100;

              return (
                <tr key={grupo.id_grupo}>
                  <td><strong>{grupo.anio_academico}</strong></td>
                  <td>{grupo.nombre_grupo}</td>
                  <td>
                    {ocupados} / {grupo.capacidad_maxima}
                    <div className="barra-progreso">
                      <div className="progreso" style={{ width: `${porcentajeLleno}%`, backgroundColor: porcentajeLleno > 90 ? '#c0392b' : '#27ae60' }}></div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge-vacantes ${vacantes <= 0 ? 'lleno' : ''}`}>
                      {vacantes <= 0 ? 'SIN VACANTES' : `${vacantes} disponibles`}
                    </span>
                  </td>
                  <td>
                    <button className="btn-edit" onClick={() => abrirModalEditar(grupo)}>Editar</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{editando ? 'Editar Grupo' : 'Nuevo Grupo'}</h3>
            <form onSubmit={handleSubmit} className="user-form">
              <div className="form-group">
                <label>Nombre del Aula/Grupo</label>
                <input type="text" name="nombre_grupo" value={formData.nombre_grupo} onChange={handleChange} required placeholder="Ej. Estrellas, Soles..." />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Capacidad Máxima</label>
                  <input type="number" name="capacidad_maxima" value={formData.capacidad_maxima} onChange={handleChange} required min="1" />
                </div>
                <div className="form-group">
                  <label>Año Académico</label>
                  <input type="number" name="anio_academico" value={formData.anio_academico} onChange={handleChange} required min="2020" max="2100" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={() => setModalAbierto(false)}>Cancelar</button>
                <button type="submit" className="btn-guardar-user">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Grupos;