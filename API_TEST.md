# Klinik Otomasyon API Test Koleksiyonu

Bu dosyayı Postman, Insomnia veya REST Client ile kullanabilirsiniz.

## 🔐 Authentication Endpoints

### 1. Login (Kullanıcı Girişi)

```http
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "emailOrPhone": "admin@klinik.com",
  "password": "admin123"
}
```

**Başarılı Yanıt:**
```json
{
  "success": true,
  "message": "Giriş başarılı",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Admin Kullanıcı",
    "email": "admin@klinik.com",
    "phone": "05551234567",
    "role": "yonetici"
  }
}
```

### 2. Get Current User (Mevcut Kullanıcı Bilgisi)

```http
GET http://localhost:5000/api/auth/me
Authorization: Bearer YOUR_JWT_TOKEN_HERE
```

### 3. Logout (Çıkış)

```http
POST http://localhost:5000/api/auth/logout
Authorization: Bearer YOUR_JWT_TOKEN_HERE
```

### 4. Forgot Password (Şifre Sıfırlama İsteği)

```http
POST http://localhost:5000/api/auth/forgot-password
Content-Type: application/json

{
  "emailOrPhone": "admin@klinik.com"
}
```

### 5. Reset Password (Şifre Sıfırlama)

```http
POST http://localhost:5000/api/auth/reset-password
Content-Type: application/json

{
  "resetToken": "ABC123XYZ",
  "newPassword": "yeniSifre123"
}
```

## 📝 Test Senaryoları

### Senaryo 1: Admin Girişi
1. Login endpoint'ine admin bilgileriyle istek gönder
2. Dönen token'ı kaydet
3. Token ile /api/auth/me endpoint'ine istek at
4. Kullanıcı bilgilerinin doğru geldiğini kontrol et

### Senaryo 2: Yetkisiz Erişim
1. Token olmadan protected endpoint'e istek at
2. 401 Unauthorized hatası alınmalı

### Senaryo 3: Hatalı Giriş
1. Yanlış şifre ile login dene
2. Hata mesajı dönmeli
3. LoginLog tablosunda failed_login kaydı oluşmalı

### Senaryo 4: Rol Bazlı Test
1. Psikolog hesabıyla login yap
2. Sadece psikolog rolüne izin verilen endpoint'lere eriş
3. Yönetici endpoint'lerine erişmeye çalış (403 alınmalı)

## 🧪 cURL Komutları

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"emailOrPhone\":\"admin@klinik.com\",\"password\":\"admin123\"}"
```

### Get Me (Token ile)
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🔍 Beklenen Hata Kodları

| Kod | Açıklama |
|-----|----------|
| 200 | Başarılı |
| 400 | Geçersiz istek (eksik parametre) |
| 401 | Yetkisiz (token yok veya geçersiz) |
| 403 | Yasak (yetki yok) |
| 404 | Bulunamadı |
| 500 | Sunucu hatası |

## 💡 İpuçları

1. **Token Saklama:** Browser'da localStorage'da tutuluyor
2. **Token Süresi:** Varsayılan 7 gün (JWT_EXPIRE)
3. **IP Logging:** Her giriş/çıkış IP adresiyle loglanıyor
4. **Rate Limiting:** Henüz yok (sonraki modülde eklenecek)
