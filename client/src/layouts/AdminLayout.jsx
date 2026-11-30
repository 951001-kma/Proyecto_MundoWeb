// client/src/layouts/AdminLayout.jsx
import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import './AdminLayout.css';

const AdminLayout = () => {
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(null);
  const [menuAbierto, setMenuAbierto] = useState(false);

  // Leer el usuario del localStorage al cargar el componente
  useEffect(() => {
    const userStr = localStorage.getItem('usuario');
    if (userStr) {
      setUsuario(JSON.parse(userStr));
    }
  }, []);

  // Función para cerrar sesión
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    navigate('/'); // Redirigir al login
  };

  // Si el usuario no ha cargado aún, no mostramos nada
    if (!usuario) {
    return <div>Cargando...</div>; 
  }

  // Definimos si es admin (asumiendo que el ID de admin es 1)
  const isAdmin = usuario.id_rol === 1; 
  // Si es docente o admin, puede ver asistencia
  const isDocenteOrAdmin = usuario.id_rol === 1 || usuario.id_rol === 2;

  return (
    <div className="admin-container">
	{/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>MundoWeb</h1>
        </div>
        <nav className="sidebar-nav">

         {/* Todos pueden ver el panel principal */}
          <NavLink to="/admin" end className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>Panel</NavLink>

          {/* Solo Admin */}
          {isAdmin && <NavLink to="/admin/ninos" className="nav-item">Niños</NavLink>}

          {/* Admin y Docentes */}
          {isDocenteOrAdmin && <NavLink to="/admin/asistencia" className="nav-item">Asistencia</NavLink>}

          {/* Solo Admin */}
          {isAdmin &&<NavLink to="/admin" end className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>Panel</NavLink>}
          {isAdmin &&<NavLink to="/admin/ninos" className="nav-item">Niños</NavLink>}
          {isAdmin &&<NavLink to="/admin/asistencia" className="nav-item">Asistencia</NavLink>}
          {isAdmin &&<NavLink to="/admin/matriculas" className="nav-item">Matrículas</NavLink>}
          {isAdmin &&<NavLink to="/admin/pagos" className="nav-item">Pagos</NavLink>}
          {isAdmin &&<NavLink to="/admin/avisos" className="nav-item">Avisos</NavLink>}
          {isAdmin &&<NavLink to="/admin/reportes" className="nav-item">Reportes</NavLink>}
          {isAdmin &&<NavLink to="/admin/usuarios" className="nav-item">Usuarios</NavLink>}
        </nav>
      </aside>
	
	{/* Contenido Principal */}
      <main className="main-content">
        <header className="topbar">
          <h2>Panel del administrador</h2>
          
          {/* Menú de Usuario */}
          <div className="user-menu-container">
            <div 
              className="user-profile" 
              onClick={() => setMenuAbierto(!menuAbierto)}
            >
              {usuario ? `${usuario.nombres} ${usuario.apellidos}` : 'Cargando...'} 
              <span className="arrow">▼</span>
            </div>
            
            {/* Dropdown de Logout */}
            {menuAbierto && (
              <div className="dropdown-menu">
                <div className="dropdown-item">{usuario?.email}</div>
                <hr />
                <button onClick={handleLogout} className="logout-btn">
                  Cerrar Sesión
                </button>
              </div>
            )}
          </div>
        </header>
        
	{/* Aquí se renderizarán las páginas (Dashboard, Niños, etc.) */}
        <div className="content-area">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;