import api from '../utils/api';

/**
 * Kullanıcı girişi
 */
export const login = async (emailOrPhone, password) => {
  const response = await api.post('/auth/login', {
    emailOrPhone,
    password
  });
  return response.data;
};

/**
 * Kullanıcı çıkışı
 */
export const logout = async () => {
  const response = await api.post('/auth/logout');
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  return response.data;
};

/**
 * Mevcut kullanıcı bilgisini getir
 */
export const getMe = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

/**
 * Şifre sıfırlama isteği
 */
export const forgotPassword = async (emailOrPhone) => {
  const response = await api.post('/auth/forgot-password', {
    emailOrPhone
  });
  return response.data;
};

/**
 * Şifre sıfırlama
 */
export const resetPassword = async (resetToken, newPassword) => {
  const response = await api.post('/auth/reset-password', {
    resetToken,
    newPassword
  });
  return response.data;
};
