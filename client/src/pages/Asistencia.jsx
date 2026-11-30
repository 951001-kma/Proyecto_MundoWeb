import React, { useState, useEffect } from 'react';
import './Asistencia.css';

const Asistencia = () => {
  const [ninos, setNinos] = useState([]);
  const [grupos, setGrupos] = useState([]);
  
  // Estados para los filtros
  const [idGrupo, setIdGrupo] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [observacionAbierta, setObservacionAbierta] = useState(null);

  const token = localStorage.getItem('token');
  const usuarioLogueado = JSON.parse(localStorage.getItem('usuario'));
  const [filaEditando, setFilaEditando] = useState(null);
  const hayEdiciones = filaEditando !== null;
  const asistenciaCompleta = ninos.length > 0 && ninos.every(n => n.hora_registro !== null);

  // 1. Cargar los grupos disponibles al montar el componente
  useEffect(() => {
    const cargarGrupos = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/grupos', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setGrupos(data);
        // Si hay grupos, seleccionamos el primero por defecto
        if (data.length > 0) setIdGrupo(data[0].id_grupo);
      } catch (error) {
        console.error("Error al cargar grupos", error);
      }
    };
    cargarGrupos();
  }, []);

  // 2. Cargar la asistencia cada vez que cambie el grupo o la fecha
  useEffect(() => {
    if (!idGrupo) return; // No buscar si no hay grupo seleccionado

    const cargarAsistencia = async () => {
      setCargando(true);
      try {
        const res = await fetch(`http://localhost:5000/api/asistencia/grupo/${idGrupo}/fecha/${fecha}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setNinos(data);
      } catch (error) {
        console.error("Error al cargar asistencia:", error);
      } finally {
        setCargando(false);
      }
    };
    cargarAsistencia();
  }, [idGrupo, fecha]);

  // 3. Cambiar el estado de un niño localmente
  const cambiarEstado = (id_nino, nuevoEstado) => {
    setNinos(ninos.map(nino => 
      nino.id_nino === id_nino ? { ...nino, estado_asistencia: nuevoEstado } : nino
    ));
  };

  // 4. Guardar la asistencia en el backend
  const handleGuardar = async () => {
    if (ninos.length === 0) return alert('No hay niños para guardar.');
    
    setGuardando(true);
    const registrosParaEnviar = ninos.map(n => ({
      id_nino: n.id_nino,
      estado_asistencia: n.estado_asistencia,
      observacion: n.observacion || null
    }));

    try {
      const res = await fetch('http://localhost:5000/api/asistencia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ 
          id_grupo: idGrupo, 
          fecha: fecha, 
          id_usuario_registra: usuarioLogueado.id, // Usamos el ID del usuario logueado
          registros: registrosParaEnviar 
        }),
      });

      if (res.ok) {
        alert('¡Asistencia guardada con éxito!');
        setFilaEditando(null); 
        const resAsistencia = await fetch(`http://localhost:5000/api/asistencia/grupo/${idGrupo}/fecha/${fecha}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const dataAsistencia = await resAsistencia.json();
        setNinos(dataAsistencia);

      } else {
        const errorData = await res.json();
        alert(`Error: ${errorData.error}`);
      }
    } catch (error) {
      console.error("Error al guardar:", error);
      alert('Error de conexión con el servidor');
    } finally {
      setGuardando(false);
    }
  };

  const handleObservacionChange = (id_nino, texto) => {
    setNinos(ninos.map(nino => 
      nino.id_nino === id_nino ? { ...nino, observacion: texto } : nino
    ));
  };

  const formatearHora = (fechaString) => {
    if (!fechaString) return null;
    
    const fecha = new Date(fechaString);
    
    // Opción 1: Mostrar solo la hora si es el mismo día
    const hoy = new Date();
    const esHoy = fecha.getDate() === hoy.getDate() && 
                  fecha.getMonth() === hoy.getMonth() && 
                  fecha.getFullYear() === hoy.getFullYear();

    if (esHoy) {
      return fecha.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    }
    
    // Opción 2: Mostrar fecha y hora completa si fue otro día (Justificación)
    return fecha.toLocaleString('es-PE', { 
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit' 
    });
  };

const handleGuardarJustificacion = async (nino) => {
    if (!nino.id_asistencia) return alert("No hay un registro base para justificar. Por favor, guarda la asistencia primero.");

    try {
      const res = await fetch(`http://localhost:5000/api/asistencia/${nino.id_asistencia}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ 
          estado_asistencia: nino.estado_asistencia,
          observacion: nino.observacion,
          id_usuario_registra: usuarioLogueado.id
        })
      });

      if (res.ok) {
        alert('Justificación guardada correctamente.');
        setFilaEditando(null); // Cerramos el modo edición
        
        // Recargar la tabla para ver los cambios y la nueva hora
        const resAsistencia = await fetch(`http://localhost:5000/api/asistencia/grupo/${idGrupo}/fecha/${fecha}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const dataAsistencia = await resAsistencia.json();
        setNinos(dataAsistencia);
      } else {
        const errorData = await res.json();
        alert(`Error: ${errorData.error}`);
      }
    } catch (error) {
      console.error(error);
      alert('Error de conexión');
    }
  };

  return (
    <div className="asistencia-wrapper">
      {/* FILTROS */}
      <div className="filtros-container" style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
        <select 
          className="select-filtro" 
          value={idGrupo} 
          onChange={(e) => setIdGrupo(e.target.value)}
        >
          <option value="">-- Seleccione un Aula --</option>
          {grupos.map(g => (
            <option key={g.id_grupo} value={g.id_grupo}>
              {g.nombre_grupo} ({g.anio_academico})
            </option>
          ))}
        </select>
        
        <input 
          type="date" 
          className="input-fecha" 
          value={fecha} 
          onChange={(e) => setFecha(e.target.value)} 
        />
      </div>

      {/* TABLA DE ASISTENCIA */}
      <div className="tabla-card">
        <div className="tabla-header">
          <div className="col-nombre">Niño(a)</div>
          <div className="col-estado">Presente</div>
          <div className="col-estado">Tardanza</div>
          <div className="col-estado">Ausente</div>
          <div className="col-acciones">Acciones</div>
          <div className="col-hora">Hora Registro</div>
        </div>
        
        <div className="tabla-body">
          {cargando ? (
            <div style={{ padding: '20px', textAlign: 'center' }}>Cargando asistencia...</div>
          ) : ninos.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              No hay niños matriculados en este grupo.
            </div>
          ) : (
            ninos.map((nino) => {
              const yaRegistrado = nino.hora_registro !== null;
              // La fila está bloqueada SOLO si ya está registrado Y NO estamos editando esa fila
              const estaBloqueado = yaRegistrado && filaEditando !== nino.id_nino;

              return (
                <React.Fragment key={nino.id_nino}>
                  <div className={`tabla-row ${estaBloqueado ? 'fila-bloqueada' : ''}`}>
                    
                    <div className="col-nombre">{nino.nombre_completo}</div>
                    
                    {/* Botones de asistencia (se deshabilitan si está bloqueado) */}
                    <div className="col-estado">
                      <button 
                        disabled={estaBloqueado}
                        className={`circulo-btn presente ${nino.estado_asistencia === 'presente' ? 'activo' : ''}`} 
                        onClick={() => cambiarEstado(nino.id_nino, 'presente')}
                      ></button>
                    </div>
                    <div className="col-estado">
                      <button 
                        disabled={estaBloqueado}
                        className={`circulo-btn tardanza ${nino.estado_asistencia === 'tardanza' ? 'activo' : ''}`} 
                        onClick={() => cambiarEstado(nino.id_nino, 'tardanza')}
                      ></button>
                    </div>
                    <div className="col-estado">
                      <button 
                        disabled={estaBloqueado}
                        className={`circulo-btn ausente ${nino.estado_asistencia === 'ausente' ? 'activo' : ''}`} 
                        onClick={() => cambiarEstado(nino.id_nino, 'ausente')}
                      ></button>
                    </div>

                    <div className="col-acciones">
                      <button 
                        disabled={estaBloqueado}
                        className={`btn-nota ${nino.observacion ? 'tiene-nota' : ''}`}
                        onClick={() => setObservacionAbierta(observacionAbierta === nino.id_nino ? null : nino.id_nino)}
                      >
                        {nino.observacion ? '📝 Ver nota' : '✏️ Añadir nota'}
                      </button>
                    </div>

                    {/* COLUMNA DE HORA Y EDICIÓN */}
                    <div className="col-hora" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px' }}>
                      {yaRegistrado ? (
                        <>
                          <span className="hora-guardada" title={nino.hora_registro}>
                             {formatearHora(nino.hora_registro)}
                          </span>
                          
                          {filaEditando === nino.id_nino ? (
                            // Botones en modo edición
                            <div style={{ display: 'flex', gap: '5px' }}>
                              <button 
                                className="btn-justificar" 
                                style={{ backgroundColor: '#27ae60', color: 'white', borderColor: '#27ae60' }}
                                onClick={() => handleGuardarJustificacion(nino)}
                              >
                                💾 Guardar
                              </button>
                              <button 
                                className="btn-justificar" 
                                onClick={() => setFilaEditando(null)}
                              >
                                ❌ Cancelar
                              </button>
                            </div>
                          ) : (
                            // Botón normal
                            <button 
                              className="btn-justificar"
                              onClick={() => setFilaEditando(nino.id_nino)}
                            >
                              ✏️ Editar
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="hora-pendiente">Pendiente</span>
                      )}
                    </div>
                  </div>

                  {/* Panel de observación*/}
                  {observacionAbierta === nino.id_nino && (
                    <div className="fila-observacion">
                      <textarea 
                        placeholder="Escribe una observación (ej. llegó con fiebre, retirado antes...)"
                        value={nino.observacion || ''}
                        onChange={(e) => handleObservacionChange(nino.id_nino, e.target.value)}
                        rows="2"
                        disabled={estaBloqueado}
                      ></textarea>
                    </div>
                  )}
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>

      {/* FOOTER */}
      <div className="asistencia-footer">
        <p className="leyenda"> </p>
        <button 
          className={`btn-guardar ${asistenciaCompleta ? 'btn-completado' : ''}`}
          onClick={handleGuardar} 
          // Se bloquea si: está guardando, no hay niños, hay una fila editándose, o la asistencia ya está completa
          disabled={guardando || ninos.length === 0 || filaEditando !== null || asistenciaCompleta}
        >
          {asistenciaCompleta 
            ? '✅ Asistencia Completa' 
            : guardando 
              ? 'Guardando...' 
              : 'Guardar asistencia del día'}
        </button>
      </div>
    </div>
  );
};

export default Asistencia;