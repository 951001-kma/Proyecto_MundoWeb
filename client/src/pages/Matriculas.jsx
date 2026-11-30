import React, { useState, useEffect } from 'react';
import Grupos from './Grupos';
import Solicitudes from './Solicitudes';
import './Matriculas.css';

const Matriculas = () => {
      // 1. Estado para controlar la pestaña activa
const [pestanaActiva, setPestanaActiva] = useState('matriculas');

  // 2. Estados para la vista de Matrículas
  const [matriculas, setMatriculas] = useState([]);
  const [ninosDisponibles, setNinosDisponibles] = useState([]);
  const [grupos, setGrupos] = useState([]);
  
  const [modalAbierto, setModalAbierto] = useState(false);
  const [errorMensaje, setErrorMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [anioBusqueda, setAnioBusqueda] = useState(new Date().getFullYear());

  const [formData, setFormData] = useState({ id_nino: '', id_grupo: '', anio_academico: new Date().getFullYear() });

  const token = localStorage.getItem('token');

const cargarDatos = async () => {
    try {
      const [resMatriculas, resNinos, resGrupos] = await Promise.all([
        // Enviamos el año a las 3 rutas
        fetch(`http://localhost:5000/api/matriculas?anio=${anioBusqueda}`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`http://localhost:5000/api/matriculas/disponibles?anio=${anioBusqueda}`, { headers: { 'Authorization': `Bearer ${token}` } }),
        // El backend ahora espera el año en la URL
        fetch(`http://localhost:5000/api/grupos?anio=${anioBusqueda}`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      const dataMatriculas = await resMatriculas.json();
      const dataNinos = await resNinos.json();
      const dataGrupos = await resGrupos.json();

      // Si el backend devuelve un error, lo mostramos en consola para saber qué pasa
      if (dataMatriculas.error) console.error("Error matrículas:", dataMatriculas.error);
      if (dataNinos.error) console.error("Error niños:", dataNinos.error);
      if (dataGrupos.error) console.error("Error grupos:", dataGrupos.error);

      setMatriculas(Array.isArray(dataMatriculas) ? dataMatriculas : []);
      setNinosDisponibles(Array.isArray(dataNinos) ? dataNinos : []);
      setGrupos(Array.isArray(dataGrupos) ? dataGrupos : []);
      
    } catch (error) {
      console.error("Error en fetch:", error);
    }
  };

useEffect(() => {
    cargarDatos();
  }, [anioBusqueda]); // Se ejecuta cada vez que cambia el año

  // (Necesitamos agregar el GET /api/matriculas al backend, lo haremos en el paso 4)
  const abrirModal = () => {
    setFormData({ 
      id_nino: '', 
      id_grupo: '', 
      anio_academico: anioBusqueda // <-- Usamos el año seleccionado
    });
    setErrorMensaje('');
    setModalAbierto(true);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMensaje('');
    setGuardando(true);

    try {
      const res = await fetch('http://localhost:5000/api/matriculas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      setModalAbierto(false);
      cargarDatos(); 
      
      // Mensaje de éxito personalizado
      alert(`✅ ${data.message}. Se ha generado la cuota de matrícula en el módulo de Pagos.`);
      
    } catch (error) {
      setErrorMensaje(error.message);
    } finally {
      setGuardando(false);
    }
  };

   return (
    <div className="modulo-matriculas-wrapper">
      {/* PESTAÑAS DE NAVEGACIÓN */}
      <div className="tabs-header">
        <button 
          className={`tab-btn ${pestanaActiva === 'matriculas' ? 'active' : ''}`}
          onClick={() => setPestanaActiva('matriculas')}
        >
          Listado de Matrículas
        </button>
        <button 
          className={`tab-btn ${pestanaActiva === 'grupos' ? 'active' : ''}`}
          onClick={() => setPestanaActiva('grupos')}
        >
          Gestión de Grupos / Aulas
        </button>
        <button className={`tab-btn ${pestanaActiva === 'solicitudes' ? 'active' : ''}`} 
        onClick={() => setPestanaActiva('solicitudes')}
        >
            Solicitudes de Vacantes
        </button>
      </div>

      {/* CONTENIDO CONDICIONAL */}
      <div className="tab-content">
        {pestanaActiva === 'matriculas' ? (
          
          // --- VISTA DE MATRÍCULAS ---
          <div className="matriculas-wrapper">
            <div className="matriculas-header">
              <h3>Gestión de Matrículas</h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <select 
                  value={anioBusqueda} 
                  onChange={(e) => setAnioBusqueda(parseInt(e.target.value))}
                  className="select-anio"
                >
                  <option value={new Date().getFullYear()}>Año {new Date().getFullYear()}</option>
                  <option value={new Date().getFullYear() + 1}>Año {new Date().getFullYear() + 1}</option>
                  <option value={new Date().getFullYear() + 2}>Año {new Date().getFullYear() + 2}</option>
                </select>
                <button className="btn-nuevo-matricula" onClick={abrirModal}>+ Nueva Matrícula</button>
              </div>
            </div>

            <div className="tabla-matriculas-container">
              <table className="tabla-matriculas">
                <thead>
                  <tr>
                    <th>Niño(a)</th>
                    <th>Aula / Grupo</th>
                    <th>Año</th>
                    <th>Fecha de Matrícula</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {matriculas.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '30px' }}>No hay matrículas registradas.</td></tr>
                  ) : (
                    matriculas.map(mat => (
                      <tr key={mat.id_matricula}>
                        <td><strong>{mat.nino_nombres} {mat.nino_apellidos}</strong></td>
                        <td>{mat.nombre_grupo}</td>
                        <td>{mat.anio_academico}</td>
                        <td>{new Date(mat.fecha_matricula).toLocaleDateString()}</td>
                        <td>
                          <span className={`status-matricula ${mat.estado_matricula}`}>{mat.estado_matricula}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* MODAL DE MATRÍCULA */}
            {modalAbierto && (
              <div className="modal-overlay">
                <div className="modal-content">
                  <h3>Registrar Nueva Matrícula</h3>
                  {errorMensaje && <div className="error-msg">{errorMensaje}</div>}

                  <form onSubmit={handleSubmit} className="user-form">
                    <div className="form-group">
                      <label>Seleccionar Niño</label>
                      <select name="id_nino" value={formData.id_nino} onChange={handleChange} required>
                        <option value="">-- Seleccione un niño --</option>
                        {ninosDisponibles.map(n => (
                        <option key={n.id_nino} value={n.id_nino}>
                        {n.apellidos}, {n.nombres} {n.estado_expediente === 'retirado' ? '(Retirado - Reinscribir)' : ''}
                        </option>
                      ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Seleccionar Aula / Grupo</label>
                      <select name="id_grupo" value={formData.id_grupo} onChange={handleChange} required>
                        <option value="">-- Seleccione un aula --</option>
                        {grupos.map(g => {
                          const vacantes = g.capacidad_maxima - parseInt(g.ocupados);
                          return (
                            <option key={g.id_grupo} value={g.id_grupo} disabled={vacantes <= 0}>
                              {g.nombre_grupo} ({vacantes > 0 ? `${vacantes} vacantes` : 'Sin vacantes'})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Año Académico</label>
                      <input type="number" name="anio_academico" value={formData.anio_academico} onChange={handleChange} required min="2020" max="2100" />
                    </div>

                    <div className="modal-actions">
                      <button type="button" className="btn-cancelar" onClick={() => setModalAbierto(false)}>Cancelar</button>
                      <button type="submit" className="btn-guardar-user" disabled={guardando}>
                        {guardando ? 'Guardando...' : 'Guardar Matrícula'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
          
          // --- VISTA DE GRUPOS (Se renderiza el componente importado) ---
          ) : pestanaActiva === 'grupos' ? (
          <Grupos />
        ) : (
          <Solicitudes />
        )}
      </div>
    </div>
  );
};
export default Matriculas;