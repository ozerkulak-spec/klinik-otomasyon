const { logPermissionDenied } = require('./auditMiddleware');

/**
 * Role-Based Access Control (RBAC) Middleware
 * 
 * Kullanıcı rollerine göre endpoint erişimi kontrol eder
 * Yönetici > Sekreter > Psikolog hiyerarşisi
 */

/**
 * Rol hierarşisi
 */
const ROLE_HIERARCHY = {
  yonetici: 3,    // En yüksek yetki
  sekreter: 2,    // Orta seviye
  psikolog: 1     // Sınırlı yetki
};

/**
 * Basit rol kontrolü (belirtilen rollere izin ver)
 */
const authorize = (allowedRoles = []) => {
  return async (req, res, next) => {
    try {
      // Kullanıcı authenticate edilmiş mi kontrol et
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Kimlik doğrulama gerekli'
        });
      }

      // Kullanıcının rolü izin verilen roller içinde mi?
      if (!allowedRoles.includes(req.user.role)) {
        await logPermissionDenied(req, req.user, allowedRoles);
        return res.status(403).json({
          success: false,
          message: 'Bu işlem için yetkiniz yok',
          requiredRoles: allowedRoles,
          userRole: req.user.role
        });
      }

      next();
    } catch (error) {
      console.error('Authorization error:', error);
      return res.status(500).json({
        success: false,
        message: 'Yetkilendirme hatası'
      });
    }
  };
};

/**
 * Minimum rol seviyesi kontrolü
 */
const requireMinRole = (minRole) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Kimlik doğrulama gerekli'
        });
      }

      const userRoleLevel = ROLE_HIERARCHY[req.user.role] || 0;
      const minRoleLevel = ROLE_HIERARCHY[minRole] || 0;

      if (userRoleLevel < minRoleLevel) {
        await logPermissionDenied(req, req.user, minRole);
        return res.status(403).json({
          success: false,
          message: `Bu işlem için en az ${minRole} yetkisi gerekli`,
          userRole: req.user.role,
          requiredRole: minRole
        });
      }

      next();
    } catch (error) {
      console.error('Min role authorization error:', error);
      return res.status(500).json({
        success: false,
        message: 'Yetkilendirme hatası'
      });
    }
  };
};

/**
 * Sadece yönetici
 */
const adminOnly = authorize(['yonetici']);

/**
 * Yönetici veya sekreter
 */
const adminOrSecretary = authorize(['yonetici', 'sekreter']);

/**
 * Tüm roller
 */
const anyRole = authorize(['yonetici', 'sekreter', 'psikolog']);

/**
 * Kaynak sahibi veya yönetici kontrolü
 * (Örn: Psikolog sadece kendi randevularını görebilir, yönetici hepsini)
 */
const ownerOrAdmin = (resourceUserIdField = 'psychologist') => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Kimlik doğrulama gerekli'
        });
      }

      // Yönetici her şeye erişebilir
      if (req.user.role === 'yonetici') {
        return next();
      }

      // Kaynak sahibi kontrolü (body, params veya query'den)
      const resourceUserId = 
        req.body[resourceUserIdField] || 
        req.params[resourceUserIdField] ||
        req.query[resourceUserIdField];

      if (!resourceUserId) {
        // Resource user ID belirtilmemişse, kullanıcının kendi ID'sine set et
        req.body[resourceUserIdField] = req.user.userId;
        req.query[resourceUserIdField] = req.user.userId;
        return next();
      }

      // Kaynak sahibi mi kontrol et
      if (resourceUserId.toString() !== req.user.userId.toString()) {
        await logPermissionDenied(req, req.user, 'owner or admin');
        return res.status(403).json({
          success: false,
          message: 'Bu kaynağa erişim yetkiniz yok'
        });
      }

      next();
    } catch (error) {
      console.error('Owner or admin authorization error:', error);
      return res.status(500).json({
        success: false,
        message: 'Yetkilendirme hatası'
      });
    }
  };
};

/**
 * KVKK Hassas Veri Erişim Kontrolü
 * Sadece yetkililer hassas verilere erişebilir
 */
