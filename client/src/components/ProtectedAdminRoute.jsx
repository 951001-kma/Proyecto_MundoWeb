import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const ProtectedAdminRoute = () => {
  const userStr = localStorage.getItem('usuario');
  const usuario = userStr ? JSON.parse(userStr) : null;

  // Si no hay usuario o no es admin (rol 1), lo mandamos al panel principal
  if (!usuario || usuario.id_rol !== 1) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
};

export default ProtectedAdminRoute;