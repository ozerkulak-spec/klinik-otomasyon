const SpecialDay = require('../models/SpecialDay');

/**
 * Özel gün ekle (Psikolog kendi için veya Yönetici)
 * POST /api/special-days
 */
exports.createSpecialDay = async (req, res) => {
  try {
    const { psychologistId, date, type, customTimeSlots, reason } = req.body;
    
    // Yetki kontrolü
    if (req.user.role !== 'yonetici' && req.user._id.toString() !== psychologistId) {
      return res.status(403).json({
        success: false,
        message: 'Bu işlem için yetkiniz yok'
      });
    }
    
    // Aynı tarihte özel gün var mı kontrol et
    const existingSpecialDay = await SpecialDay.findOne({
      psychologist: psychologistId,
      date: {
        $gte: new Date(new Date(date).setHours(0, 0, 0, 0)),
        $lt: new Date(new Date(date).setHours(23, 59, 59, 999))
      }
    });
    
    if (existingSpecialDay) {
      return res.status(400).json({
        success: false,
        message: 'Bu tarih için zaten özel gün tanımlanmış'
      });
    }
    
    const specialDay = await SpecialDay.create({
      psychologist: psychologistId,
      date,
      type,
      customTimeSlots: type === 'custom' ? customTimeSlots : [],
      reason
    });
    
    res.status(201).json({
      success: true,
      message: 'Özel gün eklendi',
      specialDay
    });
  } catch (error) {
    console.error('Create special day error:', error);
    res.status(500).json({
      success: false,
      message: 'Özel gün eklenemedi',
      error: error.message
    });
  }
};

/**
 * Psikolog özel günlerini getir
 * GET /api/special-days/:psychologistId
 */
exports.getSpecialDays = async (req, res) => {
  try {
    const { psychologistId } = req.params;
    const { startDate, endDate } = req.query;
    
    const query = { psychologist: psychologistId };
    
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    const specialDays = await SpecialDay.find(query).sort({ date: 1 });
    
    res.status(200).json({
      success: true,
      count: specialDays.length,
      specialDays
    });
  } catch (error) {
    console.error('Get special days error:', error);
    res.status(500).json({
      success: false,
      message: 'Özel günler getirilemedi'
    });
  }
};

/**
 * Özel gün sil
 * DELETE /api/special-days/:id
 */
exports.deleteSpecialDay = async (req, res) => {
  try {
    const specialDay = await SpecialDay.findById(req.params.id);
    
    if (!specialDay) {
      return res.status(404).json({
        success: false,
        message: 'Özel gün bulunamadı'
      });
    }
    
    // Yetki kontrolü
    if (req.user.role !== 'yonetici' && 
        req.user._id.toString() !== specialDay.psychologist.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Bu işlem için yetkiniz yok'
      });
    }
    
    await specialDay.deleteOne();
    
    res.status(200).json({
      success: true,
      message: 'Özel gün silindi'
    });
  } catch (error) {
    console.error('Delete special day error:', error);
    res.status(500).json({
      success: false,
      message: 'Özel gün silinemedi'
    });
  }
};
