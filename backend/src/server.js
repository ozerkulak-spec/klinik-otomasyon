require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Express app oluştur
const app = express();

// Middleware'ler
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Veritabanı bağlantısı
connectDB();

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/rooms', require('./routes/roomRoutes'));
app.use('/api/working-hours', require('./routes/workingHoursRoutes'));
app.use('/api/special-days', require('./routes/specialDayRoutes'));
app.use('/api/availability', require('./routes/availabilityRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/clients', require('./routes/clientRoutes'));
app.use('/api/client-profiles', require('./routes/clientProfileRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/client-notes', require('./routes/clientNoteRoutes'));
app.use('/api/psychologist', require('./routes/psychologistRoutes'));
app.use('/api/finance', require('./routes/financeRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/audit', require('./routes/auditRoutes'));

// Temel route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Klinik Otomasyon API - v7.0 (Modül: Güvenlik, Log ve KVKK Uyumu)',
    endpoints: {
      auth: '/api/auth',
      rooms: '/api/rooms',
      workingHours: '/api/working-hours',
      specialDays: '/api/special-days',
      availability: '/api/availability',
      appointments: '/api/appointments',
      clients: '/api/clients',
      clientProfiles: '/api/client-profiles',
      payments: '/api/payments',
      clientNotes: '/api/client-notes',
      psychologist: '/api/psychologist',
      finance: '/api/finance',
      expenses: '/api/expenses',
      analytics: '/api/analytics',
      audit: '/api/audit'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint bulunamadı'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Sunucu hatası',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Sunucuyu başlat
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server ${PORT} portunda çalışıyor`);
  console.log(`📍 Ortam: ${process.env.NODE_ENV || 'development'}`);
});
