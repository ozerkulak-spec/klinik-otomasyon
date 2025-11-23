import axios from 'axios';

const API_URL = 'http://localhost:5000/api/psychologist';

// Profil
export const getMyProfile = async () => {
  const response = await axios.get(`${API_URL}/profile`);
  return response.data;
};

export const updateMyProfile = async (data) => {
  const response = await axios.put(`${API_URL}/profile`, data);
  return response.data;
};

// Dashboard
export const getDashboardStats = async () => {
  const response = await axios.get(`${API_URL}/dashboard/stats`);
  return response.data;
};

// Danışanlar
export const getMyClients = async () => {
  const response = await axios.get(`${API_URL}/clients`);
  return response.data;
};

// Seanslar
export const getMySessions = async (params = {}) => {
  const response = await axios.get(`${API_URL}/sessions`, { params });
  return response.data;
};

// Gelir
export const getMyEarnings = async (params = {}) => {
  const response = await axios.get(`${API_URL}/earnings`, { params });
  return response.data;
};

export const getEarningsReport = async (period) => {
  const response = await axios.get(`${API_URL}/earnings/report`, { params: { period } });
  return response.data;
};

// Notlar
export const addSessionNote = async (data) => {
  const response = await axios.post(`${API_URL}/notes`, data);
  return response.data;
};

export const getMyNotes = async (params = {}) => {
  const response = await axios.get(`${API_URL}/notes`, { params });
  return response.data;
};

export const updateSessionNote = async (noteId, content) => {
  const response = await axios.put(`${API_URL}/notes/${noteId}`, { content });
  return response.data;
};

export const deleteSessionNote = async (noteId) => {
  const response = await axios.delete(`${API_URL}/notes/${noteId}`);
  return response.data;
};

// Müsait değilim blokları
export const addUnavailableBlock = async (data) => {
  const response = await axios.post(`${API_URL}/unavailable`, data);
  return response.data;
};

export const removeUnavailableBlock = async (blockId) => {
  const response = await axios.delete(`${API_URL}/unavailable/${blockId}`);
  return response.data;
};
