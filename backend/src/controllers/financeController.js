const SessionFinance = require('../models/SessionFinance');
const PsychologistPayment = require('../models/PsychologistPayment');
const Appointment = require('../models/Appointment');
const Client = require('../models/Client');
const User = require('../models/User');
const { calculateSessionCommission } = require('../utils/commissionCalculator');

/**
 * Danışandan ödeme al (Sekreter)
 * POST /api/finance/receive-payment
 */
exports.receivePayment = async (req, res) => {
  try {
    const { sessionFinanceId, amount, paymentMethod, notes } = req.body;

    // Validasyon
    if (!sessionFinanceId || !amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Seans finans ID, tutar ve ödeme yöntemi gereklidir'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Ödeme tutarı 0\'dan büyük olmalıdır'
      });
    }

    // SessionFinance kaydını bul
    const sessionFinance = await SessionFinance.findById(sessionFinanceId)
      .populate('psychologist', 'firstName lastName')
      .populate('client', 'firstName lastName')
      .populate('appointment');

    if (!sessionFinance) {
      return res.status(404).json({
        success: false,
        message: 'Seans finans kaydı bulunamadı'
      });
    }

    // Kalan borçtan fazla ödeme kontrolü
    if (amount > sessionFinance.remainingClientDebt) {
      return res.status(400).json({
        success: false,
        message: `Ödeme tutarı kalan borçtan (${sessionFinance.remainingClientDebt} ₺) fazla olamaz`
      });
    }

    // Ödemeyi kaydet
    sessionFinance.receivePayment(amount, paymentMethod, req.user.id, notes);
    await sessionFinance.save();

    res.json({
      success: true,
      message: 'Ödeme başarıyla kaydedildi',
      data: {
        sessionFinance,
        totalPaid: sessionFinance.totalPaid,
        remainingDebt: sessionFinance.remainingClientDebt,
        psychologistPending: sessionFinance.psychologistPending,
        financialStatus: sessionFinance.financialStatus
      }
    });
  } catch (error) {
    console.error('Ödeme alma hatası:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Ödeme alınırken hata oluştu'
    });
  }
};

/**
 * Psikoloğa toplu ödeme yap (Yönetici)
 * POST /api/finance/pay-psychologist
 */
exports.payToPsychologist = async (req, res) => {
  try {
    const { psychologistId, amount, paymentMethod, description, notes } = req.body;

    // Validasyon
    if (!psychologistId || !amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Psikolog ID, tutar ve ödeme yöntemi gereklidir'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Ödeme tutarı 0\'dan büyük olmalıdır'
      });
    }

    // Psikoloğu kontrol et
    const psychologist = await User.findById(psychologistId);
    if (!psychologist || psychologist.role !== 'psikolog') {
      return res.status(404).json({
        success: false,
        message: 'Psikolog bulunamadı'
      });
    }

    // Bekleyen hakedişleri bul (en eskiden yeniye)
    const pendingSessions = await SessionFinance.find({
      psychologist: psychologistId,
      psychologistPending: { $gt: 0 }
    }).sort({ sessionDate: 1 });

    if (pendingSessions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Bu psikoloğun bekleyen hakedişi bulunmuyor'
      });
    }

    // Toplam bekleyen tutarı hesapla
    const totalPending = pendingSessions.reduce((sum, session) => sum + session.psychologistPending, 0);

    if (amount > totalPending) {
      return res.status(400).json({
        success: false,
        message: `Ödeme tutarı toplam bekleyen tutardan (${totalPending.toFixed(2)} ₺) fazla olamaz`
      });
    }

    // Ödeme kaydı oluştur
    const payment = new PsychologistPayment({
      psychologist: psychologistId,
      amount,
      paymentMethod,
      paidBy: req.user.id,
      description,
      notes,
      paymentDate: new Date(),
      affectedSessions: []
    });

    // Ödemeyi dağıt
    let remainingAmount = amount;
    const affectedSessions = [];

    for (const session of pendingSessions) {
      if (remainingAmount <= 0) break;

      const amountToAllocate = Math.min(remainingAmount, session.psychologistPending);

      // Seansa ödeme yap
      session.payToPsychologist(amountToAllocate, payment._id, new Date());
      await session.save();

      // Etkilenen seansları kaydet
      affectedSessions.push({
        sessionFinance: session._id,
        allocatedAmount: amountToAllocate,
        sessionDate: session.sessionDate
      });

      remainingAmount -= amountToAllocate;
    }

    // Ödeme kaydını güncelle
    payment.affectedSessions = affectedSessions;
    await payment.save();

    // Populate et
    await payment.populate([
      { path: 'psychologist', select: 'firstName lastName email' },
      { path: 'paidBy', select: 'firstName lastName' },
      { path: 'affectedSessions.sessionFinance', select: 'sessionPrice sessionDate' }
    ]);

    res.json({
      success: true,
      message: 'Ödeme başarıyla yapıldı',
      data: {
        payment,
        totalAllocated: amount,
        affectedSessionsCount: affectedSessions.length,
        remainingPending: totalPending - amount
      }
    });
  } catch (error) {
    console.error('Psikoloğa ödeme hatası:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Ödeme yapılırken hata oluştu'
    });
  }
};

