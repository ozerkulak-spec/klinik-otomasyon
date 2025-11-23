import axios from 'axios';

const API_URL = 'http://localhost:5000/api/client-profiles';

// Danışan profili detayları getir
export const getClientProfile = async (clientId) => {
  const response = await axios.get(`${API_URL}/${clientId}/profile`);
  return response.data;
};

// Danışan profili güncelle
export const updateClientProfile = async (clientId, data) => {
  const response = await axios.put(`${API_URL}/${clientId}/profile`, data);
  return response.data;
};

// Danışan randevuları getir
export const getClientAppointments = async (clientId, type = null) => {
  const params = type ? { type } : {};
  const response = await axios.get(`${API_URL}/${clientId}/appointments`, { params });
  return response.data;
};

// Danışan psikolog geçmişi
export const getClientPsychologistHistory = async (clientId) => {
  const response = await axios.get(`${API_URL}/${clientId}/psychologist-history`);
  return response.data;
};

// Danışan sistem logları
export const getClientLogs = async (clientId) => {
  const response = await axios.get(`${API_URL}/${clientId}/logs`);
  return response.data;
};
