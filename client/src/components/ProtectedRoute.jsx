import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const ProtectedRoute = () => {
  // Verificamos si hay un token guardado
  const token = localStorage.getItem('token');

  // Si no hay token, lo enviamos al login
  if (!token) {
    return <Navigate to="/" replace />;
  }

  // Si hay token, permitimos el acceso (Outlet renderiza la ruta hija)
  return <Outlet />;
};

export default ProtectedRoute;