import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/Dashboard';
import Asistencia from './pages/Asistencia';
import ProtectedRoute from './components/ProtectedRoute';
import ProtectedAdminRoute from './components/ProtectedAdminRoute';
import Usuarios from './pages/Usuarios';
import Ninos from './pages/Ninos';
import RegistrarNino from './pages/RegistrarNino';
import Matriculas from './pages/Matriculas';
import Pagos from './pages/Pagos';
import Avisos from './pages/Avisos';
import Reportes from './pages/Reportes';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        
        {/* Envolvemos las rutas de admin con el Guardián */}
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            
            {/* Rutas que todos pueden ver */}
            <Route path="asistencia" element={<Asistencia />} />
            <Route path="avisos" element={<Avisos />} />

            {/* Rutas protegidas SOLO para Admin */}
            <Route element={<ProtectedAdminRoute />}>
              <Route path="ninos" element={<Ninos />} />
              <Route path="ninos/registrar" element={<RegistrarNino />} />
              <Route path="matriculas" element={<Matriculas />} />
              <Route path="pagos" element={<Pagos />} />
              <Route path="reportes" element={<Reportes />} />
              <Route path="usuarios" element={<Usuarios />} />
            </Route>
            
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;