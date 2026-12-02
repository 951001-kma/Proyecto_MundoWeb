import React, { useState, useEffect } from 'react';
import './Reportes.css';

const Reportes = () => {
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(false);
  
  // Estados para los filtros
  const [fechaInicio, setFechaInicio] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);
  const [anio, setAnio] = useState(new Date().getFullYear());

  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('usuario');
  const usuario = userStr ? JSON.parse(userStr) : null;
  const isAdmin = usuario?.id_rol === 1;

  const generarReporte = async () => {
    setCargando(true);
    try {
      const res = await fetch(`http://localhost:5000/api/reportes?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}&anio=${anio}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setData(result);
    } catch (error) {
      alert("Error: " + error.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    generarReporte();
  }, []);

  return (
    <div className="reportes-wrapper">
      <div className="reportes-header">
        <h2>Generador de Reportes</h2>
        <button className="btn-exportar" onClick={() => window.print()}>🖨️ Exportar a PDF</button>
      </div>

      {/* FILTROS */}
      <div className="reportes-filtros">
        <div className="form-group">
          <label>Fecha Inicio</label>
          <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Fecha Fin</label>
          <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
        </div>
        {isAdmin && (
          <div className="form-group">
            <label>Año Matrículas</label>
            <input type="number" value={anio} onChange={(e) => setAnio(e.target.value)} />
          </div>
        )}
        <button className="btn-generar" onClick={generarReporte} disabled={cargando}>
          {cargando ? 'Generando...' : 'Generar Reporte'}
        </button>
      </div>

      {cargando ? (
        <p style={{ textAlign: 'center', marginTop: '20px' }}>Calculando datos...</p>
      ) : data && (
        <div className="reportes-contenido">
          
          {/* REPORTE DE ASISTENCIA */}
          <div className="reporte-seccion">
            <h3>Resumen de Asistencia ({data.rangoFechas.inicio} al {data.rangoFechas.fin})</h3>
            <div className="stats-grid-reporte">
              <div className="stat-card-rep border-green">
                <p className="stat-title">Presentes</p>
                <p className="stat-value">{data.asistencia.presentes}</p>
              </div>
              <div className="stat-card-rep border-yellow">
                <p className="stat-title">Tardanzas</p>
                <p className="stat-value">{data.asistencia.tardanzas}</p>
              </div>
              <div className="stat-card-rep border-red">
                <p className="stat-title">Ausentes</p>
                <p className="stat-value">{data.asistencia.ausentes}</p>
              </div>
              <div className="stat-card-rep border-blue">
                <p className="stat-title">% Asistencia Total</p>
                <p className="stat-value">{data.asistencia.porcentaje}%</p>
              </div>
            </div>
          </div>

          {/* REPORTES EXCLUSIVOS DEL ADMIN */}
          {isAdmin && (
            <>
              {/* REPORTE DE PAGOS */}
              <div className="reporte-seccion">
                <h3>Estado Financiero</h3>
                <div className="stats-grid-reporte" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  <div className="stat-card-rep border-green">
                    <p className="stat-title">Total Recaudado</p>
                    <p className="stat-value">S/ {data.pagos.recaudado.toFixed(2)}</p>
                  </div>
                  <div className="stat-card-rep border-red">
                    <p className="stat-title">Deuda Pendiente Total</p>
                    <p className="stat-value">S/ {data.pagos.pendiente.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* REPORTE DE MATRÍCULAS */}
              <div className="reporte-seccion">
                <h3>Ocupación de Aulas ({anio})</h3>
                <table className="tabla-reporte">
                  <thead>
                    <tr>
                      <th>Aula</th>
                      <th>Capacidad</th>
                      <th>Ocupados</th>
                      <th>Vacantes</th>
                      <th>Ocupación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.matriculas.map(m => {
                      const vacantes = m.capacidad_maxima - parseInt(m.ocupados);
                      const porcentaje = Math.round((parseInt(m.ocupados) / m.capacidad_maxima) * 100);
                      return (
                        <tr key={m.nombre_grupo}>
                          <td><strong>{m.nombre_grupo}</strong></td>
                          <td>{m.capacidad_maxima}</td>
                          <td>{m.ocupados}</td>
                          <td>{vacantes}</td>
                          <td>
                            <div className="barra-progreso" style={{ width: '100px', display: 'inline-block', marginRight: '10px' }}>
                              <div className="progreso" style={{ width: `${porcentaje}%`, backgroundColor: porcentaje > 90 ? '#c0392b' : '#27ae60' }}></div>
                            </div>
                            {porcentaje}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Reportes;