const WorkingHours = require('../models/WorkingHours');
const User = require('../models/User');

/**
 * Psikolog çalışma saatlerini getir
 * GET /api/working-hours/:psychologistId
 */
exports.getWorkingHours = async (req, res) => {
  try {
    const workingHours = await WorkingHours.findOne({
      psychologist: req.params.psychologistId,
      isActive: true
    }).populate('authorizedRooms', 'name color colorCode');
    
    if (!workingHours) {
      return res.status(404).json({
        success: false,
        message: 'Çalışma saatleri bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      workingHours
    });
  } catch (error) {
    console.error('Get working hours error:', error);
    res.status(500).json({
      success: false,
      message: 'Çalışma saatleri getirilemedi'
    });
  }
};

/**
 * Psikolog çalışma saatlerini oluştur/güncelle (Yönetici veya ilgili psikolog)
 * POST /api/working-hours
 */
exports.createOrUpdateWorkingHours = async (req, res) => {
  try {
    const { 
      psychologistId, 
      weeklySchedule, 
      authorizedRooms, 
      defaultSessionDuration 
    } = req.body;
    
    // Yetki kontrolü: Yönetici mi veya kendi çalışma saatini mi düzenliyor?
    if (req.user.role !== 'yonetici' && req.user._id.toString() !== psychologistId) {
      return res.status(403).json({
        success: false,
        message: 'Bu işlem için yetkiniz yok'
      });
    }
    
    // Psikolog var mı kontrol et
    const psychologist = await User.findById(psychologistId);
    if (!psychologist || psychologist.role !== 'psikolog') {
      return res.status(404).json({
        success: false,
        message: 'Psikolog bulunamadı'
      });
    }
    
    // Varsa güncelle, yoksa oluştur
    let workingHours = await WorkingHours.findOne({ psychologist: psychologistId });
    
    if (workingHours) {
      workingHours.weeklySchedule = weeklySchedule;
      workingHours.authorizedRooms = authorizedRooms;
      workingHours.defaultSessionDuration = defaultSessionDuration;
      await workingHours.save();
    } else {
      workingHours = await WorkingHours.create({
        psychologist: psychologistId,
        weeklySchedule,
        authorizedRooms,
        defaultSessionDuration
      });
    }
    
    await workingHours.populate('authorizedRooms', 'name color colorCode');
    
    res.status(200).json({
      success: true,
      message: 'Çalışma saatleri kaydedildi',
      workingHours
    });
  } catch (error) {
    console.error('Create/Update working hours error:', error);
    res.status(500).json({
      success: false,
      message: 'Çalışma saatleri kaydedilemedi',
      error: error.message
    });
  }
};

/**
 * Tüm psikologların çalışma saatlerini getir (Yönetici/Sekreter)
 * GET /api/working-hours
 */
exports.getAllWorkingHours = async (req, res) => {
  try {
    const workingHours = await WorkingHours.find({ isActive: true })
      .populate('psychologist', 'name email title specialization')
      .populate('authorizedRooms', 'name color colorCode');
    
    res.status(200).json({
      success: true,
      count: workingHours.length,
      workingHours
    });
  } catch (error) {
    console.error('Get all working hours error:', error);
    res.status(500).json({
      success: false,
      message: 'Çalışma saatleri getirilemedi'
    });
  }
};
