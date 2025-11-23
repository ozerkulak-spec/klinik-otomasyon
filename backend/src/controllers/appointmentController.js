const Appointment = require('../models/Appointment');
const Room = require('../models/Room');
const User = require('../models/User');
const WorkingHours = require('../models/WorkingHours');
const { 
  isTimeOverlap,
  getPsychologistBusySlots,
  getRoomBusySlots 
} = require('../utils/availabilityHelper');

/**
 * Randevu oluştur (Sekreter/Yönetici)
 * POST /api/appointments
 */
exports.createAppointment = async (req, res) => {
  try {
    const {
      clientId, // Yeni: Client ID
      clientName,
      clientPhone,
      psychologistId,
      roomId,
      date,
      startTime,
      duration,
      notes,
      price
    } = req.body;
    
    // Validasyon
    if ((!clientId && (!clientName || !clientPhone)) || !psychologistId || !roomId || !date || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'Tüm zorunlu alanlar doldurulmalıdır'
      });
    }
    
    // Bitiş saatini hesapla
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + (duration || 50);
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    const endTime = `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
    
    const appointmentDate = new Date(date);
    
    // Çakışma kontrolü - Psikolog
    const psychologistBusy = await getPsychologistBusySlots(psychologistId, appointmentDate);
    const hasPsychologistConflict = psychologistBusy.some(slot =>
      isTimeOverlap(startTime, endTime, slot.startTime, slot.endTime)
    );
    
    if (hasPsychologistConflict) {
      return res.status(409).json({
        success: false,
        message: 'Psikolog bu saatte başka bir seansa sahip'
      });
    }
    
    // Çakışma kontrolü - Oda
    const roomBusy = await getRoomBusySlots(roomId, appointmentDate);
    const hasRoomConflict = roomBusy.some(slot =>
      isTimeOverlap(startTime, endTime, slot.startTime, slot.endTime)
    );
    
    if (hasRoomConflict) {
      return res.status(409).json({
        success: false,
        message: 'Bu oda bu saatte dolu'
      });
    }
    
    // Randevu oluştur
    const appointmentData = {
      psychologist: psychologistId,
      room: roomId,
      date: appointmentDate,
      startTime,
      endTime,
      duration: duration || 50,
      notes,
      sessionPrice: price || 0,
      createdBy: req.user._id
    };

    // Client bilgisi ekle
    if (clientId) {
      appointmentData.client = clientId;
    } else {
      appointmentData.clientName = clientName;
      appointmentData.clientPhone = clientPhone;
    }

    const appointment = new Appointment(appointmentData);
    await appointment.save();
    
    // SessionFinance kaydı oluştur (eğer fiyat varsa ve client varsa)
    if (price && price > 0 && clientId) {
      const Client = require('../models/Client');
      const SessionFinance = require('../models/SessionFinance');
      const { calculateSessionCommission } = require('../utils/commissionCalculator');
      
      const client = await Client.findById(clientId);
      const psychologist = await User.findById(psychologistId);
      
      if (client && psychologist) {
        // Komisyon hesapla
        const commission = await calculateSessionCommission(
          appointment._id,
          clientId,
          psychologistId,
          price,
          psychologist
        );
        
        // SessionFinance kaydı oluştur
        const sessionFinance = await SessionFinance.create({
          appointment: appointment._id,
          psychologist: psychologistId,
          client: clientId,
          sessionPrice: price,
          commissionType: commission.commissionType,
          clinicShare: commission.clinicShare,
          psychologistShare: commission.psychologistShare,
          clinicPercentage: commission.clinicPercentage,
          psychologistPercentage: commission.psychologistPercentage,
          appliedCommissionRule: commission.appliedRule,
          commissionRuleLevel: commission.ruleLevel,
          sessionDate: appointmentDate,
          financialStatus: 'unpaid'
        });
        
        // Appointment'a SessionFinance referansını ekle
        appointment.sessionFinance = sessionFinance._id;
        await appointment.save();
      }
    }
    
    await appointment.populate([
      { path: 'psychologist', select: 'name title' },
      { path: 'room', select: 'name color' },
      { path: 'client', select: 'firstName lastName' },
      { path: 'createdBy', select: 'name' }
    ]);
    
    res.status(201).json({
      success: true,
      message: 'Randevu başarıyla oluşturuldu',
      appointment
    });
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu oluşturulamadı',
      error: error.message
    });
  }
};

/**
 * Randevuları getir (filtreleme ile)
 * GET /api/appointments
 */
exports.getAppointments = async (req, res) => {
  try {
    const { date, psychologistId, roomId, status, startDate, endDate } = req.query;
    
    const query = {};
    
    // Tarih filtresi
    if (date) {
      const selectedDate = new Date(date);
      query.date = {
        $gte: new Date(selectedDate.setHours(0, 0, 0, 0)),
        $lte: new Date(selectedDate.setHours(23, 59, 59, 999))
      };
    } else if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    // Psikolog filtresi
    if (psychologistId) {
      query.psychologist = psychologistId;
    }
    
    // Oda filtresi
    if (roomId) {
      query.room = roomId;
    }
    
    // Durum filtresi
    if (status) {
      query.status = status;
    }
    
    // Eğer psikolog giriş yaptıysa sadece kendi randevularını görsün
    if (req.user.role === 'psikolog') {
      query.psychologist = req.user._id;
    }
    
    const appointments = await Appointment.find(query)
      .populate('psychologist', 'name title specialization')
      .populate('room', 'name color colorCode')
      .populate('createdBy', 'name')
      .sort({ date: 1, startTime: 1 });
    
    res.status(200).json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Randevular getirilemedi'
    });
  }
};

/**
 * Tek randevu detayını getir
 * GET /api/appointments/:id
 */
exports.getAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('psychologist', 'name title specialization email phone')
      .populate('room', 'name color colorCode')
      .populate('createdBy', 'name')
      .populate('cancelledBy', 'name');
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Randevu bulunamadı'
      });
    }
    
    // Psikolog sadece kendi randevusunu görebilir
    if (req.user.role === 'psikolog' && 
        appointment.psychologist._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Bu randevuyu görüntüleme yetkiniz yok'
      });
    }
    
    res.status(200).json({
      success: true,
      appointment
    });
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu getirilemedi'
    });
  }
};

/**
 * Randevu güncelle (Sekreter/Yönetici)
 * PUT /api/appointments/:id
 */
exports.updateAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Randevu bulunamadı'
      });
    }
    
    // İptal edilmiş randevular güncellenemez
    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'İptal edilmiş randevu güncellenemez'
      });
    }
    
    const updatedAppointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate([
      { path: 'psychologist', select: 'name title' },
      { path: 'room', select: 'name color colorCode' }
    ]);
    
    res.status(200).json({
      success: true,
      message: 'Randevu güncellendi',
      appointment: updatedAppointment
    });
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu güncellenemedi'
    });
  }
};

/**
 * Randevu iptal et
 * DELETE /api/appointments/:id
 */
exports.cancelAppointment = async (req, res) => {
  try {
    const { reason } = req.body;
    
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Randevu bulunamadı'
      });
    }
    
    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Randevu zaten iptal edilmiş'
      });
    }
    
    appointment.status = 'cancelled';
    appointment.cancelledAt = new Date();
    appointment.cancelledBy = req.user._id;
    appointment.cancellationReason = reason || '';
    
    await appointment.save();
    
    res.status(200).json({
      success: true,
      message: 'Randevu iptal edildi',
      appointment
    });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Randevu iptal edilemedi'
    });
  }
};
