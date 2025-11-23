# 🚀 Klinik Otomasyon Sistemi - Kurulum Rehberi

## ✅ Tamamlanan İşlemler

- ✅ Backend proje yapısı oluşturuldu
- ✅ Frontend React uygulaması oluşturuldu
- ✅ Tüm npm paketleri yüklendi
- ✅ Dosya yapısı hazır (23 dosya)

## 📋 Yapılması Gerekenler

### 1️⃣ MongoDB Kurulumu

MongoDB kurulu değil. Aşağıdaki adımları izleyin:

**Windows için:**
1. https://www.mongodb.com/try/download/community adresine gidin
2. Windows için Community Server'ı indirin
3. Kurulum sırasında "Install MongoDB as a Service" seçeneğini işaretleyin
4. Kurulum tamamlandıktan sonra MongoDB otomatik başlayacak

**Alternatif: MongoDB Compass ile:**
1. MongoDB Compass indirin: https://www.mongodb.com/try/download/compass
2. Yerel MongoDB başlatın veya MongoDB Atlas (cloud) kullanın

**MongoDB Atlas (Cloud - Ücretsiz):**
1. https://www.mongodb.com/cloud/atlas/register adresine gidin
2. Ücretsiz cluster oluşturun
3. Connection string alın
4. `backend/.env` dosyasında `MONGODB_URI` değerini güncelleyin

### 2️⃣ Backend Başlatma

```bash
cd C:\klinik-otomasyon\backend

# MongoDB lokal ise:
# Zaten otomatik başlıyor

# Backend'i başlat
node src/server.js
```

Backend başarıyla başladığında şu mesajı göreceksiniz:
```
✅ MongoDB bağlantısı başarılı: localhost
🚀 Server 5000 portunda çalışıyor
📍 Ortam: development
```

### 3️⃣ Test Kullanıcıları Oluşturma

MongoDB çalıştıktan sonra:

```bash
cd C:\klinik-otomasyon\backend
node seed.js
```

Bu komut şu kullanıcıları oluşturacak:
- **Yönetici:** admin@klinik.com / admin123
- **Sekreter:** sekreter@klinik.com / sekreter123  
- **Psikolog:** psikolog@klinik.com / psikolog123

### 4️⃣ Frontend Başlatma

Yeni bir terminal açın:

```bash
cd C:\klinik-otomasyon\frontend
npm start
```

Frontend http://localhost:3001 adresinde açılacak.

### 5️⃣ Giriş Testi

1. Tarayıcıda http://localhost:3001 adresine gidin
2. Admin ile giriş yapın:
   - Email: `admin@klinik.com`
   - Şifre: `admin123`
3. Başarılı girişte Yönetici Dashboard'a yönlendirileceksiniz

## 🔧 Sorun Giderme

### MongoDB Bağlantı Hatası
```
MongooseServerSelectionError: connect ECONNREFUSED
```

**Çözüm:** MongoDB servisi çalışmıyor. Windows'ta:
```bash
# Servis durumunu kontrol et
net start MongoDB

# Veya MongoDB Compass'ı açın
```

### Port 3000 Kullanımda
Frontend için 3001 portu kullanılıyor. `.env` dosyasında:
```
PORT=3001
```

### Backend Port Değiştirme
`backend/.env` dosyasında:
```
PORT=5001
```

Değişiklik yaparsanız `frontend/.env` dosyasındaki API URL'ini de güncelleyin:
```
REACT_APP_API_URL=http://localhost:5001/api
```

## 📱 API Test

Backend çalışıyorsa Postman veya tarayıcıda test edin:

**Health Check:**
```
GET http://localhost:5000/
```

**Login Test:**
```
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "emailOrPhone": "admin@klinik.com",
  "password": "admin123"
}
```

## 🎯 Sonraki Modüller

Modül 1 tamamlandı! Sıradaki modüller:
- ✅ Modül 1: Kullanıcı Girişi ve Yetkilendirme
- ⏳ Modül 2: Danışan Yönetimi
- ⏳ Modül 3: Randevu Sistemi
- ⏳ Modül 4: Oda Yönetimi
- ⏳ Modül 5: Seans Takibi
- ⏳ Modül 6: Finansal Sistem

## 📞 Teknik Detaylar

**Backend:**
- Node.js + Express
- MongoDB + Mongoose
- JWT Authentication
- Bcrypt Password Hashing

**Frontend:**
- React 18
- React Router v6
- Axios
- CSS3

**Güvenlik:**
- JWT token tabanlı auth
- Rol bazlı erişim kontrolü (RBAC)
- Password hashing (bcrypt)
- Login/logout logları
- IP adresi kaydı

## 🔐 Varsayılan Şifreler (Geliştirme İçin)

⚠️ **Önemli:** Production'a geçmeden önce tüm şifreleri değiştirin!

- Yönetici: admin123
- Sekreter: sekreter123
- Psikolog: psikolog123
