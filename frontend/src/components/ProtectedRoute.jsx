import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * Rol bazlı route koruma komponenti
 * Sadece belirli rollere sahip kullanıcıların erişmesine izin verir
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  
  // Token yoksa login'e yönlendir
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  // Kullanıcı bilgisi varsa ve rol kontrolü gerekiyorsa
  if (userStr && allowedRoles) {
    const user = JSON.parse(userStr);
    
    // Kullanıcının rolü izin verilen roller arasında değilse
    if (!allowedRoles.includes(user.role)) {
      return <Navigate to="/yetkisiz" replace />;
    }
  }
  
  return children;
};

export default ProtectedRoute;
