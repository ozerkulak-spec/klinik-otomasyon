const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Client = require('../models/Client');
const PsychologistEarning = require('../models/PsychologistEarning');
const WorkingHours = require('../models/WorkingHours');
const SpecialDay = require('../models/SpecialDay');
const SessionNote = require('../models/SessionNote');
const Room = require('../models/Room');

// Psikolog kendi profilini getir
exports.getMyProfile = async (req, res) => {
  try {
    const psychologist = await User.findById(req.user.id)
      .select('-password');

    if (!psychologist || psychologist.role !== 'psikolog') {
      return res.status(404).json({ message: 'Psikolog bulunamadı' });
    }

    // Çalışma saatlerini getir
    const workingHours = await WorkingHours.findOne({ psychologist: req.user.id })
      .populate('authorizedRooms', 'name color');

    // Özel günleri getir
    const specialDays = await SpecialDay.find({
      psychologist: req.user.id,
      date: { $gte: new Date() }
    }).sort({ date: 1 });

    res.json({
      profile: psychologist,
      workingHours,
      specialDays
    });

  } catch (error) {
    console.error('Profil getirme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Psikolog profilini güncelle
exports.updateMyProfile = async (req, res) => {
  try {
    const { phone, address, psychologistInfo } = req.body;

    const psychologist = await User.findById(req.user.id);
    if (!psychologist) {
      return res.status(404).json({ message: 'Psikolog bulunamadı' });
    }

    // Güncellenebilir alanlar
    if (phone) psychologist.phone = phone;
    if (address) psychologist.address = address;

    // Psikolog bilgileri (sınırlı)
    if (psychologistInfo) {
      if (psychologistInfo.biography) {
        psychologist.psychologistInfo.biography = psychologistInfo.biography;
      }
    }

    await psychologist.save();

    res.json({
      message: 'Profil başarıyla güncellendi',
      profile: psychologist
    });

  } catch (error) {
    console.error('Profil güncelleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Kendi danışanlarını listele
exports.getMyClients = async (req, res) => {
  try {
    const clients = await Client.find({
      assignedPsychologist: req.user.id,
      isActive: true
    }).sort({ firstName: 1 });

    // Her danışan için son seans bilgisi
    const clientsWithStats = await Promise.all(
      clients.map(async (client) => {
        const totalSessions = await Appointment.countDocuments({
          client: client._id,
          psychologist: req.user.id
        });

        const completedSessions = await Appointment.countDocuments({
          client: client._id,
          psychologist: req.user.id,
          status: 'completed'
        });

        const lastSession = await Appointment.findOne({
          client: client._id,
          psychologist: req.user.id
        }).sort({ date: -1 });

        return {
          ...client.toObject(),
          stats: {
            totalSessions,
            completedSessions,
            lastSessionDate: lastSession?.date
          }
        };
      })
    );

    res.json({ clients: clientsWithStats });

  } catch (error) {
    console.error('Danışan listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Kendi seanslarını listele
exports.getMySessions = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;

    const filter = { psychologist: req.user.id };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    if (status) {
      filter.status = status;
    }

    const sessions = await Appointment.find(filter)
      .populate('client', 'firstName lastName phone')
      .populate('room', 'name color')
      .sort({ date: -1, startTime: 1 });

    // Her seans için kazanç bilgisi
    const sessionsWithEarnings = await Promise.all(
      sessions.map(async (session) => {
        const earning = await PsychologistEarning.findOne({
          appointment: session._id,
          psychologist: req.user.id
        });

        return {
          ...session.toObject(),
          earning: earning ? {
            psychologistShare: earning.psychologistShare,
            status: earning.status,
            paidAt: earning.paidAt
          } : null
        };
      })
    );

    res.json({ sessions: sessionsWithEarnings });

  } catch (error) {
    console.error('Seans listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Gelir ve hakediş özeti
exports.getMyEarnings = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;

    const filter = { psychologist: req.user.id };

    if (startDate || endDate) {
      filter.sessionDate = {};
      if (startDate) filter.sessionDate.$gte = new Date(startDate);
      if (endDate) filter.sessionDate.$lte = new Date(endDate);
    }

    if (status) {
      filter.status = status;
    }

    const earnings = await PsychologistEarning.find(filter)
      .populate('appointment', 'date startTime')
      .populate('client', 'firstName lastName')
      .sort({ sessionDate: -1 });

    // İstatistikler
    const stats = {
      totalEarnings: 0,
      pendingEarnings: 0,
      paidEarnings: 0,
      totalSessions: earnings.length,
      pendingSessions: 0,
      paidSessions: 0
    };

    earnings.forEach(earning => {
      stats.totalEarnings += earning.psychologistShare;
      
      if (earning.status === 'pending') {
        stats.pendingEarnings += earning.psychologistShare;
        stats.pendingSessions++;
      } else if (earning.status === 'paid') {
        stats.paidEarnings += earning.psychologistShare;
        stats.paidSessions++;
      }
    });

    res.json({ earnings, stats });

  } catch (error) {
    console.error('Gelir listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Günlük/haftalık/aylık gelir raporu
exports.getEarningsReport = async (req, res) => {
  try {
    const { period } = req.query; // daily, weekly, monthly

    const now = new Date();
    let startDate;

    switch (period) {
      case 'daily':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'weekly':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'monthly':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const earnings = await PsychologistEarning.find({
      psychologist: req.user.id,
      sessionDate: { $gte: startDate },
      status: { $ne: 'cancelled' }
    });

    const report = {
      period,
      startDate,
      endDate: new Date(),
      totalSessions: earnings.length,
      totalEarnings: earnings.reduce((sum, e) => sum + e.psychologistShare, 0),
      pendingEarnings: earnings
        .filter(e => e.status === 'pending')
        .reduce((sum, e) => sum + e.psychologistShare, 0),
      paidEarnings: earnings
        .filter(e => e.status === 'paid')
        .reduce((sum, e) => sum + e.psychologistShare, 0),
      byClientType: {}
    };

    // Danışan tipine göre
    earnings.forEach(e => {
      const type = e.clientType || 'other';
      if (!report.byClientType[type]) {
        report.byClientType[type] = {
          count: 0,
          total: 0
        };
      }
      report.byClientType[type].count++;
      report.byClientType[type].total += e.psychologistShare;
    });

    res.json({ report });

  } catch (error) {
    console.error('Gelir raporu hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Seans notu ekle
exports.addSessionNote = async (req, res) => {
  try {
    const { appointmentId, clientId, content, type, sessionDate } = req.body;

    const note = new SessionNote({
      psychologist: req.user.id,
      appointment: appointmentId,
      client: clientId,
      content,
      type: type || 'session_note',
      sessionDate
    });

    await note.save();

    res.status(201).json({
      message: 'Not başarıyla eklendi',
      note
    });

  } catch (error) {
    console.error('Not ekleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Kendi notlarını listele
exports.getMyNotes = async (req, res) => {
  try {
    const { clientId, type } = req.query;

    const filter = {
      psychologist: req.user.id,
      isDeleted: false
    };

    if (clientId) filter.client = clientId;
    if (type) filter.type = type;

    const notes = await SessionNote.find(filter)
      .populate('client', 'firstName lastName')
      .populate('appointment', 'date startTime')
      .sort({ createdAt: -1 });

    res.json({ notes });

  } catch (error) {
    console.error('Not listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Not güncelle
exports.updateSessionNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    const note = await SessionNote.findOne({
      _id: id,
      psychologist: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Not bulunamadı' });
    }

    note.content = content;
    await note.save();

    res.json({
      message: 'Not başarıyla güncellendi',
      note
    });

  } catch (error) {
    console.error('Not güncelleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Not sil
exports.deleteSessionNote = async (req, res) => {
  try {
    const { id } = req.params;

    const note = await SessionNote.findOne({
      _id: id,
      psychologist: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Not bulunamadı' });
    }

    note.isDeleted = true;
    note.deletedAt = Date.now();
    await note.save();

    res.json({ message: 'Not başarıyla silindi' });

  } catch (error) {
    console.error('Not silme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Takvim için müsait değilim bloğu ekle
exports.addUnavailableBlock = async (req, res) => {
  try {
    const { date, reason, type } = req.body;

    const specialDay = new SpecialDay({
      psychologist: req.user.id,
      date: new Date(date),
      type: type || 'off',
      reason: reason || 'Müsait değil'
    });

    await specialDay.save();

    res.status(201).json({
      message: 'Müsait değilim bloğu eklendi',
      specialDay
    });

  } catch (error) {
    console.error('Blok ekleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Özel günleri sil
exports.removeUnavailableBlock = async (req, res) => {
  try {
    const { id } = req.params;

    const specialDay = await SpecialDay.findOne({
      _id: id,
      psychologist: req.user.id
    });

    if (!specialDay) {
      return res.status(404).json({ message: 'Kayıt bulunamadı' });
    }

    await specialDay.deleteOne();

    res.json({ message: 'Blok başarıyla silindi' });

  } catch (error) {
    console.error('Blok silme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Dashboard özet istatistikler
exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Bugünkü seanslar
    const todaySessions = await Appointment.countDocuments({
      psychologist: req.user.id,
      date: { $gte: today, $lt: tomorrow }
    });

    // Bu haftaki seanslar
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    
    const weekSessions = await Appointment.countDocuments({
      psychologist: req.user.id,
      date: { $gte: weekStart }
    });

    // Toplam aktif danışan
    const totalClients = await Client.countDocuments({
      assignedPsychologist: req.user.id,
      isActive: true
    });

    // Bu ay toplam kazanç
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    
    const monthlyEarnings = await PsychologistEarning.aggregate([
      {
        $match: {
          psychologist: req.user.id,
          sessionDate: { $gte: monthStart },
          status: { $ne: 'cancelled' }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$psychologistShare' },
          paid: {
            $sum: {
              $cond: [{ $eq: ['$status', 'paid'] }, '$psychologistShare', 0]
            }
          },
          pending: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, '$psychologistShare', 0]
            }
          }
        }
      }
    ]);

    const earnings = monthlyEarnings[0] || { total: 0, paid: 0, pending: 0 };

    res.json({
      stats: {
        todaySessions,
        weekSessions,
        totalClients,
        monthlyEarnings: earnings.total,
        paidEarnings: earnings.paid,
        pendingEarnings: earnings.pending
      }
    });

  } catch (error) {
    console.error('Dashboard istatistik hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};
