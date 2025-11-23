const mongoose = require('mongoose');

/**
 * Audit Log Model - İşlem Geçmişi (KVKK Uyumlu)
 * 
 * Tüm kritik işlemleri kaydeder:
 * - Giriş/çıkış
 * - CRUD işlemleri (randevu, ödeme, gider, danışan vb.)
 * - Yetkisiz erişim denemeleri
 * - Hassas veri erişimleri
 * 
 * Retention: 5 yıl
 */

const auditLogSchema = new mongoose.Schema({
  // Kim?
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Kullanıcı bilgileri (snapshot - silinse bile log kalmalı)
  userSnapshot: {
    email: String,
    firstName: String,
    lastName: String,
    role: {
      type: String,
      enum: ['yonetici', 'sekreter', 'psikolog'],
      required: true
    }
  },

  // Ne yaptı?
  action: {
    type: String,
    required: true,
    enum: [
      // Auth
      'LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'PASSWORD_RESET_REQUEST', 'PASSWORD_RESET_COMPLETE',
      // User
      'USER_CREATE', 'USER_UPDATE', 'USER_DELETE', 'USER_VIEW',
      // Client
      'CLIENT_CREATE', 'CLIENT_UPDATE', 'CLIENT_DELETE', 'CLIENT_VIEW', 'CLIENT_SEARCH',
      // Appointment
      'APPOINTMENT_CREATE', 'APPOINTMENT_UPDATE', 'APPOINTMENT_DELETE', 'APPOINTMENT_VIEW',
      // Payment
      'PAYMENT_CREATE', 'PAYMENT_UPDATE', 'PAYMENT_DELETE', 'PAYMENT_VIEW',
      // Finance
      'FINANCE_UPDATE', 'COMMISSION_CHANGE', 'PSYCHOLOGIST_PAYMENT', 'FINANCE_VIEW',
      // Expense
      'EXPENSE_CREATE', 'EXPENSE_UPDATE', 'EXPENSE_DELETE', 'EXPENSE_APPROVE', 'EXPENSE_VIEW',
      // Session Notes
      'SESSION_NOTE_CREATE', 'SESSION_NOTE_UPDATE', 'SESSION_NOTE_DELETE', 'SESSION_NOTE_VIEW',
      // Reports
      'REPORT_GENERATE', 'REPORT_EXPORT',
      // Security
      'UNAUTHORIZED_ACCESS', 'PERMISSION_DENIED', 'DATA_EXPORT',
      // System
      'SYSTEM_CONFIG_CHANGE', 'BACKUP_CREATE', 'BACKUP_RESTORE'
    ],
    index: true
  },

  // Hangi kaynak?
  resourceType: {
    type: String,
    enum: [
      'User', 'Client', 'Appointment', 'Payment', 'SessionFinance', 'Expense', 
      'SessionNote', 'CommissionRule', 'PsychologistPayment', 'Room', 'Report', 'System'
    ],
    index: true
  },

  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true
  },

  // Ne zaman?
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
    index: true
  },

  // Nereden?
  ipAddress: {
    type: String,
    required: true
  },

  userAgent: {
    type: String
  },

  // Detaylar
  details: {
    type: mongoose.Schema.Types.Mixed,
    // Değişiklik öncesi/sonrası snapshot
    // { before: {...}, after: {...}, changes: [...] }
  },

  // Başarılı mı?
  success: {
    type: Boolean,
    default: true
  },

  // Hata mesajı (başarısızsa)
  errorMessage: {
    type: String
  },

  // Hassas veri erişimi mi?
  sensitiveDataAccess: {
    type: Boolean,
    default: false
  },

  // Retention metadata
  expiresAt: {
    type: Date,
    default: function() {
      // 5 yıl sonra silinecek
      return new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000);
    },
    index: true
  }
}, {
  timestamps: false // timestamp alanı manuel yönetiliyor
});

// Compound indexes
auditLogSchema.index({ user: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1, timestamp: -1 });
auditLogSchema.index({ ipAddress: 1, timestamp: -1 });
auditLogSchema.index({ success: 1, timestamp: -1 });

/**
 * Static method: Audit log oluştur
 */