/**
 * Psikoloğun bekleyen hakedişlerini listele
 * GET /api/finance/psychologist-pending/:psychologistId
 */
exports.getPsychologistPending = async (req, res) => {
  try {
    const { psychologistId } = req.params;

    const pendingSessions = await SessionFinance.find({
      psychologist: psychologistId,
      psychologistPending: { $gt: 0 }
    })
    .sort({ sessionDate: 1 })
    .populate('client', 'firstName lastName')
    .populate('appointment', 'date startTime endTime');

    const totalPending = pendingSessions.reduce((sum, session) => sum + session.psychologistPending, 0);

    res.json({
      success: true,
      data: {
        sessions: pendingSessions,
        totalPending,
        sessionCount: pendingSessions.length
      }
    });
  } catch (error) {
    console.error('Bekleyen hakedişler listesi hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Bekleyen hakedişler listelenirken hata oluştu'
    });
  }
};

/**
 * Danışanın toplam borcunu ve ödeme geçmişini getir
 * GET /api/finance/client-debt/:clientId
 */
exports.getClientDebt = async (req, res) => {
  try {
    const { clientId } = req.params;

    // Danışanı kontrol et
    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({
        success: false,
        message: 'Danışan bulunamadı'
      });
    }

    // Borçlu seansları getir
    const sessions = await SessionFinance.find({
      client: clientId
    })
    .sort({ sessionDate: -1 })
    .populate('psychologist', 'firstName lastName')
    .populate('appointment', 'date startTime endTime');

    // Toplam hesaplamalar
    const totalDebt = sessions.reduce((sum, session) => sum + session.remainingClientDebt, 0);
    const totalSessionPrice = sessions.reduce((sum, session) => sum + session.sessionPrice, 0);
    const totalPaid = sessions.reduce((sum, session) => sum + session.totalPaid, 0);

    // Tüm ödemeleri topla
    const allPayments = [];
    sessions.forEach(session => {
      session.paymentRecords.forEach(payment => {
        allPayments.push({
          ...payment.toObject(),
          sessionDate: session.sessionDate,
          sessionPrice: session.sessionPrice
        });
      });
    });

    // Tarihe göre sırala
    allPayments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

    res.json({
      success: true,
      data: {
        client: {
          _id: client._id,
          firstName: client.firstName,
          lastName: client.lastName,
          phone: client.phone
        },
        summary: {
          totalSessionPrice,
          totalPaid,
          totalDebt,
          sessionCount: sessions.length,
          paidSessionCount: sessions.filter(s => s.remainingClientDebt === 0).length
        },
        sessions,
        paymentHistory: allPayments
      }
    });
  } catch (error) {
    console.error('Danışan borç bilgisi hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Danışan borç bilgisi alınırken hata oluştu'
    });
  }
};

