import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  
  const [dataAdmin, setDataAdmin] = useState({
    ninosActivos: 0,
    asistenciaPorcentaje: 0,
    pagosPendientes: 0,
    solicitudesNuevas: 0,
    graficoSemana: []
});

  const [dataApoderado, setDataApoderado] = useState({ vinculado: false, hijos: [] });
  const [cargando, setCargando] = useState(true);


    // Leemos el usuario
  const userStr = localStorage.getItem('usuario');
  const usuario = userStr ? JSON.parse(userStr) : null;
  const token = localStorage.getItem('token');

    const isAdmin = usuario?.id_rol === 1;
    const isApoderado = usuario?.id_rol === 3;

  useEffect(() => {
    const cargarDashboard = async () => {
      try {
        if (isApoderado) {
          // Cargar datos de apoderado
          const res = await fetch('http://localhost:5000/api/dashboard/apoderado', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const result = await res.json();
          setDataApoderado(result);
        } else {
          // Cargar datos de Admin/Docente (tu código anterior)
          const res = await fetch('http://localhost:5000/api/dashboard', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const result = await res.json();
          setDataAdmin(result);
        }
      } catch (error) {
        console.error("Error al cargar dashboard", error);
      } finally {
        setCargando(false);
      }
    };
    cargarDashboard();
  }, [isApoderado]);

  if (cargando) return <div>Cargando panel...</div>;

 // ==========================================
  // VISTA 1: APODERADO
  // ==========================================
  if (isApoderado) {
    return (
      <div className="dashboard-wrapper">
        <h2 style={{ color: '#1f497d', marginBottom: '20px' }}>Panel del Apoderado</h2>

        {!dataApoderado.vinculado && (
          <div className="banner-alerta">
            <h3>⚠️ Cuenta no vinculada</h3>
            <p>Tu cuenta aún no está vinculada a ningún niño en nuestro sistema. Por favor, comunícate con la administración del centro para solicitar la vinculación.</p>
          </div>
        )}

        {dataApoderado.vinculado && dataApoderado.hijos.length === 0 && (
          <div className="banner-alerta" style={{ backgroundColor: '#e3f2fd', borderColor: '#90caf9', color: '#1565c0' }}>
            <p>No se encontraron niños vinculados a tu cuenta.</p>
          </div>
        )}

        {dataApoderado.hijos.map(hijo => (
          <div key={hijo.id_nino} className="tarjeta-hijo">
            <div className="tarjeta-hijo-header">
              <h3>{hijo.nombres} {hijo.apellidos}</h3>
              <span className={`status-badge ${hijo.estado_expediente}`}>{hijo.estado_expediente}</span>
            </div>
            
            <div className="tarjeta-hijo-body">
              <div className="info-item">
                <span className="info-label">Aula:</span>
                <span className="info-value">{hijo.nombre_grupo || 'No asignada'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Asistencia hoy:</span>
                <span className={`info-value estado-${hijo.asistencia_hoy || 'pendiente'}`}>
                  {hijo.asistencia_hoy ? hijo.asistencia_hoy.toUpperCase() : 'Pendiente'}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Deuda pendiente:</span>
                <span className="info-value" style={{ color: hijo.deuda_total > 0 ? '#c0392b' : '#27ae60', fontWeight: 'bold' }}>
                  S/ {parseFloat(hijo.deuda_total || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ==========================================
  // VISTA 2: ADMIN / DOCENTE
  // ==========================================
  
  // Nos aseguramos de que graficoSemana sea un array antes de usar .map
  const graficoData = Array.isArray(dataAdmin.graficoSemana) ? dataAdmin.graficoSemana : [];
    // Encontrar el valor máximo del gráfico para calcular las alturas relativas
  const maxAsistencia = Math.max(...graficoData.map(d => parseInt(d.presentes)), 1);

  return (
    <div className="dashboard-wrapper">
      <div className="stats-grid">
        {isAdmin && (
          <Link to="/admin/ninos" className="stat-card border-blue">
            <p className="stat-title">Niños activos</p>
            <p className="stat-value">{dataAdmin.ninosActivos}</p>
          </Link>
        )}
        
        <Link to="/admin/asistencia" className="stat-card border-green">
          <p className="stat-title">Asistencia hoy</p>
          <p className="stat-value">{dataAdmin.asistenciaPorcentaje}%</p>
        </Link>
        
        {isAdmin && (
          <>
            <Link to="/admin/pagos" className="stat-card border-yellow">
              <p className="stat-title">Pagos pend.</p>
              <p className="stat-value">{dataAdmin.pagosPendientes}</p>
            </Link>
            
            <Link to="/admin/matriculas" className="stat-card border-red">
              <p className="stat-title">Solicitudes</p>
              <p className="stat-value">{dataAdmin.solicitudesNuevas}</p>
            </Link>
          </>
        )}
      </div>

      <div className="panels-grid">
        <div className="panel-card">
          <h3 className="panel-title">Asistencia de la semana</h3>
          <div className="chart-container">
            {graficoData.length === 0 ? (
              <p style={{ color: '#888', width: '100%', textAlign: 'center' }}>No hay asistencias registradas esta semana.</p>
            ) : (
              graficoData.map((dia, index) => {
                const altura = (parseInt(dia.presentes) / maxAsistencia) * 100;
                const fechaObj = new Date(dia.fecha);
                const letraDia = fechaObj.toLocaleDateString('es-ES', { weekday: 'short' }).charAt(0).toUpperCase();
                
                return (
                  <div className="bar-wrapper" key={index} title={`${dia.presentes} presentes`}>
                    <div className="bar" style={{ height: `${altura}%` }}>
                      <span className="bar-value">{dia.presentes}</span>
                    </div>
                    <span className="bar-label">{letraDia}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="panel-card">
          <h3 className="panel-title">Avisos y pendientes</h3>
          <ul className="avisos-list">
            {isAdmin && (
              <li>
                <span className="bullet yellow"></span>
                <Link to="/admin/matriculas" style={{ color: 'inherit', textDecoration: 'none' }}>
                  Aprobar {dataAdmin.solicitudesNuevas} solicitudes de matrícula
                </Link>
              </li>
            )}
            {isAdmin && (
              <li>
                <span className="bullet yellow"></span>
                <Link to="/admin/pagos" style={{ color: 'inherit', textDecoration: 'none' }}>
                  Revisar {dataAdmin.pagosPendientes} pagos pendientes
                </Link>
              </li>
            )}
            <li>
              <span className="bullet yellow"></span>
              Publicar comunicado de feriado
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;