import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  const [data, setData] = useState({
    ninosActivos: 0,
    asistenciaPorcentaje: 0,
    pagosPendientes: 0,
    solicitudesNuevas: 0,
    graficoSemana: []
  });
  const [cargando, setCargando] = useState(true);


    // Leemos el usuario
  const userStr = localStorage.getItem('usuario');
  const usuario = userStr ? JSON.parse(userStr) : null;
  const isAdmin = usuario?.id_rol === 1;
  const token = localStorage.getItem('token');

  useEffect(() => {
    const cargarDashboard = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        setData(result);
      } catch (error) {
        console.error("Error al cargar dashboard", error);
      } finally {
        setCargando(false);
      }
    };
    cargarDashboard();
  }, []);

  if (cargando) return <div>Cargando panel...</div>;

  // Encontrar el valor máximo del gráfico para calcular las alturas relativas
  const maxAsistencia = Math.max(...data.graficoSemana.map(d => parseInt(d.presentes)), 1);

  return (
    <div className="dashboard-wrapper">
      {/* Tarjetas Superiores (KPIs) */}
      <div className="stats-grid">
        {/* Tarjeta de Niños: Solo Admin */}
        {isAdmin && (
        <Link to="/admin/ninos" className="stat-card border-blue">
          <p className="stat-title">Niños activos</p>
          <p className="stat-value">{data.ninosActivos}</p>
        </Link>
        )}

        {/* Tarjeta de Asistencia: Admin y Docente */}
        <Link to="/admin/asistencia" className="stat-card border-green">
          <p className="stat-title">Asistencia hoy</p>
          <p className="stat-value">{data.asistenciaPorcentaje}%</p>
        </Link>
        
        {/* Tarjetas de Pagos y Solicitudes: Solo Admin */}
        {isAdmin && (
          <>
        <Link to="/admin/pagos" className="stat-card border-yellow">
          <p className="stat-title">Pagos pend.</p>
          <p className="stat-value">{data.pagosPendientes}</p>
        </Link>
        
        <Link to="/admin/matriculas" className="stat-card border-red">
          <p className="stat-title">Solicitudes</p>
          <p className="stat-value">{data.solicitudesNuevas}</p>
        </Link>
        </>
        )}
      </div>

      {/* Paneles Inferiores */}
      <div className="panels-grid">
        {/* Panel de Gráfico */}
        <div className="panel-card">
          <h3 className="panel-title">Asistencia de la semana</h3>
          <div className="chart-container">
            {data.graficoSemana.length === 0 ? (
              <p style={{ color: '#888', width: '100%', textAlign: 'center' }}>No hay asistencias registradas esta semana.</p>
            ) : (
              data.graficoSemana.map((dia, index) => {
                const altura = (parseInt(dia.presentes) / maxAsistencia) * 100;
                const fechaObj = new Date(dia.fecha);
                // Obtenemos la inicial del día (L, M, M, J, V, S, D)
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

        {/* Panel de Avisos (Simulado por ahora) */}
        <div className="panel-card">
          <h3 className="panel-title">Avisos y pendientes</h3>
          <ul className="avisos-list">
            <li>
              <span className="bullet yellow"></span>
              <Link to="/admin/matriculas" style={{ color: 'inherit', textDecoration: 'none' }}>
                Aprobar {data.solicitudesNuevas} solicitudes de matrícula
              </Link>
            </li>
            <li>
              <span className="bullet yellow"></span>
              <Link to="/admin/pagos" style={{ color: 'inherit', textDecoration: 'none' }}>
                Revisar {data.pagosPendientes} pagos pendientes
              </Link>
            </li>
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