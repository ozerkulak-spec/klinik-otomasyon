const Client = require('../models/Client');
const Appointment = require('../models/Appointment');
const Payment = require('../models/Payment');
const ClientLog = require('../models/ClientLog');

// Danışan profili getir (detaylı)
exports.getClientProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const client = await Client.findById(id)
      .populate('assignedPsychologist', 'firstName lastName email phone');

    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Yetki kontrolü
    if (req.user.role === 'psikolog' && client.assignedPsychologist?._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu danışanın profilini görme yetkiniz yok' });
    }

    // Psikolog pricing göremez
    let clientData = client.toObject();
    if (req.user.role === 'psikolog') {
      delete clientData.pricing;
    }

    res.json({ client: clientData });

  } catch (error) {
    console.error('Profil getirme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Danışan güncelle (yönetici ve sekreter)
exports.updateClientProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Psikolog düzenleyemez
    if (req.user.role === 'psikolog') {
      return res.status(403).json({ message: 'Danışan profili düzenleme yetkiniz yok' });
    }

    const client = await Client.findById(id);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Güncelleme
    const allowedFields = [
      'firstName', 'lastName', 'phone', 'email', 'gender', 
      'address', 'identityNumber', 'clientType', 'isActive'
    ];

    // Sadece yönetici pricing güncelleyebilir
    if (req.user.role === 'yonetici' && updates.pricing) {
      client.pricing = { ...client.pricing, ...updates.pricing };
    }

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        client[field] = updates[field];
      }
    });

    // Pasif yapılıyorsa
    if (updates.isActive === false && client.isActive === true) {
      client.deactivatedAt = Date.now();
      client.deactivatedBy = req.user.id;
    }

    await client.save();

    // Log kaydet
    await ClientLog.create({
      client: id,
      performedBy: req.user.id,
      action: 'client_updated',
      details: {
        updatedFields: Object.keys(updates)
      },
      ipAddress: req.ip
    });

    res.json({ 
      message: 'Danışan profili başarıyla güncellendi',
      client 
    });

  } catch (error) {
    console.error('Profil güncelleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Danışanın randevularını getir
exports.getClientAppointments = async (req, res) => {
  try {
    const { id } = req.params;
    const { type } = req.query; // 'past' veya 'future'

    const client = await Client.findById(id);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Yetki kontrolü
    if (req.user.role === 'psikolog' && client.assignedPsychologist?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu danışanın randevularını görme yetkiniz yok' });
    }

    const now = new Date();
    const filter = { client: id };

    if (type === 'past') {
      filter.date = { $lt: now };
    } else if (type === 'future') {
      filter.date = { $gte: now };
    }

    const appointments = await Appointment.find(filter)
      .populate('psychologist', 'firstName lastName')
      .populate('room', 'name color')
      .sort({ date: type === 'past' ? -1 : 1 });

    // İstatistikler
    const stats = {
      total: appointments.length,
      scheduled: appointments.filter(a => a.status === 'scheduled').length,
      completed: appointments.filter(a => a.status === 'completed').length,
      cancelled: appointments.filter(a => a.status === 'cancelled').length,
      noShow: appointments.filter(a => a.status === 'no_show').length,
      totalRevenue: appointments
        .filter(a => a.status === 'completed')
        .reduce((sum, a) => sum + (a.sessionPrice || 0), 0)
    };

    res.json({ appointments, stats });

  } catch (error) {
    console.error('Randevu listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Danışanın psikolog geçmişi
exports.getClientPsychologistHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const client = await Client.findById(id);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Yetki kontrolü
    if (req.user.role === 'psikolog' && client.assignedPsychologist?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu danışanın psikolog geçmişini görme yetkiniz yok' });
    }

    // Tüm randevuları getir
    const appointments = await Appointment.find({ 
      client: id,
      status: { $ne: 'cancelled' }
    }).populate('psychologist', 'firstName lastName');

    // Psikolog bazında grupla
    const psychologistMap = {};

    appointments.forEach(apt => {
      const psyId = apt.psychologist._id.toString();
      if (!psychologistMap[psyId]) {
        psychologistMap[psyId] = {
          psychologist: apt.psychologist,
          totalSessions: 0,
          completedSessions: 0,
          scheduledSessions: 0,
          totalRevenue: 0,
          firstSession: apt.date,
          lastSession: apt.date
        };
      }

      const psy = psychologistMap[psyId];
      psy.totalSessions++;
      
      if (apt.status === 'completed') {
        psy.completedSessions++;
        psy.totalRevenue += apt.sessionPrice || 0;
      } else if (apt.status === 'scheduled') {
        psy.scheduledSessions++;
      }

      if (apt.date < psy.firstSession) psy.firstSession = apt.date;
      if (apt.date > psy.lastSession) psy.lastSession = apt.date;
    });

    const history = Object.values(psychologistMap).sort((a, b) => 
      b.totalSessions - a.totalSessions
    );

    res.json({ history });

  } catch (error) {
    console.error('Psikolog geçmişi hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Danışan sistem logları (sadece yönetici)
exports.getClientLogs = async (req, res) => {
  try {
    const { id } = req.params;

    // Sadece yönetici
    if (req.user.role !== 'yonetici') {
      return res.status(403).json({ message: 'Sistem loglarını görme yetkiniz yok' });
    }

    const logs = await ClientLog.find({ client: id })
      .populate('performedBy', 'firstName lastName role')
      .sort({ timestamp: -1 })
      .limit(100);

    res.json({ logs });

  } catch (error) {
    console.error('Log listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};
