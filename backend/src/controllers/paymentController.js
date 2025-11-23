const Payment = require('../models/Payment');
const Client = require('../models/Client');
const Appointment = require('../models/Appointment');
const ClientLog = require('../models/ClientLog');

// Ödeme ekle
exports.createPayment = async (req, res) => {
  try {
    const { clientId, appointmentId, amount, paymentMethod, paymentDate, description } = req.body;

    // Danışan kontrolü
    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Randevu kontrolü (varsa)
    if (appointmentId) {
      const appointment = await Appointment.findById(appointmentId);
      if (!appointment) {
        return res.status(404).json({ message: 'Randevu bulunamadı' });
      }
    }

    // Ödeme oluştur
    const payment = new Payment({
      client: clientId,
      appointment: appointmentId || undefined,
      amount,
      paymentMethod,
      paymentDate: paymentDate || Date.now(),
      description,
      processedBy: req.user.id,
      status: 'completed'
    });

    await payment.save();

    // Danışan toplam ödeme güncelle
    client.totalPaid = (client.totalPaid || 0) + amount;
    await client.save();

    // Log kaydet
    await ClientLog.create({
      client: clientId,
      performedBy: req.user.id,
      action: 'payment_added',
      details: {
        paymentId: payment._id,
        amount,
        paymentMethod
      },
      ipAddress: req.ip
    });

    res.status(201).json({
      message: 'Ödeme başarıyla kaydedildi',
      payment: await payment.populate(['client', 'appointment', 'processedBy'])
    });

  } catch (error) {
    console.error('Ödeme oluşturma hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Danışanın ödemelerini listele
exports.getClientPayments = async (req, res) => {
  try {
    const { clientId } = req.params;
    const { startDate, endDate, status } = req.query;

    // Yetki kontrolü
    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Psikolog sadece kendine atanmış danışanları görebilir
    if (req.user.role === 'psikolog' && client.assignedPsychologist?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu danışanın ödemelerini görme yetkiniz yok' });
    }

    // Filtreler
    const filter = { client: clientId, status: { $ne: 'cancelled' } };
    
    if (startDate || endDate) {
      filter.paymentDate = {};
      if (startDate) filter.paymentDate.$gte = new Date(startDate);
      if (endDate) filter.paymentDate.$lte = new Date(endDate);
    }

    if (status) {
      filter.status = status;
    }

    const payments = await Payment.find(filter)
      .populate('appointment', 'date startTime endTime room psychologist')
      .populate('processedBy', 'firstName lastName')
      .sort({ paymentDate: -1 });

    // İstatistikler
    const stats = {
      totalPayments: payments.length,
      totalAmount: payments.reduce((sum, p) => sum + p.amount, 0),
      byMethod: {}
    };

    payments.forEach(p => {
      stats.byMethod[p.paymentMethod] = (stats.byMethod[p.paymentMethod] || 0) + p.amount;
    });

    res.json({
      payments,
      stats
    });

  } catch (error) {
    console.error('Ödeme listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Ödeme sil/iptal et
exports.cancelPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    // Sadece yönetici iptal edebilir
    if (req.user.role !== 'yonetici') {
      return res.status(403).json({ message: 'Ödeme iptal etme yetkiniz yok' });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ message: 'Ödeme bulunamadı' });
    }

    if (payment.status === 'cancelled') {
      return res.status(400).json({ message: 'Ödeme zaten iptal edilmiş' });
    }

    // Ödeme iptal et
    payment.status = 'cancelled';
    payment.cancelledAt = Date.now();
    payment.cancelledBy = req.user.id;
    payment.cancellationReason = reason;
    await payment.save();

    // Danışan toplam ödeme güncelle
    const client = await Client.findById(payment.client);
    if (client) {
      client.totalPaid = (client.totalPaid || 0) - payment.amount;
      await client.save();
    }

    // Log kaydet
    await ClientLog.create({
      client: payment.client,
      performedBy: req.user.id,
      action: 'payment_cancelled',
      details: {
        paymentId: payment._id,
        amount: payment.amount,
        reason
      },
      ipAddress: req.ip
    });

    res.json({ message: 'Ödeme başarıyla iptal edildi', payment });

  } catch (error) {
    console.error('Ödeme iptal hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Danışanın borç durumunu getir
exports.getClientDebtStatus = async (req, res) => {
  try {
    const { clientId } = req.params;

    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Yetki kontrolü
    if (req.user.role === 'psikolog' && client.assignedPsychologist?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu danışanın borç durumunu görme yetkiniz yok' });
    }

    // Tüm seansları getir
    const appointments = await Appointment.find({ 
      client: clientId,
      status: { $in: ['completed', 'scheduled'] }
    })
    .populate('psychologist', 'firstName lastName')
    .populate('room', 'name')
    .sort({ date: -1 });

    // Tüm ödemeleri getir
    const payments = await Payment.find({ 
      client: clientId,
      status: 'completed'
    }).sort({ paymentDate: 1 });

    // Seans bazlı borç hesapla
    const sessionDebts = [];
    let remainingPayments = [...payments];
    let totalDebt = 0;

    for (const appointment of appointments) {
      const sessionPrice = appointment.sessionPrice || 0;
      let paidForThisSession = 0;

      // Bu seansa yapılan özel ödemeleri bul
      const directPayment = remainingPayments.find(p => 
        p.appointment && p.appointment.toString() === appointment._id.toString()
      );

      if (directPayment) {
        paidForThisSession = directPayment.amount;
        remainingPayments = remainingPayments.filter(p => p._id.toString() !== directPayment._id.toString());
      } else {
        // Genel havuzdan ödeme yap
        let needToPay = sessionPrice;
        for (let i = 0; i < remainingPayments.length && needToPay > 0; i++) {
          if (!remainingPayments[i].appointment) {
            const paymentAmount = Math.min(needToPay, remainingPayments[i].amount);
            paidForThisSession += paymentAmount;
            needToPay -= paymentAmount;
            remainingPayments[i].amount -= paymentAmount;
          }
        }
        // Sıfır tutarlı ödemeleri temizle
        remainingPayments = remainingPayments.filter(p => p.amount > 0);
      }

      const debt = sessionPrice - paidForThisSession;
      totalDebt += debt;

      sessionDebts.push({
        appointmentId: appointment._id,
        date: appointment.date,
        startTime: appointment.startTime,
        psychologist: appointment.psychologist,
        room: appointment.room,
        sessionPrice,
        paid: paidForThisSession,
        debt: debt > 0 ? debt : 0,
        status: appointment.status
      });
    }

    // Genel borç havuzu
    const totalSessionsPrice = appointments.reduce((sum, a) => sum + (a.sessionPrice || 0), 0);
    const totalPaidAmount = payments.reduce((sum, p) => sum + p.amount, 0);
    const generalDebt = Math.max(0, totalSessionsPrice - totalPaidAmount);

    res.json({
      sessionDebts,
      summary: {
        totalSessions: appointments.length,
        totalSessionsPrice,
        totalPaid: totalPaidAmount,
        totalDebt: generalDebt,
        unusedPayments: remainingPayments.reduce((sum, p) => sum + p.amount, 0)
      }
    });

  } catch (error) {
    console.error('Borç durumu hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};
