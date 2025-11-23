const Room = require('../models/Room');

/**
 * Tüm odaları getir
 * GET /api/rooms
 */
exports.getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ isActive: true }).sort({ color: 1 });
    
    res.status(200).json({
      success: true,
      count: rooms.length,
      rooms
    });
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({
      success: false,
      message: 'Odalar getirilemedi'
    });
  }
};

/**
 * Yeni oda oluştur (Yönetici)
 * POST /api/rooms
 */
exports.createRoom = async (req, res) => {
  try {
    const { name, color, colorCode, description } = req.body;
    
    // Aynı renkte oda var mı kontrol et
    const existingRoom = await Room.findOne({ color });
    if (existingRoom) {
      return res.status(400).json({
        success: false,
        message: 'Bu renkte bir oda zaten var'
      });
    }
    
    const room = await Room.create({
      name,
      color,
      colorCode,
      description
    });
    
    res.status(201).json({
      success: true,
      message: 'Oda başarıyla oluşturuldu',
      room
    });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({
      success: false,
      message: 'Oda oluşturulamadı',
      error: error.message
    });
  }
};

/**
 * Oda güncelle (Yönetici)
 * PUT /api/rooms/:id
 */
exports.updateRoom = async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Oda bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Oda güncellendi',
      room
    });
  } catch (error) {
    console.error('Update room error:', error);
    res.status(500).json({
      success: false,
      message: 'Oda güncellenemedi'
    });
  }
};

/**
 * Oda sil (soft delete) (Yönetici)
 * DELETE /api/rooms/:id
 */
exports.deleteRoom = async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Oda bulunamadı'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Oda silindi'
    });
  } catch (error) {
    console.error('Delete room error:', error);
    res.status(500).json({
      success: false,
      message: 'Oda silinemedi'
    });
  }
};
