import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Ninos.css';

const Ninos = () => {
  const [ninos, setNinos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('activo');
  
  // Estados para el Modal de Edición
  const [modalAbierto, setModalAbierto] = useState(false);
  const [formData, setFormData] = useState(null);
  const [errorMensaje, setErrorMensaje] = useState('');

  const token = localStorage.getItem('token');

  const calcularEdad = (fechaNacimiento) => {
    const hoy = new Date();
    const cumple = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - cumple.getFullYear();
    const mes = hoy.getMonth() - cumple.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < cumple.getDate())) edad--;
    return `${edad} años`;
  };

   const cargarNinos = async (terminoBusqueda = '', estadoActual = filtroEstado) => {
    try {
      const res = await fetch(`http://localhost:5000/api/ninos?buscar=${terminoBusqueda}&estado=${estadoActual}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setNinos(data);
    } catch (error) {
      console.error("Error al cargar niños:", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    // Temporizador para evitar buscar en cada tecla presionada
    const delayDebounceFn = setTimeout(() => {
      cargarNinos(busqueda, filtroEstado);
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [busqueda, filtroEstado]);

  // Abrir modal y cargar datos del niño seleccionado
  const handleEditar = async (id_nino) => {
    setErrorMensaje('');
    try {
      const res = await fetch(`http://localhost:5000/api/ninos/${id_nino}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      
      // Formateamos la fecha a YYYY-MM-DD para el input type="date"
      const fechaFormateada = new Date(data.fecha_nacimiento).toISOString().split('T')[0];
      
      setFormData({ 
        ...data,
        fecha_nacimiento: fechaFormateada,
        estado_expediente: data.estado_expediente ? data.estado_expediente : 'activo'
      });
      setModalAbierto(true);
    } catch (error) {
      alert("Error al cargar los datos del niño");
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://localhost:5000/api/ninos/${formData.id_nino}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);

      setModalAbierto(false);
      cargarNinos(); // Recargar tabla
    } catch (error) {
      setErrorMensaje(error.message);
    }
  };

    const handleRetirar = async (id_nino) => {
    if (!window.confirm('¿Estás seguro de que deseas retirar a este niño? No se borrará de la base de datos, pero ya no aparecerá como activo.')) return;

    try {
      const res = await fetch(`http://localhost:5000/api/ninos/${id_nino}/estado`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ estado_expediente: 'retirado' })
      });

      if (res.ok) {
        setModalAbierto(false);
        cargarNinos(); // Recargar la tabla
      } else {
        alert('Error al retirar al niño');
      }
    } catch (error) {
      console.error(error);
      alert('Error de conexión');
    }
  };


  if (cargando) return <div>Cargando listado...</div>;

  return (
    <div className="ninos-wrapper">
      <div className="ninos-header">
         <h3>Listado de Niños <span style={{fontSize: '0.8rem', color: '#888', fontWeight: 'normal'}}>(últimos 50 registros)</span></h3>
        <Link to="/admin/ninos/registrar" className="btn-nuevo-nino">+ Registrar Niño</Link>
      </div>
        
        {/* BARRA DE BÚSQUEDA */}
      <div className="search-container" style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
        <input 
          type="text" 
          placeholder="Buscar por nombre del niño o DNI del apoderado..." 
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="input-buscar"
          style={{ flex: 1 }}
        />

        <select 
          value={filtroEstado} 
          onChange={(e) => setFiltroEstado(e.target.value)}
          className="select-filtro-estado"
        >
          <option value="activo">Solo Activos</option>
          <option value="retirado">Retirados</option>
          <option value="egresado">Egresados</option>
          <option value="todos">Todos los estados</option>
        </select>
      </div>


      <div className="tabla-ninos-container">
        <table className="tabla-ninos">
          <thead>
            <tr>
              <th>Niño(a)</th>
              <th>Edad</th>
              <th>Apoderado Principal</th>
              <th>DNI Apoderado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {ninos.length === 0 ? (
              <tr>
                {/* AQUÍ ESTÁ EL MENSAJE DE TABLA VACÍA */}
                <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: '#666' }}>
                  {busqueda ? 'No se encontraron niños que coincidan con la búsqueda.' : 'No hay niños registrados aún.'}
                </td>
              </tr>
                ) : 
            ninos.map((nino) => (
              <tr key={nino.id_nino}>
                <td><strong>{nino.nombres} {nino.apellidos}</strong></td>
                <td>{calcularEdad(nino.fecha_nacimiento)}</td>
                <td>{nino.nombre_apoderado || 'No asignado'}</td>
                <td>{nino.dni_apoderado || '-'}</td>
                <td>
                  <button className="btn-edit" onClick={() => handleEditar(nino.id_nino)}>Editar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL DE EDICIÓN */}
      {modalAbierto && formData && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h3>Editar Datos del Niño</h3>
            
            {errorMensaje && <div className="error-msg">{errorMensaje}</div>}

            <form onSubmit={handleSubmit} className="user-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Nombres del Niño</label>
                  <input type="text" name="nombres" value={formData.nombres} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Apellidos del Niño</label>
                  <input type="text" name="apellidos" value={formData.apellidos} onChange={handleChange} required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Fecha de Nacimiento</label>
                  <input type="date" name="fecha_nacimiento" value={formData.fecha_nacimiento} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Género</label>
                  <select name="genero" value={formData.genero} onChange={handleChange}>
                    <option value="F">Femenino</option>
                    <option value="M">Masculino</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Fecha de Nacimiento</label>
                  <input type="date" name="fecha_nacimiento" value={formData.fecha_nacimiento} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Género</label>
                  <select name="genero" value={formData.genero} onChange={handleChange}>
                    <option value="F">Femenino</option>
                    <option value="M">Masculino</option>
                  </select>
                </div>
              </div>

              {/*Selector de Estado del Expediente */}
              <div className="form-group" style={{ marginTop: '10px' }}>
                <label>Estado del Expediente</label>
                <select name="estado_expediente" value={formData.estado_expediente || 'activo'} onChange={handleChange}>
                  <option value="activo">Activo (En el colegio)</option>
                  <option value="retirado">Retirado (Ya no asiste)</option>
                  <option value="egresado">Egresado (Terminó estudios)</option>
                </select>
              </div>

              <hr style={{ margin: '15px 0', border: '0', borderTop: '1px solid #eee' }} />
              <p style={{ margin: '0 0 15px 0', fontSize: '1rem', color: '#1f497d', fontWeight: 'bold' }}>Datos del Apoderado Principal</p>

            {/* Fila 1: Nombres y Apellidos */}
              <div className="form-row">
                <div className="form-group">
                  <label>Nombres Apoderado</label>
                  <input type="text" name="nombres_apoderado" value={formData.nombres_apoderado || ''} onChange={handleChange} />
                </div>
                <div className="form-group">
                  <label>Apellidos Apoderado</label>
                  <input type="text" name="apellidos_apoderado" value={formData.apellidos_apoderado || ''} onChange={handleChange} />
                </div>
              </div>

             {/* Fila 2: Documento */}
              <div className="form-row">
                <div className="form-group">
                  <label>Tipo de Documento</label>
                  <select name="tipo_documento_apoderado" value={formData.tipo_documento_apoderado || 'DNI'} onChange={handleChange}>
                    <option value="DNI">DNI</option>
                    <option value="Carnet de Extranjería">Carnet de Extranjería</option>
                    <option value="Pasaporte">Pasaporte</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Número de Documento</label>
                  <input type="text" name="dni_apoderado" value={formData.dni_apoderado || ''} onChange={handleChange} maxLength="12" />
                </div>
              </div>

            {/* Fila 3: Contacto */}
              <div className="form-row">
                <div className="form-group">
                  <label>Teléfono</label>
                  <input type="text" name="telefono" value={formData.telefono || ''} onChange={handleChange} maxLength="9" />
                </div>
                <div className="form-group">
                  <label>Correo Electrónico</label>
                  <input type="email" name="email_apoderado" value={formData.email_apoderado || ''} onChange={handleChange} />
                </div>
              </div>

              {/* Fila 4: Dirección */}
              <div className="form-group">
                <label>Dirección</label>
                <input type="text" name="direccion_apoderado" value={formData.direccion_apoderado || ''} onChange={handleChange} placeholder="Av. Los Álamos 123..." />
              </div>


              <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
                {/* Botón de Retirar (a la izquierda) */}
                <button 
                  type="button" 
                  className="btn-cancelar" 
                  style={{ backgroundColor: '#f8d7da', color: '#721c24', border: '1px solid #f5c6cb' }}
                  onClick={() => handleRetirar(formData.id_nino)}
                >
                  Retirar Niño
                </button>

                {/* Botones de Guardar (a la derecha) */}
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="btn-cancelar" onClick={() => setModalAbierto(false)}>Cancelar</button>
                  <button type="submit" className="btn-guardar-user">Guardar Cambios</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Ninos;