auditLogSchema.statics.createLog = async function({
  user,
  action,
  resourceType = null,
  resourceId = null,
  ipAddress,
  userAgent = null,
  details = {},
  success = true,
  errorMessage = null,
  sensitiveDataAccess = false
}) {
  try {
    // User snapshot al (silinirse bile log kalmalı)
    let userSnapshot = {};
    if (user && user._id) {
      const User = mongoose.model('User');
      const userDoc = await User.findById(user._id || user).select('email firstName lastName role');
      if (userDoc) {
        userSnapshot = {
          email: userDoc.email,
          firstName: userDoc.firstName,
          lastName: userDoc.lastName,
          role: userDoc.role
        };
      }
    }

    const log = await this.create({
      user: user._id || user,
      userSnapshot,
      action,
      resourceType,
      resourceId,
      ipAddress,
      userAgent,
      details,
      success,
      errorMessage,
      sensitiveDataAccess
    });

    return log;
  } catch (error) {
    console.error('Audit log creation error:', error);
    // Log hatası ana işlemi etkilememeli
    return null;
  }
};

/**
 * Static method: Kullanıcı aktivitelerini getir
 */
auditLogSchema.statics.getUserActivity = async function(userId, limit = 50) {
  return this.find({ user: userId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
};

/**
 * Static method: Kaynak geçmişini getir
 */
auditLogSchema.statics.getResourceHistory = async function(resourceType, resourceId, limit = 50) {
  return this.find({ resourceType, resourceId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('user', 'firstName lastName email role')
    .lean();
};

/**
 * Static method: Güvenlik olayları
 */
auditLogSchema.statics.getSecurityEvents = async function(startDate, endDate) {
  const securityActions = [
    'LOGIN_FAILED', 'UNAUTHORIZED_ACCESS', 'PERMISSION_DENIED', 'DATA_EXPORT'
  ];

  const query = { action: { $in: securityActions } };
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  return this.find(query)
    .sort({ timestamp: -1 })
    .populate('user', 'firstName lastName email role')
    .lean();
};

/**
 * Static method: Hassas veri erişimleri
 */
auditLogSchema.statics.getSensitiveDataAccess = async function(startDate, endDate) {
  const query = { sensitiveDataAccess: true };
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  return this.find(query)
    .sort({ timestamp: -1 })
    .populate('user', 'firstName lastName email role')
    .lean();
};

/**
 * Static method: Aktivite raporu
 */
auditLogSchema.statics.getActivityReport = async function(startDate, endDate) {
  const matchStage = {};
  if (startDate || endDate) {
    matchStage.timestamp = {};
    if (startDate) matchStage.timestamp.$gte = new Date(startDate);
    if (endDate) matchStage.timestamp.$lte = new Date(endDate);
  }

  const pipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: {
          action: '$action',
          user: '$user',
          date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }
        },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.date': -1, count: -1 }
    }
  ];

  return this.aggregate(pipeline);
};

/**
 * Static method: IP bazlı aktivite
 */
auditLogSchema.statics.getIpActivity = async function(ipAddress, limit = 100) {
  return this.find({ ipAddress })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('user', 'firstName lastName email role')
    .lean();
};

/**
 * Static method: Log export (CSV format)
 */
auditLogSchema.statics.exportLogs = async function(startDate, endDate, filters = {}) {
  const query = { ...filters };
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  const logs = await this.find(query)
    .populate('user', 'firstName lastName email role')
    .sort({ timestamp: -1 })
    .lean();

  // CSV header
  const csvRows = [
    'Tarih,Kullanıcı,Rol,İşlem,Kaynak,IP,Başarılı,Detaylar'
  ];

  // CSV rows
  logs.forEach(log => {
    const row = [
      log.timestamp.toISOString(),
      log.userSnapshot ? `${log.userSnapshot.firstName} ${log.userSnapshot.lastName}` : 'N/A',
      log.userSnapshot?.role || 'N/A',
      log.action,
      log.resourceType || 'N/A',
      log.ipAddress,
      log.success ? 'Evet' : 'Hayır',
      log.errorMessage || JSON.stringify(log.details || {})
    ];
    csvRows.push(row.map(cell => `"${cell}"`).join(','));
  });

  return csvRows.join('\n');
};

/**
 * TTL index: 5 yıl sonra otomatik sil
 */
auditLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = AuditLog;
