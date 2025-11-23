import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import YoneticiDashboard from './pages/YoneticiDashboard';
import SekreterDashboard from './pages/SekreterDashboard';
import PsikologDashboard from './pages/PsikologDashboard';
import PsychologistPanel from './components/psychologist/PsychologistPanel';
import ClientProfile from './components/client/ClientProfile';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        
        {/* Protected Routes - Yönetici */}
        <Route 
          path="/yonetici" 
          element={
            <ProtectedRoute allowedRoles={['yonetici']}>
              <YoneticiDashboard />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Routes - Sekreter */}
        <Route 
          path="/sekreter" 
          element={
            <ProtectedRoute allowedRoles={['yonetici', 'sekreter']}>
              <SekreterDashboard />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Routes - Psikolog */}
        <Route 
          path="/psikolog" 
          element={
            <ProtectedRoute allowedRoles={['psikolog']}>
              <PsikologDashboard />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Routes - Psikolog Paneli */}
        <Route 
          path="/psychologist-panel" 
          element={
            <ProtectedRoute allowedRoles={['psikolog']}>
              <PsychologistPanel />
            </ProtectedRoute>
          } 
        />
        
        {/* Protected Routes - Danışan Profili (Tüm roller) */}
        <Route 
          path="/client/:clientId" 
          element={
            <ProtectedRoute allowedRoles={['yonetici', 'sekreter', 'psikolog']}>
              <ClientProfile />
            </ProtectedRoute>
          } 
        />
        
        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        
        {/* 404 veya yetkisiz erişim */}
        <Route path="/yetkisiz" element={<div style={{padding: '20px'}}><h1>Yetkisiz Erişim</h1><p>Bu sayfaya erişim yetkiniz bulunmuyor.</p></div>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