/**
 * Seans finans detaylarını getir
 * GET /api/finance/session/:sessionFinanceId
 */
exports.getSessionFinance = async (req, res) => {
  try {
    const { sessionFinanceId } = req.params;

    const sessionFinance = await SessionFinance.findById(sessionFinanceId)
      .populate('psychologist', 'firstName lastName')
      .populate('client', 'firstName lastName phone')
      .populate('appointment')
      .populate('appliedCommissionRule')
      .populate('paymentRecords.receivedBy', 'firstName lastName')
      .populate('psychologistPayments.payment');

    if (!sessionFinance) {
      return res.status(404).json({
        success: false,
        message: 'Seans finans kaydı bulunamadı'
      });
    }

    res.json({
      success: true,
      data: sessionFinance
    });
  } catch (error) {
    console.error('Seans finans detayı hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Seans finans detayı alınırken hata oluştu'
    });
  }
};

/**
 * Psikoloğa yapılan ödemeleri listele
 * GET /api/finance/psychologist-payments/:psychologistId
 */
exports.getPsychologistPayments = async (req, res) => {
  try {
    const { psychologistId } = req.params;
    const { startDate, endDate, status } = req.query;

    const query = { psychologist: psychologistId };

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) query.paymentDate.$lte = new Date(endDate);
    }

    const payments = await PsychologistPayment.find(query)
      .sort({ paymentDate: -1 })
      .populate('paidBy', 'firstName lastName')
      .populate('affectedSessions.sessionFinance');

    const totalPaid = await PsychologistPayment.getTotalPaidToPsychologist(
      psychologistId,
      startDate ? new Date(startDate) : null,
      endDate ? new Date(endDate) : null
    );

    res.json({
      success: true,
      data: {
        payments,
        summary: totalPaid
      }
    });
  } catch (error) {
    console.error('Psikolog ödemeleri listesi hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Psikolog ödemeleri listelenirken hata oluştu'
    });
  }
};

/**
 * Finansal özet rapor
 * GET /api/finance/summary
 */
exports.getFinancialSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const query = {};
    if (startDate || endDate) {
      query.sessionDate = {};
      if (startDate) query.sessionDate.$gte = new Date(startDate);
      if (endDate) query.sessionDate.$lte = new Date(endDate);
    }

    // Tüm seansları getir
    const sessions = await SessionFinance.find(query);

    // Hesaplamalar
    const totalSessionPrice = sessions.reduce((sum, s) => sum + s.sessionPrice, 0);
    const totalPaid = sessions.reduce((sum, s) => sum + s.totalPaid, 0);
    const totalDebt = sessions.reduce((sum, s) => sum + s.remainingClientDebt, 0);
    const totalClinicShare = sessions.reduce((sum, s) => sum + s.clinicShare, 0);
    const totalPsychologistAccrued = sessions.reduce((sum, s) => sum + s.psychologistAccrued, 0);
    const totalPsychologistPending = sessions.reduce((sum, s) => sum + s.psychologistPending, 0);
    const totalPsychologistPaid = sessions.reduce((sum, s) => sum + s.psychologistPaid, 0);

    res.json({
      success: true,
      data: {
        sessionCount: sessions.length,
        totalSessionPrice,
        totalPaid,
        totalDebt,
        collectionRate: totalSessionPrice > 0 ? (totalPaid / totalSessionPrice) * 100 : 0,
        clinic: {
          totalShare: totalClinicShare,
          received: totalPaid - totalPsychologistAccrued
        },
        psychologists: {
          totalAccrued: totalPsychologistAccrued,
          totalPending: totalPsychologistPending,
          totalPaid: totalPsychologistPaid
        }
      }
    });
  } catch (error) {
    console.error('Finansal özet hatası:', error);
    res.status(500).json({
      success: false,
      message: 'Finansal özet alınırken hata oluştu'
    });
  }
};
