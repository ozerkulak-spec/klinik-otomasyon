import api from '../utils/api';

/**
 * Tüm odaları getir
 */
export const getRooms = async () => {
  const response = await api.get('/rooms');
  return response.data;
};

/**
 * Belirli tarihte müsait odaları getir
 */
export const getAvailableRooms = async (date) => {
  const response = await api.get(`/availability/rooms?date=${date}`);
  return response.data;
};

/**
 * Belirli tarih ve oda için müsait psikologları getir
 */
export const getAvailablePsychologists = async (date, roomId) => {
  const response = await api.get(`/availability/psychologists?date=${date}&roomId=${roomId}`);
  return response.data;
};

/**
 * Belirli tarih, oda ve psikolog için müsait saatleri getir
 */
export const getAvailableTimeSlots = async (date, roomId, psychologistId, duration = 50) => {
  const response = await api.get(
    `/availability/time-slots?date=${date}&roomId=${roomId}&psychologistId=${psychologistId}&duration=${duration}`
  );
  return response.data;
};
