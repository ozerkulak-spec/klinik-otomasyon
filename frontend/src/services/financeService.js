import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Token'ı header'a ekle
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const financeService = {
  // Danışandan ödeme al
  receivePayment: async (sessionFinanceId, amount, paymentMethod, notes) => {
    const response = await axios.post(
      `${API_URL}/finance/receive-payment`,
      { sessionFinanceId, amount, paymentMethod, notes },
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Psikoloğa toplu ödeme yap
  payToPsychologist: async (psychologistId, amount, paymentMethod, description, notes) => {
    const response = await axios.post(
      `${API_URL}/finance/pay-psychologist`,
      { psychologistId, amount, paymentMethod, description, notes },
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Psikoloğun bekleyen hakedişlerini getir
  getPsychologistPending: async (psychologistId) => {
    const response = await axios.get(
      `${API_URL}/finance/psychologist-pending/${psychologistId}`,
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Danışanın borç bilgilerini getir
  getClientDebt: async (clientId) => {
    const response = await axios.get(
      `${API_URL}/finance/client-debt/${clientId}`,
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Seans finans detaylarını getir
  getSessionFinance: async (sessionFinanceId) => {
    const response = await axios.get(
      `${API_URL}/finance/session/${sessionFinanceId}`,
      { headers: getAuthHeader() }
    );
    return response.data;
  },

  // Psikoloğa yapılan ödemeleri listele
  getPsychologistPayments: async (psychologistId, params = {}) => {
    const response = await axios.get(
      `${API_URL}/finance/psychologist-payments/${psychologistId}`,
      {
        headers: getAuthHeader(),
        params
      }
    );
    return response.data;
  },

  // Finansal özet rapor
  getFinancialSummary: async (params = {}) => {
    const response = await axios.get(
      `${API_URL}/finance/summary`,
      {
        headers: getAuthHeader(),
        params
      }
    );
    return response.data;
  }
};

export default financeService;
