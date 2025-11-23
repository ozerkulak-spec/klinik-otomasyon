import axios from 'axios';

const API_URL = 'http://localhost:5000/api/payments';

// Ödeme ekle
export const createPayment = async (data) => {
  const response = await axios.post(API_URL, data);
  return response.data;
};

// Danışan ödemelerini getir
export const getClientPayments = async (clientId, filters = {}) => {
  const response = await axios.get(`${API_URL}/client/${clientId}`, { params: filters });
  return response.data;
};

// Danışan borç durumu
export const getClientDebtStatus = async (clientId) => {
  const response = await axios.get(`${API_URL}/client/${clientId}/debt`);
  return response.data;
};

// Ödeme iptal et
export const cancelPayment = async (paymentId, reason) => {
  const response = await axios.delete(`${API_URL}/${paymentId}`, { data: { reason } });
  return response.data;
};
