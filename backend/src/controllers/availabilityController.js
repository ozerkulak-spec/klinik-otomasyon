const Appointment = require('../models/Appointment');
const {
  getRoomAvailability,
  getAvailablePsychologistsForRoom,
  getAvailableTimeSlotsForPsychologistAndRoom
} = require('../utils/availabilityHelper');

/**
 * Müsaitlik kontrolü - 1. Adım: Tarihte müsait odaları getir
 * GET /api/availability/rooms?date=2025-11-25
 */
exports.getAvailableRooms = async (req, res) => {
  try {
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Tarih gereklidir'
      });
    }
    
    const selectedDate = new Date(date);
    const availability = await getRoomAvailability(selectedDate);
    
    res.status(200).json({
      success: true,
      date: selectedDate,
      rooms: availability
    });
  } catch (error) {
    console.error('Get available rooms error:', error);
    res.status(500).json({
      success: false,
      message: 'Müsait odalar getirilemedi'
    });
  }
};

/**
 * Müsaitlik kontrolü - 2. Adım: Tarih ve oda için müsait psikologları getir
 * GET /api/availability/psychologists?date=2025-11-25&roomId=xxx
 */
exports.getAvailablePsychologists = async (req, res) => {
  try {
    const { date, roomId } = req.query;
    
    if (!date || !roomId) {
      return res.status(400).json({
        success: false,
        message: 'Tarih ve oda bilgisi gereklidir'
      });
    }
    
    const selectedDate = new Date(date);
    const psychologists = await getAvailablePsychologistsForRoom(roomId, selectedDate);
    
    res.status(200).json({
      success: true,
      date: selectedDate,
      roomId,
      count: psychologists.length,
      psychologists
    });
  } catch (error) {
    console.error('Get available psychologists error:', error);
    res.status(500).json({
      success: false,
      message: 'Müsait psikologlar getirilemedi'
    });
  }
};

/**
 * Müsaitlik kontrolü - 3. Adım: Tarih, oda ve psikolog için müsait saatleri getir
 * GET /api/availability/time-slots?date=2025-11-25&roomId=xxx&psychologistId=yyy
 */
exports.getAvailableTimeSlots = async (req, res) => {
  try {
    const { date, roomId, psychologistId, duration } = req.query;
    
    if (!date || !roomId || !psychologistId) {
      return res.status(400).json({
        success: false,
        message: 'Tarih, oda ve psikolog bilgisi gereklidir'
      });
    }
    
    const selectedDate = new Date(date);
    const sessionDuration = duration ? parseInt(duration) : 50;
    
    const timeSlots = await getAvailableTimeSlotsForPsychologistAndRoom(
      psychologistId,
      roomId,
      selectedDate,
      sessionDuration
    );
    
    res.status(200).json({
      success: true,
      date: selectedDate,
      roomId,
      psychologistId,
      sessionDuration,
      availableSlots: timeSlots
    });
  } catch (error) {
    console.error('Get available time slots error:', error);
    res.status(500).json({
      success: false,
      message: 'Müsait saatler getirilemedi'
    });
  }
};
