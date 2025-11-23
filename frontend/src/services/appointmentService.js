import api from '../utils/api';

/**
 * Randevu oluştur
 */
export const createAppointment = async (appointmentData) => {
  const response = await api.post('/appointments', appointmentData);
  return response.data;
};

/**
 * Randevuları getir
 */
export const getAppointments = async (filters = {}) => {
  const queryParams = new URLSearchParams(filters).toString();
  const response = await api.get(`/appointments${queryParams ? `?${queryParams}` : ''}`);
  return response.data;
};

/**
 * Tek randevu detayı
 */
export const getAppointment = async (id) => {
  const response = await api.get(`/appointments/${id}`);
  return response.data;
};

/**
 * Randevu güncelle
 */
export const updateAppointment = async (id, updates) => {
  const response = await api.put(`/appointments/${id}`, updates);
  return response.data;
};

/**
 * Randevu iptal et
 */
export const cancelAppointment = async (id, reason) => {
  const response = await api.delete(`/appointments/${id}`, { data: { reason } });
  return response.data;
};
