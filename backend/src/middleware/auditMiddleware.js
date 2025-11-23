const AuditLog = require('../models/AuditLog');

/**
 * Audit Logging Middleware
 * 
 * Tüm HTTP isteklerini loglar
 * Kritik işlemler için özel loglama yapar
 */

/**
 * IP adresini al
 */
const getIpAddress = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() ||
         req.headers['x-real-ip'] ||
         req.connection.remoteAddress ||
         req.socket.remoteAddress ||
         req.ip ||
         'unknown';
};

/**
 * User agent al
 */
const getUserAgent = (req) => {
  return req.headers['user-agent'] || 'unknown';
};

/**
 * Genel audit log middleware
 * Tüm istekleri loglamaz, sadece kritik endpoint'leri loglar
 */
const auditLogMiddleware = (action, resourceType = null) => {
  return async (req, res, next) => {
    // Original send fonksiyonunu sakla
    const originalSend = res.send;
    const originalJson = res.json;

    // Response'u yakalayabilmek için override et
    let responseData = null;
    let statusCode = 200;

    res.send = function(data) {
      responseData = data;
      statusCode = res.statusCode;
      res.send = originalSend;
      return originalSend.call(this, data);
    };

    res.json = function(data) {
      responseData = data;
      statusCode = res.statusCode;
      res.json = originalJson;
      return originalJson.call(this, data);
    };

    // Response bittiğinde log oluştur
    res.on('finish', async () => {
      try {
        // Sadece authenticated user'lar için log
        if (!req.user) return;

        const success = statusCode >= 200 && statusCode < 400;
        let errorMessage = null;

        // Hata mesajını yakala
        if (!success && responseData) {
          try {
            const parsed = typeof responseData === 'string' ? JSON.parse(responseData) : responseData;
            errorMessage = parsed.message || parsed.error || 'Unknown error';
          } catch (e) {
            errorMessage = 'Error parsing response';
          }
        }

        // Resource ID'yi belirle (params, body veya response'dan)
        let resourceId = req.params.id || req.params.clientId || req.params.appointmentId || null;
        
        // Response'dan ID çekmeye çalış (CREATE işlemleri için)
        if (!resourceId && responseData && success) {
          try {
            const parsed = typeof responseData === 'string' ? JSON.parse(responseData) : responseData;
            resourceId = parsed.data?._id || parsed.data?.id || null;
          } catch (e) {
            // Ignore
          }
        }

        // Hassas veri erişimi kontrolü
        const sensitiveActions = ['CLIENT_VIEW', 'CLIENT_UPDATE', 'SESSION_NOTE_VIEW', 'FINANCE_VIEW'];
        const sensitiveDataAccess = sensitiveActions.includes(action);

        // Audit log oluştur
        await AuditLog.createLog({
          user: req.user.userId,
          action,
          resourceType,
          resourceId,
          ipAddress: getIpAddress(req),
          userAgent: getUserAgent(req),
          details: {
            method: req.method,
            path: req.path,
            query: req.query,
            // Body'yi logla ama şifreleri çıkar
            body: sanitizeBody(req.body)
          },
          success,
          errorMessage,
          sensitiveDataAccess
        });
      } catch (error) {
        // Audit log hatası ana işlemi etkilememeli
        console.error('Audit logging error:', error);
      }
    });

    next();
  };
};

/**
 * Body'den hassas verileri temizle
 */
const sanitizeBody = (body) => {
  if (!body || typeof body !== 'object') return body;

  const sanitized = { ...body };
  
  // Şifreleri kaldır
  if (sanitized.password) sanitized.password = '***';
  if (sanitized.newPassword) sanitized.newPassword = '***';
  if (sanitized.oldPassword) sanitized.oldPassword = '***';
  if (sanitized.confirmPassword) sanitized.confirmPassword = '***';
  
  // Token'ları kaldır
  if (sanitized.token) sanitized.token = '***';
  if (sanitized.refreshToken) sanitized.refreshToken = '***';
  
  return sanitized;
};

