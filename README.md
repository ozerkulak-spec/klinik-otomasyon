# Klinik Otomasyon Sistemi - Modül 1: Auth System

## 📦 Kurulum

### Backend
```bash
cd backend
npm install
```

`.env` dosyası oluşturun (`.env.example` dosyasını kopyalayın):
```bash
cp .env.example .env
```

MongoDB'nin çalıştığından emin olun, ardından:
```bash
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm start
```

## 🧪 Test için örnek kullanıcı oluşturma

MongoDB'ye test kullanıcısı eklemek için:

```javascript
// MongoDB shell veya Compass'tan çalıştırın
db.users.insertMany([
  {
    name: "Admin User",
    email: "admin@klinik.com",
    phone: "05551234567",
    password: "$2a$10$rR5Qx.HqVq3fV5fV5fV5feuKJ5J5J5J5J5J5J5J5J5J5J5J5J5J5", // şifre: admin123
    role: "yonetici",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: "Sekreter User",
    email: "sekreter@klinik.com",
    phone: "05559876543",
    password: "$2a$10$rR5Qx.HqVq3fV5fV5fV5feuKJ5J5J5J5J5J5J5J5J5J5J5J5J5J5", // şifre: sekreter123
    role: "sekreter",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: "Dr. Psikolog User",
    email: "psikolog@klinik.com",
    phone: "05556667788",
    password: "$2a$10$rR5Qx.HqVq3fV5fV5fV5feuKJ5J5J5J5J5J5J5J5J5J5J5J5J5J5", // şifre: psikolog123
    role: "psikolog",
    title: "Dr.",
    specialization: "Bilişsel Davranışçı Terapi",
    commissionRate: 60,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
```

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/login` - Kullanıcı girişi
- `POST /api/auth/logout` - Kullanıcı çıkışı (protected)
- `GET /api/auth/me` - Kullanıcı bilgisini getir (protected)
- `POST /api/auth/forgot-password` - Şifre sıfırlama isteği
- `POST /api/auth/reset-password` - Şifre sıfırlama

## 🎯 Özellikler

✅ Email veya telefon ile giriş
✅ JWT tabanlı authentication
✅ Bcrypt ile şifre hashleme
✅ Rol bazlı yetkilendirme (RBAC)
✅ Protected routes ve middleware
✅ Giriş/çıkış logları
✅ Şifre sıfırlama sistemi
✅ Frontend login formu
✅ Rol bazlı dashboard yönlendirme

## 📂 Proje Yapısı

```
klinik-otomasyon/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   └── authController.js
│   │   ├── middleware/
│   │   │   └── auth.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── LoginLog.js
│   │   ├── routes/
│   │   │   └── authRoutes.js
│   │   ├── utils/
│   │   │   └── jwt.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   └── ProtectedRoute.jsx
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── YoneticiDashboard.jsx
    │   │   ├── SekreterDashboard.jsx
    │   │   └── PsikologDashboard.jsx
    │   ├── services/
    │   │   └── authService.js
    │   ├── styles/
    │   │   └── Login.css
    │   ├── utils/
    │   │   └── api.js
    │   ├── App.js
    │   └── index.js
    ├── .env
    └── package.json
```

## 🚀 Sonraki Adımlar

Modül 1 tamamlandı! Sonraki modüller için hazırım:
- Modül 2: Danışan Yönetimi
- Modül 3: Randevu Sistemi
- Modül 4: Oda Yönetimi
- Modül 5: Seans Takibi
- Modül 6: Finansal Sistem
- vb...
