import axios from 'axios';

const API_URL = 'http://localhost:5000/api/client-notes';

// Not ekle
export const createNote = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

// Danışan notlarını getir
export const getClientNotes = async (clientId) => {
  const response = await axios.get(`${API_URL}/client/${clientId}`);
  return response.data;
};

// Not güncelle
export const updateNote = async (noteId, content) => {
  const response = await axios.put(`${API_URL}/${noteId}`, { content });
  return response.data;
};

// Not sil
export const deleteNote = async (noteId) => {
  const response = await axios.delete(`${API_URL}/${noteId}`);
  return response.data;
};
