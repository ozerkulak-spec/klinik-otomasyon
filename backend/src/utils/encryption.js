const crypto = require('crypto');

/**
 * Hassas Veri Şifreleme Utility
 * AES-256-GCM algoritması kullanılır
 * KVKK/GDPR uyumlu veri koruma
 */

// Şifreleme anahtarı (env'den alınmalı - 32 byte)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32);
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // AES için initialization vector uzunluğu
const AUTH_TAG_LENGTH = 16; // GCM authentication tag uzunluğu

/**
 * Veriyi şifreler
 * @param {string} text - Şifrelenecek metin
 * @returns {string} - Şifrelenmiş veri (iv:authTag:encryptedData formatında)
 */
const encrypt = (text) => {
  if (!text) return null;
  
  try {
    // Rastgele IV oluştur
    const iv = crypto.randomBytes(IV_LENGTH);
    
    // Cipher oluştur
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    
    // Veriyi şifrele
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Authentication tag al (GCM)
    const authTag = cipher.getAuthTag();
    
    // IV + authTag + encrypted data formatında birleştir
    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Veri şifreleme başarısız');
  }
};

/**
 * Veriyi çözer
 * @param {string} encryptedText - Şifrelenmiş veri (iv:authTag:encryptedData formatında)
 * @returns {string} - Orijinal metin
 */
const decrypt = (encryptedText) => {
  if (!encryptedText) return null;
  
  try {
    // Şifrelenmiş veriyi parçala
    const parts = encryptedText.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];
    
    // Decipher oluştur
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    decipher.setAuthTag(authTag);
    
    // Veriyi çöz
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Veri çözme başarısız');
  }
};

/**
 * Şifreleme anahtarı hash'i (doğrulama için)
 * @returns {string} - Anahtarın SHA-256 hash'i
 */
const getKeyHash = () => {
  return crypto.createHash('sha256').update(ENCRYPTION_KEY).digest('hex');
};

/**
 * Yeni şifreleme anahtarı oluştur
 * @returns {string} - Hex formatında 32-byte anahtar
 */
const generateEncryptionKey = () => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Hassas alan şifreleyici (Mongoose için)
 * Model'de kullanım için helper
 */
const encryptField = (schema, fieldName) => {
  // Pre-save hook: Şifrele
  schema.pre('save', function(next) {
    if (this.isModified(fieldName) && this[fieldName]) {
      const originalValue = this[fieldName];
      // Zaten şifrelenmiş mi kontrol et (iv:authTag:data formatı)
      if (!originalValue.includes(':') || originalValue.split(':').length !== 3) {
        this[fieldName] = encrypt(originalValue);
      }
    }
    next();
  });

  // Virtual getter: Çöz
  schema.virtual(`${fieldName}Decrypted`).get(function() {
    if (this[fieldName]) {
      try {
        return decrypt(this[fieldName]);
      } catch (error) {
        console.error(`Failed to decrypt ${fieldName}:`, error);
        return null;
      }
    }
    return null;
  });
};

/**
 * Toplu şifreleme (array için)
 * @param {Array<string>} items - Şifrelenecek metinler
 * @returns {Array<string>} - Şifrelenmiş metinler
 */
const encryptBulk = (items) => {
  if (!Array.isArray(items)) return [];
  return items.map(item => encrypt(item));
};

/**
 * Toplu çözme (array için)
 * @param {Array<string>} items - Şifrelenmiş metinler
 * @returns {Array<string>} - Çözülmüş metinler
 */
const decryptBulk = (items) => {
  if (!Array.isArray(items)) return [];
  return items.map(item => decrypt(item));
};

/**
 * Hassas veri maskeleme (log için)
 * @param {string} text - Maskelenecek metin
 * @param {number} visibleChars - Görünür karakter sayısı
 * @returns {string} - Maskelenmiş metin
 */
const maskSensitiveData = (text, visibleChars = 3) => {
  if (!text) return null;
  if (text.length <= visibleChars) return '*'.repeat(text.length);
  
  const visible = text.substring(0, visibleChars);
  const masked = '*'.repeat(text.length - visibleChars);
  return visible + masked;
};

/**
 * Telefon numarası maskeleme
 * @param {string} phone - Telefon numarası
 * @returns {string} - Maskelenmiş telefon (örn: 555***1234)
 */
const maskPhone = (phone) => {
  if (!phone) return null;
  // Son 4 ve ilk 3 hane görünsün
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length < 7) return maskSensitiveData(phone);
  
  const first = cleaned.substring(0, 3);
  const last = cleaned.substring(cleaned.length - 4);
  const middle = '*'.repeat(cleaned.length - 7);
  return first + middle + last;
};

/**
 * Email maskeleme
 * @param {string} email - Email adresi
 * @returns {string} - Maskelenmiş email (örn: j***n@example.com)
 */
const maskEmail = (email) => {
  if (!email || !email.includes('@')) return maskSensitiveData(email);
  
  const [localPart, domain] = email.split('@');
  if (localPart.length <= 2) {
    return localPart[0] + '*@' + domain;
  }
  
  const maskedLocal = localPart[0] + '*'.repeat(localPart.length - 2) + localPart[localPart.length - 1];
  return maskedLocal + '@' + domain;
};

/**
 * TC Kimlik No maskeleme
 * @param {string} tcNo - TC Kimlik No
 * @returns {string} - Maskelenmiş TC (örn: 123*****89)
 */
const maskTcNo = (tcNo) => {
  if (!tcNo) return null;
  const cleaned = tcNo.toString().replace(/\D/g, '');
  if (cleaned.length !== 11) return maskSensitiveData(tcNo);
  
  return cleaned.substring(0, 3) + '*'.repeat(5) + cleaned.substring(8);
};

module.exports = {
  encrypt,
  decrypt,
  getKeyHash,
  generateEncryptionKey,
  encryptField,
  encryptBulk,
  decryptBulk,
  maskSensitiveData,
  maskPhone,
  maskEmail,
  maskTcNo
};