/**
 * Manuel log oluştur (controller'lardan kullanılabilir)
 */
const logAction = async ({
  user,
  action,
  resourceType = null,
  resourceId = null,
  req = null,
  details = {},
  success = true,
  errorMessage = null,
  sensitiveDataAccess = false
}) => {
  try {
    await AuditLog.createLog({
      user: user._id || user,
      action,
      resourceType,
      resourceId,
      ipAddress: req ? getIpAddress(req) : 'system',
      userAgent: req ? getUserAgent(req) : 'system',
      details,
      success,
      errorMessage,
      sensitiveDataAccess
    });
  } catch (error) {
    console.error('Manual audit logging error:', error);
  }
};

/**
 * Login log middleware (özel)
 */
const logLogin = async (req, user, success = true, errorMessage = null) => {
  try {
    await AuditLog.createLog({
      user: user?._id || user,
      action: success ? 'LOGIN' : 'LOGIN_FAILED',
      resourceType: 'User',
      resourceId: user?._id || user,
      ipAddress: getIpAddress(req),
      userAgent: getUserAgent(req),
      details: {
        email: req.body.email,
        phone: req.body.phone,
        loginMethod: req.body.email ? 'email' : 'phone'
      },
      success,
      errorMessage
    });
  } catch (error) {
    console.error('Login audit logging error:', error);
  }
};

/**
 * Logout log
 */
const logLogout = async (req, user) => {
  try {
    await AuditLog.createLog({
      user: user._id || user,
      action: 'LOGOUT',
      resourceType: 'User',
      resourceId: user._id || user,
      ipAddress: getIpAddress(req),
      userAgent: getUserAgent(req),
      details: {},
      success: true
    });
  } catch (error) {
    console.error('Logout audit logging error:', error);
  }
};

/**
 * Yetkisiz erişim log
 */
const logUnauthorizedAccess = async (req, user = null) => {
  try {
    await AuditLog.createLog({
      user: user?._id || user || 'anonymous',
      action: 'UNAUTHORIZED_ACCESS',
      resourceType: null,
      resourceId: null,
      ipAddress: getIpAddress(req),
      userAgent: getUserAgent(req),
      details: {
        method: req.method,
        path: req.path,
        query: req.query
      },
      success: false,
      errorMessage: 'Unauthorized access attempt'
    });
  } catch (error) {
    console.error('Unauthorized access logging error:', error);
  }
};

/**
 * Yetki reddi log
 */
const logPermissionDenied = async (req, user, requiredRole) => {
  try {
    await AuditLog.createLog({
      user: user._id || user,
      action: 'PERMISSION_DENIED',
      resourceType: null,
      resourceId: null,
      ipAddress: getIpAddress(req),
      userAgent: getUserAgent(req),
      details: {
        method: req.method,
        path: req.path,
        userRole: user.role,
        requiredRole
      },
      success: false,
      errorMessage: 'Insufficient permissions'
    });
  } catch (error) {
    console.error('Permission denied logging error:', error);
  }
};

/**
 * Data export log (KVKK kritik)
 */
const logDataExport = async (req, user, resourceType, filters = {}) => {
  try {
    await AuditLog.createLog({
      user: user._id || user,
      action: 'DATA_EXPORT',
      resourceType,
      resourceId: null,
      ipAddress: getIpAddress(req),
      userAgent: getUserAgent(req),
      details: {
        exportType: resourceType,
        filters,
        timestamp: new Date()
      },
      success: true,
      sensitiveDataAccess: true
    });
  } catch (error) {
    console.error('Data export logging error:', error);
  }
};

module.exports = {
  auditLogMiddleware,
  logAction,
  logLogin,
  logLogout,
  logUnauthorizedAccess,
  logPermissionDenied,
  logDataExport,
  getIpAddress,
  getUserAgent
};