const sensitiveDataAccess = (allowedRoles = ['yonetici', 'sekreter']) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Kimlik doğrulama gerekli'
        });
      }

      if (!allowedRoles.includes(req.user.role)) {
        await logPermissionDenied(req, req.user, allowedRoles);
        return res.status(403).json({
          success: false,
          message: 'Hassas verilere erişim yetkiniz yok (KVKK)',
          requiredRoles: allowedRoles
        });
      }

      // Request'e hassas veri erişimi flag'i ekle (audit log için)
      req.sensitiveDataAccess = true;

      next();
    } catch (error) {
      console.error('Sensitive data access error:', error);
      return res.status(500).json({
        success: false,
        message: 'Yetkilendirme hatası'
      });
    }
  };
};

/**
 * Finansal veri erişim kontrolü
 * Psikologlar klinik finansal detaylarını göremez
 */
const financialDataAccess = authorize(['yonetici', 'sekreter']);

/**
 * Gizli gider erişim kontrolü
 * Sadece yönetici gizli giderleri görebilir
 */
const secretExpenseAccess = authorize(['yonetici']);

/**
 * Yönetici notları erişim kontrolü
 * Sekreter ve psikolog göremez
 */
const adminNotesAccess = authorize(['yonetici']);

/**
 * Permission checker utility
 */
const hasPermission = (user, allowedRoles) => {
  if (!user || !user.role) return false;
  return allowedRoles.includes(user.role);
};

/**
 * Role level karşılaştırma
 */
const hasMinRole = (user, minRole) => {
  if (!user || !user.role) return false;
  const userLevel = ROLE_HIERARCHY[user.role] || 0;
  const minLevel = ROLE_HIERARCHY[minRole] || 0;
  return userLevel >= minLevel;
};

/**
 * Kaynak sahipliği kontrolü
 */
const isOwner = (user, resourceUserId) => {
  if (!user || !resourceUserId) return false;
  return user.userId.toString() === resourceUserId.toString();
};

/**
 * Yönetici mi kontrolü
 */
const isAdmin = (user) => {
  return user && user.role === 'yonetici';
};

/**
 * Dynamic permission checker (frontend için kullanılabilir)
 */
const checkPermission = (req, res) => {
  try {
    const { resource, action } = req.body;

    if (!req.user) {
      return res.json({
        success: true,
        hasPermission: false,
        message: 'Kullanıcı oturumu yok'
      });
    }

    // Permission matrix
    const permissions = {
      client: {
        view: ['yonetici', 'sekreter', 'psikolog'],
        create: ['yonetici', 'sekreter'],
        update: ['yonetici', 'sekreter'],
        delete: ['yonetici']
      },
      appointment: {
        view: ['yonetici', 'sekreter', 'psikolog'],
        create: ['yonetici', 'sekreter'],
        update: ['yonetici', 'sekreter'],
        delete: ['yonetici', 'sekreter']
      },
      payment: {
        view: ['yonetici', 'sekreter'],
        create: ['yonetici', 'sekreter'],
        update: ['yonetici'],
        delete: ['yonetici']
      },
      expense: {
        view: ['yonetici', 'sekreter'],
        create: ['yonetici', 'sekreter'],
        update: ['yonetici', 'sekreter'],
        delete: ['yonetici', 'sekreter'],
        viewSecret: ['yonetici'],
        approve: ['yonetici']
      },
      finance: {
        view: ['yonetici'],
        update: ['yonetici'],
        commission: ['yonetici']
      },
      user: {
        view: ['yonetici'],
        create: ['yonetici'],
        update: ['yonetici'],
        delete: ['yonetici']
      },
      report: {
        view: ['yonetici'],
        export: ['yonetici']
      }
    };

    const allowedRoles = permissions[resource]?.[action] || [];
    const hasAccess = allowedRoles.includes(req.user.role);

    res.json({
      success: true,
      hasPermission: hasAccess,
      userRole: req.user.role,
      allowedRoles
    });
  } catch (error) {
    console.error('Check permission error:', error);
    res.status(500).json({
      success: false,
      message: 'Permission kontrolü başarısız'
    });
  }
};

module.exports = {
  authorize,
  requireMinRole,
  adminOnly,
  adminOrSecretary,
  anyRole,
  ownerOrAdmin,
  sensitiveDataAccess,
  financialDataAccess,
  secretExpenseAccess,
  adminNotesAccess,
  hasPermission,
  hasMinRole,
  isOwner,
  isAdmin,
  checkPermission,
  ROLE_HIERARCHY
};
