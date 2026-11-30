import React, { useState, useEffect } from 'react';
import './Solicitudes.css';
import { useNavigate } from 'react-router-dom';

const Solicitudes = () => {
  const [solicitudes, setSolicitudes] = useState([]);
  const [filtro, setFiltro] = useState('todas');
  
  // Estados para el Modal
  const [modalAbierto, setModalAbierto] = useState(false);
  const [errorMensaje, setErrorMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [modalAprobar, setModalAprobar] = useState(false);
  const [solicitudAprobar, setSolicitudAprobar] = useState(null);
  const [observacionAprobar, setObservacionAprobar] = useState('');
  const navigate = useNavigate();

  const [modalEvaluar, setModalEvaluar] = useState(false);
  const [solicitudSeleccionada, setSolicitudSeleccionada] = useState(null);
  const [accionEvaluar, setAccionEvaluar] = useState('aprobada'); // 'aprobada' o 'rechazada'
  const [observacionEvaluar, setObservacionEvaluar] = useState('');

  // Estado del formulario
  const [formData, setFormData] = useState({
    nombres_nino: '',
    apellidos_nino: '',
    fecha_nacimiento_nino: '',
    nombres_apoderado: '',
    apellidos_apoderado: '',
    telefono_contacto: '',
    email_contacto: ''
  });

  const token = localStorage.getItem('token');

  const cargarSolicitudes = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/solicitudes', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSolicitudes(data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => { cargarSolicitudes(); }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMensaje('');
    setGuardando(true);

    try {
      const res = await fetch('http://localhost:5000/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      setModalAbierto(false);
      cargarSolicitudes();
      
      // Limpiar formulario
      setFormData({
        nombres_nino: '', apellidos_nino: '', fecha_nacimiento_nino: '',
        nombres_apoderado: '', apellidos_apoderado: '', telefono_contacto: '', email_contacto: ''
      });
    } catch (error) {
      setErrorMensaje(error.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleAprobar = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5000/api/solicitudes/${solicitudAprobar.id_solicitud}/aprobar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ observaciones_revision: observacionAprobar })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);

      alert(data.message);
      setModalAprobar(false);
      cargarSolicitudes();

      // --- NUEVO: Redirección al formulario de registro ---
      // Guardamos los datos de la solicitud en el localStorage (o en un estado global)
      localStorage.setItem('solicitud_pendiente', JSON.stringify({
        nombres: solicitudAprobar.nombres_nino,
        apellidos: solicitudAprobar.apellidos_nino,
        fecha_nacimiento: solicitudAprobar.fecha_nacimiento_nino,
        nombre_apoderado: `${solicitudAprobar.nombres_apoderado} ${solicitudAprobar.apellidos_apoderado}`,
        telefono: solicitudAprobar.telefono_contacto
      }));
      
      // Navegamos a la ruta de registro de niños
      navigate('/admin/ninos/registrar');

    } catch (error) {
      alert("Error: " + error.message);
    }
  };

  // Mantenemos el PATCH solo para rechazar
  const handleRechazar = async (id) => {
    if (!window.confirm('¿Rechazar esta solicitud?')) return;
    try {
      const res = await fetch(`http://localhost:5000/api/solicitudes/${id}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ estado_solicitud: 'rechazada' })
      });
      if (res.ok) cargarSolicitudes();
    } catch (error) {
      console.error(error);
    }
  };

  const solicitudesFiltradas = solicitudes.filter(sol => {
    if (filtro === 'todas') return true;
    return sol.estado_solicitud === filtro;
  });

const handleEvaluar = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5000/api/solicitudes/${solicitudSeleccionada.id_solicitud}/evaluar`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ 
          estado_solicitud: accionEvaluar,
          observaciones_revision: observacionEvaluar || (accionEvaluar === 'aprobada' ? 'Aprobado' : 'Rechazado')
        })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);

      alert(data.message);
      setModalEvaluar(false);
      cargarSolicitudes();

      // Si fue aprobada, redirigimos al registro de niños con los datos
      if (accionEvaluar === 'aprobada') {
        localStorage.setItem('solicitud_pendiente', JSON.stringify({
          nombres: solicitudSeleccionada.nombres_nino,
          apellidos: solicitudSeleccionada.apellidos_nino,
          fecha_nacimiento: solicitudSeleccionada.fecha_nacimiento_nino,
          nombre_apoderado: `${solicitudSeleccionada.nombres_apoderado} ${solicitudSeleccionada.apellidos_apoderado}`,
          telefono: solicitudSeleccionada.telefono_contacto
        }));
        navigate('/admin/ninos/registrar');
      }

    } catch (error) {
      alert("Error: " + error.message);
    }
  };



  return (
    <div className="solicitudes-wrapper">
      <div className="solicitudes-header">
        <h3>Solicitudes de Vacantes</h3>
        <div style={{ display: 'flex', gap: '15px' }}>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)} className="select-filtro-sol">
            <option value="todas">Todas las solicitudes</option>
            <option value="recibida">Nuevas (Recibidas)</option>
            <option value="evaluacion">En Evaluación</option>
            <option value="aprobada">Aprobadas</option>
            <option value="rechazada">Rechazadas</option>
          </select>
          <button className="btn-nueva-solicitud" onClick={() => setModalAbierto(true)}>
            + Nueva Solicitud
          </button>
        </div>
      </div>

      <div className="tabla-solicitudes-container">
        <table className="tabla-solicitudes">
          <thead>
            <tr>
              <th>Código</th>
              <th>Niño(a)</th>
              <th>Apoderado</th>
              <th>Contacto</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {solicitudesFiltradas.length === 0 ? (
              <tr><td colSpan="7" style={{textAlign: 'center', padding: '20px'}}>No hay solicitudes registradas.</td></tr>
            ) : (
              solicitudesFiltradas.map(sol => (
                <tr key={sol.id_solicitud}>
                  <td><strong>{sol.codigo_solicitud}</strong></td>
                  <td>{sol.nombres_nino} {sol.apellidos_nino}</td>
                  <td>{sol.nombres_apoderado} {sol.apellidos_apoderado}</td>
                  <td>
                    {sol.telefono_contacto}<br/>
                    <small style={{color: '#888'}}>{sol.email_contacto}</small>
                  </td>
                  <td>{new Date(sol.fecha_solicitud).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge-estado ${sol.estado_solicitud}`}>
                      {sol.estado_solicitud.replace('_', ' ')}
                    </span>
                  </td>
                   <td>
                    {/* 1. Si está recibida, mostramos los botones */}
                    {sol.estado_solicitud === 'recibida' && (
                      <>
                        <button 
                          className="btn-aprobar" 
                          onClick={() => {
                            setSolicitudSeleccionada(sol);
                            setAccionEvaluar('aprobada');
                            setObservacionEvaluar('');
                            setModalEvaluar(true);
                          }}
                        >
                          Aprobar
                        </button>
                        <button 
                          className="btn-rechazar" 
                          onClick={() => {
                            setSolicitudSeleccionada(sol);
                            setAccionEvaluar('rechazada');
                            setObservacionEvaluar('');
                            setModalEvaluar(true);
                          }}
                        >
                          Rechazar
                        </button>
                      </>
                    )}
                    
                    {/* 2. Si está aprobada, mostramos el estado y quién lo hizo */}
                    {sol.estado_solicitud === 'aprobada' && (
                      <div style={{ fontSize: '0.8rem', color: '#27ae60', fontWeight: 'bold' }}>
                        ✅ Aprobada<br/>
                        {/* AQUÍ VA EL SPAN CON EL TOOLTIP */}
                        <span 
                          title={`Observación: ${sol.observaciones_revision || 'Ninguna'}`}
                          style={{ fontWeight: 'normal', color: '#666', fontSize: '0.75rem', cursor: 'help' }}
                        >
                          Por: {sol.nombre_evaluador || 'Admin'}
                        </span>
                      </div>
                    )}
                    
                    {/* 3. Si está rechazada, mostramos el estado y quién lo hizo */}
                    {sol.estado_solicitud === 'rechazada' && (
                      <div style={{ fontSize: '0.8rem', color: '#c0392b', fontWeight: 'bold' }}>
                        ❌ Rechazada<br/>
                        {/* AQUÍ VA EL SPAN CON EL TOOLTIP */}
                        <span 
                          title={`Observación: ${sol.observaciones_revision || 'Ninguna'}`}
                          style={{ fontWeight: 'normal', color: '#666', fontSize: '0.75rem', cursor: 'help' }}
                        >
                          Por: {sol.nombre_evaluador || 'Admin'}
                        </span>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL DE NUEVA SOLICITUD */}
      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h3>Registrar Nueva Solicitud de Vacante</h3>
            {errorMensaje && <div className="error-msg">{errorMensaje}</div>}

            <form onSubmit={handleSubmit} className="user-form">
              
              <p style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: '#1f497d', fontWeight: 'bold' }}>Datos del Niño</p>
              <div className="form-row">
                <div className="form-group">
                  <label>Nombres *</label>
                  <input type="text" name="nombres_nino" value={formData.nombres_nino} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Apellidos *</label>
                  <input type="text" name="apellidos_nino" value={formData.apellidos_nino} onChange={handleChange} required />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: '15px' }}>
                <label>Fecha de Nacimiento *</label>
                <input type="date" name="fecha_nacimiento_nino" value={formData.fecha_nacimiento_nino} onChange={handleChange} required />
              </div>

              <hr style={{ margin: '15px 0', border: '0', borderTop: '1px solid #eee' }} />
              <p style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: '#1f497d', fontWeight: 'bold' }}>Datos del Apoderado</p>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Nombres *</label>
                  <input type="text" name="nombres_apoderado" value={formData.nombres_apoderado} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Apellidos *</label>
                  <input type="text" name="apellidos_apoderado" value={formData.apellidos_apoderado} onChange={handleChange} required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Teléfono *</label>
                  <input type="text" name="telefono_contacto" value={formData.telefono_contacto} onChange={handleChange} required maxLength="9" />
                </div>
                <div className="form-group">
                  <label>Correo Electrónico *</label>
                  <input type="email" name="email_contacto" value={formData.email_contacto} onChange={handleChange} required />
                </div>
              </div>

              <div className="modal-actions" style={{ marginTop: '20px' }}>
                <button type="button" className="btn-cancelar" onClick={() => setModalAbierto(false)}>Cancelar</button>
                <button type="submit" className="btn-guardar-user" disabled={guardando}>
                  {guardando ? 'Registrando...' : 'Registrar Solicitud'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

       {/* MODAL DE EVALUACIÓN (APROBAR/RECHAZAR) */}
      {modalEvaluar && solicitudSeleccionada && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ color: accionEvaluar === 'aprobada' ? '#27ae60' : '#c0392b' }}>
              {accionEvaluar === 'aprobada' ? 'Aprobar Solicitud' : 'Rechazar Solicitud'}
            </h3>
            
            <p style={{ marginBottom: '15px', color: '#666' }}>
              Solicitud de: <strong>{solicitudSeleccionada.nombres_nino} {solicitudSeleccionada.apellidos_nino}</strong>
            </p>
            
            <form onSubmit={handleEvaluar} className="user-form">
              <div className="form-group">
                <label>Observaciones de la revisión (Opcional)</label>
                <textarea 
                  value={observacionEvaluar} 
                  onChange={(e) => setObservacionEvaluar(e.target.value)}
                  rows="3"
                  placeholder={accionEvaluar === 'aprobada' ? "Ej. Documentos verificados..." : "Ej. No cumple con la edad requerida..."}
                ></textarea>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={() => setModalEvaluar(false)}>Cancelar</button>
                <button 
                  type="submit" 
                  className="btn-guardar-user" 
                  style={{ backgroundColor: accionEvaluar === 'aprobada' ? '#27ae60' : '#c0392b' }}
                >
                  Confirmar {accionEvaluar === 'aprobada' ? 'Aprobación' : 'Rechazo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Solicitudes;