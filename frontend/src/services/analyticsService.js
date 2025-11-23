import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Auth header helper
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ============ ANALYTICS ENDPOINTS ============

/**
 * Yönetici dashboard verilerini getir
 */
export const getAdminDashboard = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/analytics/admin-dashboard`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

/**
 * Sekreter dashboard verilerini getir
 */
export const getSecretaryDashboard = async () => {
  const response = await axios.get(`${API_URL}/analytics/secretary-dashboard`, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Oda bazlı ciro raporu
 */
export const getRoomRevenue = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/analytics/room-revenue`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

/**
 * Psikolog bazlı ciro raporu
 */
export const getPsychologistRevenue = async (startDate = null, endDate = null, psychologistId = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  if (psychologistId) params.psychologistId = psychologistId;

  const response = await axios.get(`${API_URL}/analytics/psychologist-revenue`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

/**
 * Danışan dönüşüm oranları
 */
export const getClientConversion = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/analytics/client-conversion`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

// ============ EXPENSE ENDPOINTS ============

/**
 * Yeni gider oluştur
 */
export const createExpense = async (expenseData) => {
  const response = await axios.post(`${API_URL}/expenses`, expenseData, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Gider listesini getir
 */
export const getExpenses = async (filters = {}) => {
  const response = await axios.get(`${API_URL}/expenses`, {
    headers: getAuthHeader(),
    params: filters
  });
  return response.data;
};

/**
 * Tek gider detayı
 */
export const getExpenseById = async (expenseId) => {
  const response = await axios.get(`${API_URL}/expenses/${expenseId}`, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Gider güncelle
 */
export const updateExpense = async (expenseId, expenseData) => {
  const response = await axios.put(`${API_URL}/expenses/${expenseId}`, expenseData, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Gider sil
 */
export const deleteExpense = async (expenseId) => {
  const response = await axios.delete(`${API_URL}/expenses/${expenseId}`, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Gizli gideri onayla
 */
export const approveExpense = async (expenseId) => {
  const response = await axios.post(`${API_URL}/expenses/${expenseId}/approve`, {}, {
    headers: getAuthHeader()
  });
  return response.data;
};

/**
 * Kategori bazlı gider raporu
 */
export const getExpensesByCategory = async (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await axios.get(`${API_URL}/expenses/report/by-category`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

/**
 * Toplam gider raporu
 */
export const getTotalExpenses = async (startDate = null, endDate = null, type = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  if (type) params.type = type;

  const response = await axios.get(`${API_URL}/expenses/report/total`, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

const analyticsService = {
  getAdminDashboard,
  getSecretaryDashboard,
  getRoomRevenue,
  getPsychologistRevenue,
  getClientConversion,
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  approveExpense,
  getExpensesByCategory,
  getTotalExpenses
};

export default analyticsService;
