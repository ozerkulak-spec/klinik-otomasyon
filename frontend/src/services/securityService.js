import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Auth header helper
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ============ AUDIT LOG ENDPOINTS ============

/**
 * Tüm audit logları (filtreleme ile)
 */
export const getAuditLogs = async (filters = {}) => {
  const response = await axios.get(`${API_URL}/audit/logs`, {
    headers: getAuthHeader(),
    params: filters
  });
  return response.data;
};

/**
 * Kullanıcı aktiviteleri
 */
export const getUserActivity = async (userId, limit = 50) => {
  const response = await axios.get(`${API_URL}/audit/user/${userId}`, {
    headers: getAuthHeader(),
    params: { limit }
  });
  return response.data;
};

/**
 * Kaynak geçmişi
 */
export const getResourceHistory = async (resourceType, resourceId, limit = 50) => {
  const response = await axios.get(`${API_URL}/audit/resource/${resourceType}/${resourceId}`, {
    headers: getAuthHeader(),
    params: { limit }
  });
  return response.data;
};

/**
 * Güvenlik olayları
 */
export const getSecurityEvents = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/audit/security`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

/**
 * Hassas veri erişimleri
 */
export const getSensitiveDataAccess = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/audit/sensitive-access`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

/**
 * Aktivite raporu
 */
export const getActivityReport = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/audit/report/activity`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

/**
 * IP bazlı aktivite
 */
export const getIpActivity = async (ipAddress, limit = 100) => {
  const response = await axios.get(`${API_URL}/audit/ip/${ipAddress}`, {
    headers: getAuthHeader(),
    params: { limit }
  });
  return response.data;
};

/**
 * Log export (CSV)
 */
export const exportLogs = async (filters = {}) => {
  const response = await axios.get(`${API_URL}/audit/export`, {
    headers: getAuthHeader(),
    params: filters,
    responseType: 'blob'
  });
  
  // CSV dosyası indir
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `audit-logs-${new Date().toISOString()}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  
  return { success: true };
};

/**
 * Dashboard istatistikleri
 */
export const getAuditStats = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/audit/stats`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

// ============ AUTH ENDPOINTS (ENHANCED) ============

/**
 * Login (email veya telefon)
 */
export const login = async (identifier, password) => {
  const response = await axios.post(`${API_URL}/auth/login`, {
    identifier,
    password
  });
  return response.data;
};

/**
 * Logout
 */
export const logout = async () => {
  const response = await axios.post(`${API_URL}/auth/logout`, {}, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Şifre sıfırlama isteği
 */
export const forgotPassword = async (identifier, type = 'email') => {
  const response = await axios.post(`${API_URL}/auth/forgot-password`, {
    identifier,
    type
  });
  return response.data;
};

/**
 * Şifre sıfırlama
 */
export const resetPassword = async (token, newPassword) => {
  const response = await axios.post(`${API_URL}/auth/reset-password`, {
    token,
    newPassword
  });
  return response.data;
};

/**
 * Şifre değiştir
 */
export const changePassword = async (oldPassword, newPassword) => {
  const response = await axios.post(`${API_URL}/auth/change-password`, {
    oldPassword,
    newPassword
  }, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Mevcut kullanıcı bilgileri
 */
export const getMe = async () => {
  const response = await axios.get(`${API_URL}/auth/me`, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Token yenile
 */
export const refreshToken = async (refreshToken) => {
  const response = await axios.post(`${API_URL}/auth/refresh`, {
    refreshToken
  });
  return response.data;
};

/**
 * Permission kontrolü
 */
export const checkPermission = async (resource, action) => {
  const response = await axios.post(`${API_URL}/auth/check-permission`, {
    resource,
    action
  }, {
    headers: getAuthHeader()
  });
  return response.data;
};

const securityService = {
  // Audit
  getAuditLogs,
  getUserActivity,
  getResourceHistory,
  getSecurityEvents,
  getSensitiveDataAccess,
  getActivityReport,
  getIpActivity,
  exportLogs,
  getAuditStats,
  // Auth
  login,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  getMe,
  refreshToken,
  checkPermission
};

export default securityService;
