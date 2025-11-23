const Client = require('../models/Client');
const Appointment = require('../models/Appointment');

/**
 * Tüm danışanları listele
 * GET /api/clients
 */
exports.getAllClients = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Filtreler
    const filter = {};
    
    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Sayfalama
    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const clients = await Client.find(filter)
      .populate('preferredPsychologist', 'name title')
      .populate('registeredBy', 'name')
      .sort(sort)
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Client.countDocuments(filter);

    res.status(200).json({
      success: true,
      clients,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({
      success: false,
      message: 'Danışanlar listelenemedi'
    });
  }
};

/**
 * Tek bir danışanı getir
 * GET /api/clients/:id
 */
exports.getClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('preferredPsychologist', 'name title specialization')
      .populate('registeredBy', 'name')
      .select('+notes +medicalHistory +medications +allergies +identityNumber');

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Danışan bulunamadı'
      });
    }

    // Son randevuları getir
    const recentAppointments = await Appointment.find({ 
      client: client._id 
    })
      .populate('psychologist', 'name title')
      .populate('room', 'name color')
      .sort({ date: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      client,
      recentAppointments
    });
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({
      success: false,
      message: 'Danışan bilgisi alınamadı'
    });
  }
};

/**
 * Yeni danışan ekle
 * POST /api/clients
 */
exports.createClient = async (req, res) => {
  try {
    const clientData = {
      ...req.body,
      registeredBy: req.user._id,
      registrationDate: new Date()
    };

    // KVKK onayı kontrol
    if (!clientData.kvkkConsent || !clientData.kvkkConsent.given) {
      return res.status(400).json({
        success: false,
        message: 'KVKK onayı gereklidir'
      });
    }

    // KVKK onay tarihini ekle
    if (clientData.kvkkConsent.given) {
      clientData.kvkkConsent.date = new Date();
      clientData.kvkkConsent.ipAddress = req.ip || req.connection.remoteAddress;
    }

    const client = await Client.create(clientData);

    res.status(201).json({
      success: true,
      message: 'Danışan başarıyla eklendi',
      client
    });
  } catch (error) {
    console.error('Create client error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Bu telefon veya email zaten kayıtlı'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Danışan eklenemedi',
      error: error.message
    });
  }
};

/**
 * Danışan bilgilerini güncelle
 * PUT /api/clients/:id
 */
exports.updateClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Danışan bulunamadı'
      });
    }

    // Güncellenebilir alanlar
    const allowedUpdates = [
      'firstName', 'lastName', 'email', 'phone', 'dateOfBirth', 'gender',
      'address', 'emergencyContact', 'medicalHistory', 'medications', 'allergies',
      'notes', 'preferredPsychologist', 'isActive', 'status', 'marketingConsent'
    ];

    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        client[key] = req.body[key];
      }
    });

    await client.save();

    res.status(200).json({
      success: true,
      message: 'Danışan bilgileri güncellendi',
      client
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({
      success: false,
      message: 'Danışan güncellenemedi'
    });
  }
};

/**
 * Danışanı sil (soft delete)
 * DELETE /api/clients/:id
 */
exports.deleteClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Danışan bulunamadı'
      });
    }

    // Aktif randevusu var mı kontrol et
    const activeAppointments = await Appointment.countDocuments({
      client: client._id,
      status: 'scheduled',
      date: { $gte: new Date() }
    });

    if (activeAppointments > 0) {
      return res.status(400).json({
        success: false,
        message: 'Bu danışanın aktif randevuları var. Önce randevuları iptal edin.'
      });
    }

    // Soft delete
    client.isActive = false;
    client.status = 'archived';
    await client.save();

    res.status(200).json({
      success: true,
      message: 'Danışan arşivlendi'
    });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({
      success: false,
      message: 'Danışan silinemedi'
    });
  }
};

/**
 * Danışan istatistikleri
 * GET /api/clients/:id/stats
 */
exports.getClientStats = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Danışan bulunamadı'
      });
    }

    // Randevu istatistikleri
    const totalAppointments = await Appointment.countDocuments({ 
      client: client._id 
    });

    const completedSessions = await Appointment.countDocuments({ 
      client: client._id, 
      status: 'completed' 
    });

    const cancelledSessions = await Appointment.countDocuments({ 
      client: client._id, 
      status: 'cancelled' 
    });

    const noShowSessions = await Appointment.countDocuments({ 
      client: client._id, 
      status: 'no-show' 
    });

    // Son randevu
    const lastAppointment = await Appointment.findOne({ 
      client: client._id 
    })
      .sort({ date: -1 })
      .populate('psychologist', 'name title');

    // Sonraki randevu
    const nextAppointment = await Appointment.findOne({
      client: client._id,
      status: 'scheduled',
      date: { $gte: new Date() }
    })
      .sort({ date: 1 })
      .populate('psychologist', 'name title')
      .populate('room', 'name color');

    res.status(200).json({
      success: true,
      stats: {
        totalAppointments,
        completedSessions,
        cancelledSessions,
        noShowSessions,
        totalPaid: client.totalPaid,
        balance: client.balance,
        lastAppointment,
        nextAppointment
      }
    });
  } catch (error) {
    console.error('Get client stats error:', error);
    res.status(500).json({
      success: false,
      message: 'İstatistikler alınamadı'
    });
  }
};
