const AuditLog = require('../models/AuditLog');
const { logDataExport } = require('../middleware/auditMiddleware');

/**
 * Audit Log Controller - Güvenlik ve İşlem Geçmişi Yönetimi
 * 
 * Sadece yönetici erişebilir (KVKK/GDPR uyum gereksinimi)
 */

/**
 * Tüm audit logları getir (filtreleme ile)
 * GET /api/audit/logs
 */
exports.getAuditLogs = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      userId,
      action,
      resourceType,
      success,
      sensitiveOnly,
      page = 1,
      limit = 50
    } = req.query;

    // Query oluştur
    const query = {};

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    if (userId) query.user = userId;
    if (action) query.action = action;
    if (resourceType) query.resourceType = resourceType;
    if (success !== undefined) query.success = success === 'true';
    if (sensitiveOnly === 'true') query.sensitiveDataAccess = true;

    // Pagination
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .populate('user', 'firstName lastName email role')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Audit logları getirilemedi'
    });
  }
};

/**
 * Kullanıcı aktiviteleri
 * GET /api/audit/user/:userId
 */
exports.getUserActivity = async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;

    const activity = await AuditLog.getUserActivity(userId, parseInt(limit));

    res.json({
      success: true,
      data: activity
    });
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Kullanıcı aktiviteleri getirilemedi'
    });
  }
};

/**
 * Kaynak geçmişi
 * GET /api/audit/resource/:resourceType/:resourceId
 */
exports.getResourceHistory = async (req, res) => {
  try {
    const { resourceType, resourceId } = req.params;
    const { limit = 50 } = req.query;

    const history = await AuditLog.getResourceHistory(
      resourceType,
      resourceId,
      parseInt(limit)
    );

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get resource history error:', error);
    res.status(500).json({
      success: false,
      message: 'Kaynak geçmişi getirilemedi'
    });
  }
};

/**
 * Güvenlik olayları
 * GET /api/audit/security
 */
exports.getSecurityEvents = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const events = await AuditLog.getSecurityEvents(startDate, endDate);

    res.json({
      success: true,
      data: events
    });
  } catch (error) {
    console.error('Get security events error:', error);
    res.status(500).json({
      success: false,
      message: 'Güvenlik olayları getirilemedi'
    });
  }
};

/**
 * Hassas veri erişimleri
 * GET /api/audit/sensitive-access
 */
exports.getSensitiveDataAccess = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const access = await AuditLog.getSensitiveDataAccess(startDate, endDate);

    res.json({
      success: true,
      data: access
    });
  } catch (error) {
    console.error('Get sensitive data access error:', error);
    res.status(500).json({
      success: false,
      message: 'Hassas veri erişimleri getirilemedi'
    });
  }
};

/**
 * Aktivite raporu
 * GET /api/audit/report/activity
 */
exports.getActivityReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const report = await AuditLog.getActivityReport(startDate, endDate);

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Get activity report error:', error);
    res.status(500).json({
      success: false,
      message: 'Aktivite raporu oluşturulamadı'
    });
  }
};

/**
 * IP bazlı aktivite
 * GET /api/audit/ip/:ipAddress
 */
exports.getIpActivity = async (req, res) => {
  try {
    const { ipAddress } = req.params;
    const { limit = 100 } = req.query;

    const activity = await AuditLog.getIpActivity(ipAddress, parseInt(limit));

    res.json({
      success: true,
      data: activity
    });
  } catch (error) {
    console.error('Get IP activity error:', error);
    res.status(500).json({
      success: false,
      message: 'IP aktivitesi getirilemedi'
    });
  }
};

/**
 * Log export (CSV)
 * GET /api/audit/export
 */
exports.exportLogs = async (req, res) => {
  try {
    const { startDate, endDate, action, resourceType } = req.query;

    // Filters
    const filters = {};
    if (action) filters.action = action;
    if (resourceType) filters.resourceType = resourceType;

    // CSV oluştur
    const csv = await AuditLog.exportLogs(startDate, endDate, filters);

    // Data export log
    await logDataExport(req, req.user, 'AuditLog', filters);

    // CSV dosyası olarak indir
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=audit-logs-${new Date().toISOString()}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('Export logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Log export başarısız'
    });
  }
};

/**
 * Dashboard istatistikleri
 * GET /api/audit/stats
 */
exports.getStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const matchStage = {};
    if (startDate || endDate) {
      matchStage.timestamp = {};
      if (startDate) matchStage.timestamp.$gte = new Date(startDate);
      if (endDate) matchStage.timestamp.$lte = new Date(endDate);
    }

    // Toplam işlemler
    const totalLogs = await AuditLog.countDocuments(matchStage);

    // Başarılı/başarısız
    const successStats = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$success',
          count: { $sum: 1 }
        }
      }
    ]);

    // İşlem türleri
    const actionStats = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Kullanıcı bazlı
    const userStats = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$user',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' }
    ]);

    // Hassas veri erişimleri
    const sensitiveAccessCount = await AuditLog.countDocuments({
      ...matchStage,
      sensitiveDataAccess: true
    });

    // Güvenlik olayları
    const securityEvents = await AuditLog.countDocuments({
      ...matchStage,
      action: { $in: ['LOGIN_FAILED', 'UNAUTHORIZED_ACCESS', 'PERMISSION_DENIED'] }
    });

    res.json({
      success: true,
      data: {
        totalLogs,
        successStats,
        actionStats,
        userStats,
        sensitiveAccessCount,
        securityEvents
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'İstatistikler getirilemedi'
    });
  }
};

module.exports = exports;
