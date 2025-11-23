const SessionFinance = require('../models/SessionFinance');
const Expense = require('../models/Expense');
const Appointment = require('../models/Appointment');
const Room = require('../models/Room');
const User = require('../models/User');
const Client = require('../models/Client');

/**
 * Yönetici Dashboard - Kapsamlı İstatistikler
 * GET /api/analytics/admin-dashboard
 */
exports.getAdminDashboard = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);

    // 1. Bugünkü toplam gelir
    const todayIncome = await SessionFinance.aggregate([
      {
        $match: {
          sessionDate: { $gte: today, $lt: tomorrow },
          totalPaid: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$totalPaid' }
        }
      }
    ]);

    // 2. Bu ayın toplam cirosu
    const monthlyRevenue = await SessionFinance.aggregate([
      {
        $match: {
          sessionDate: { $gte: monthStart, $lte: monthEnd }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$sessionPrice' },
          totalPaid: { $sum: '$totalPaid' },
          sessionCount: { $sum: 1 }
        }
      }
    ]);

    // 3. Toplam bekleyen hakediş (psikologlara borç)
    const pendingPsychologist = await SessionFinance.aggregate([
      {
        $match: {
          psychologistPending: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$psychologistPending' }
        }
      }
    ]);

    // 4. Toplam danışan borcu
    const clientDebt = await SessionFinance.aggregate([
      {
        $match: {
          remainingClientDebt: { $gt: 0 }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$remainingClientDebt' },
          sessionCount: { $sum: 1 }
        }
      }
    ]);

    // 5. Bu ayın giderleri (secret dahil)
    const monthlyExpenses = await Expense.getTotalExpenses(monthStart, monthEnd, null, true);

    // 6. Oda doluluk oranları (bu ay)
    const rooms = await Room.find({ isActive: true });
    const roomOccupancy = [];

    for (const room of rooms) {
      const appointments = await Appointment.countDocuments({
        room: room._id,
        date: { $gte: monthStart, $lte: monthEnd },
        status: { $in: ['scheduled', 'completed'] }
      });

      // Aylık toplam çalışma saati hesabı (basit: 30 gün * 10 saat = 300 saat)
      const workingHours = 300;
      const occupiedHours = appointments * 0.83; // Ortalama 50dk = 0.83 saat
      const occupancyRate = (occupiedHours / workingHours) * 100;

      roomOccupancy.push({
        room: room.name,
        color: room.color,
        totalAppointments: appointments,
        occupancyRate: occupancyRate.toFixed(1)
      });
    }

    // 7. En yoğun psikolog (bu ay seans sayısına göre)
    const topPsychologist = await Appointment.aggregate([
      {
        $match: {
          date: { $gte: monthStart, $lte: monthEnd },
          status: { $in: ['scheduled', 'completed'] }
        }
      },
      {
        $group: {
          _id: '$psychologist',
          sessionCount: { $sum: 1 }
        }
      },
      { $sort: { sessionCount: -1 } },
      { $limit: 1 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'psychologist'
        }
      },
      { $unwind: '$psychologist' }
    ]);

    // 8. Aylık kâr/zarar hesaplama
    const profit = (monthlyRevenue[0]?.totalPaid || 0) - monthlyExpenses.totalAmount;

    // 9. Psikolog performans (bu ay)
    const psychologistPerformance = await SessionFinance.aggregate([
      {
        $match: {
          sessionDate: { $gte: monthStart, $lte: monthEnd }
        }
      },
      {
        $group: {
          _id: '$psychologist',
          sessionCount: { $sum: 1 },
          totalRevenue: { $sum: '$sessionPrice' },
          totalPaid: { $sum: '$totalPaid' },
          averagePrice: { $avg: '$sessionPrice' }
        }
      },
      { $sort: { totalRevenue: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'psychologist'
        }
      },
      { $unwind: '$psychologist' },
      {
        $project: {
          psychologistId: '$_id',
          name: { $concat: ['$psychologist.firstName', ' ', '$psychologist.lastName'] },
          sessionCount: 1,
          totalRevenue: 1,
          totalPaid: 1,
          averagePrice: 1
        }
      }
    ]);

    // 10. Günlük kasa özeti (son 30 gün)
    const last30Days = new Date(today);
    last30Days.setDate(last30Days.getDate() - 30);

    const dailyCashFlow = await SessionFinance.aggregate([
      {
        $match: {
          sessionDate: { $gte: last30Days, $lte: today }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$sessionDate' } },
          income: { $sum: '$totalPaid' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Giderleri de ekle
    const dailyExpenses = await Expense.aggregate([
      {
        $match: {
          isDeleted: false,
          expenseDate: { $gte: last30Days, $lte: today }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$expenseDate' } },
          expense: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Günlük verileri birleştir
    const dailyData = {};
    dailyCashFlow.forEach(day => {
      dailyData[day._id] = { date: day._id, income: day.income, expense: 0, profit: day.income };
    });
    dailyExpenses.forEach(day => {
      if (dailyData[day._id]) {
        dailyData[day._id].expense = day.expense;
        dailyData[day._id].profit -= day.expense;
      } else {
        dailyData[day._id] = { date: day._id, income: 0, expense: day.expense, profit: -day.expense };
      }
    });

    const dailyChart = Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      success: true,
      data: {
        todayIncome: todayIncome[0]?.total || 0,
        monthlyRevenue: monthlyRevenue[0]?.totalRevenue || 0,
        monthlyPaid: monthlyRevenue[0]?.totalPaid || 0,
        monthlySessions: monthlyRevenue[0]?.sessionCount || 0,
        pendingPsychologistPayments: pendingPsychologist[0]?.total || 0,
        clientDebt: clientDebt[0]?.total || 0,
        clientDebtSessions: clientDebt[0]?.sessionCount || 0,
        monthlyExpenses: monthlyExpenses.totalAmount,
        monthlyProfit: profit,
        roomOccupancy,
        topPsychologist: topPsychologist[0] || null,
        psychologistPerformance,
        dailyChart
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Dashboard verileri alınamadı'
    });
  }
};

/**
 * Sekreter Dashboard - Günlük İşlemler
 * GET /api/analytics/secretary-dashboard
 */
exports.getSecretaryDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // 1. Bugünün randevuları (renk kodlu)
    const todayAppointments = await Appointment.find({
      date: { $gte: today, $lt: tomorrow }
    })
      .populate('psychologist', 'firstName lastName')
      .populate('room', 'name color')
      .populate('client', 'firstName lastName phone')
      .sort({ startTime: 1 });

    // 2. Bugün alınan ödemeler
    const todayPayments = await SessionFinance.find({
      'paymentRecords.paymentDate': { $gte: today, $lt: tomorrow }
    })
      .populate('client', 'firstName lastName')
      .populate('psychologist', 'firstName lastName')
      .select('sessionPrice totalPaid paymentRecords client psychologist');

    // Bugünkü ödeme detayları
    const todayPaymentDetails = [];
    let todayPaymentTotal = 0;

    todayPayments.forEach(session => {
      session.paymentRecords.forEach(payment => {
        const paymentDate = new Date(payment.paymentDate);
        if (paymentDate >= today && paymentDate < tomorrow) {
          todayPaymentTotal += payment.amount;
          todayPaymentDetails.push({
            client: session.client,
            psychologist: session.psychologist,
            amount: payment.amount,
            paymentMethod: payment.paymentMethod,
            paymentDate: payment.paymentDate
          });
        }
      });
    });

    // 3. Bugün gelen/gelmeyen danışan sayısı
    const completedCount = await Appointment.countDocuments({
      date: { $gte: today, $lt: tomorrow },
      status: 'completed'
    });

    const noShowCount = await Appointment.countDocuments({
      date: { $gte: today, $lt: tomorrow },
      status: 'no-show'
    });

    const scheduledCount = await Appointment.countDocuments({
      date: { $gte: today, $lt: tomorrow },
      status: 'scheduled'
    });

    // 4. Oda bazında bugünkü doluluk
    const rooms = await Room.find({ isActive: true });
    const roomTodayStatus = [];

    for (const room of rooms) {
      const appointments = await Appointment.countDocuments({
        room: room._id,
        date: { $gte: today, $lt: tomorrow },
        status: { $in: ['scheduled', 'completed'] }
      });

      roomTodayStatus.push({
        room: room.name,
        color: room.color,
        appointmentCount: appointments
      });
    }

    res.json({
      success: true,
      data: {
        todayAppointments,
        todayPayments: {
          total: todayPaymentTotal,
          count: todayPaymentDetails.length,
          details: todayPaymentDetails
        },
        todayStats: {
          completed: completedCount,
          noShow: noShowCount,
          scheduled: scheduledCount,
          total: todayAppointments.length
        },
        roomTodayStatus
      }
    });
  } catch (error) {
    console.error('Secretary dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Dashboard verileri alınamadı'
    });
  }
};

/**
 * Oda bazlı ciro raporu
 * GET /api/analytics/room-revenue
 */
exports.getRoomRevenue = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const query = {};
    if (startDate || endDate) {
      query.sessionDate = {};
      if (startDate) query.sessionDate.$gte = new Date(startDate);
      if (endDate) query.sessionDate.$lte = new Date(endDate);
    }

    const roomRevenue = await SessionFinance.aggregate([
      { $match: query },
      {
        $lookup: {
          from: 'appointments',
          localField: 'appointment',
          foreignField: '_id',
          as: 'appointment'
        }
      },
      { $unwind: '$appointment' },
      {
        $lookup: {
          from: 'rooms',
          localField: 'appointment.room',
          foreignField: '_id',
          as: 'room'
        }
      },
      { $unwind: '$room' },
      {
        $group: {
          _id: '$room._id',
          roomName: { $first: '$room.name' },
          roomColor: { $first: '$room.color' },
          totalRevenue: { $sum: '$sessionPrice' },
          totalPaid: { $sum: '$totalPaid' },
          sessionCount: { $sum: 1 }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);

    res.json({
      success: true,
      data: roomRevenue
    });
  } catch (error) {
    console.error('Room revenue error:', error);
    res.status(500).json({
      success: false,
      message: 'Oda ciro raporu alınamadı'
    });
  }
};

/**
 * Psikolog bazlı ciro raporu
 * GET /api/analytics/psychologist-revenue
 */
exports.getPsychologistRevenue = async (req, res) => {
  try {
    const { startDate, endDate, psychologistId } = req.query;

    const query = {};
    if (startDate || endDate) {
      query.sessionDate = {};
      if (startDate) query.sessionDate.$gte = new Date(startDate);
      if (endDate) query.sessionDate.$lte = new Date(endDate);
    }

    if (psychologistId) {
      query.psychologist = psychologistId;
    }

    const psychologistRevenue = await SessionFinance.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$psychologist',
          totalRevenue: { $sum: '$sessionPrice' },
          totalPaid: { $sum: '$totalPaid' },
          clinicShare: { $sum: '$clinicShare' },
          psychologistShare: { $sum: '$psychologistShare' },
          psychologistPending: { $sum: '$psychologistPending' },
          sessionCount: { $sum: 1 },
          averagePrice: { $avg: '$sessionPrice' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'psychologist'
        }
      },
      { $unwind: '$psychologist' },
      {
        $project: {
          psychologistId: '$_id',
          name: { $concat: ['$psychologist.firstName', ' ', '$psychologist.lastName'] },
          email: '$psychologist.email',
          totalRevenue: 1,
          totalPaid: 1,
          clinicShare: 1,
          psychologistShare: 1,
          psychologistPending: 1,
          sessionCount: 1,
          averagePrice: 1
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]);

    res.json({
      success: true,
      data: psychologistRevenue
    });
  } catch (error) {
    console.error('Psychologist revenue error:', error);
    res.status(500).json({
      success: false,
      message: 'Psikolog ciro raporu alınamadı'
    });
  }
};

/**
 * Danışan dönüşüm oranları
 * GET /api/analytics/client-conversion
 */
exports.getClientConversion = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Tüm danışanları al
    const clients = await Client.find({});

    const conversionData = [];

    for (const client of clients) {
      const query = { client: client._id };
      
      if (startDate || endDate) {
        query.sessionDate = {};
        if (startDate) query.sessionDate.$gte = new Date(startDate);
        if (endDate) query.sessionDate.$lte = new Date(endDate);
      }

      const sessions = await SessionFinance.find(query)
        .sort({ sessionDate: 1 })
        .limit(10);

      if (sessions.length > 0) {
        const firstSession = sessions[0];
        const continuedSessions = sessions.length - 1;
        
        conversionData.push({
          client: {
            _id: client._id,
            firstName: client.firstName,
            lastName: client.lastName,
            phone: client.phone
          },
          firstSessionDate: firstSession.sessionDate,
          totalSessions: sessions.length,
          continuedSessions,
          conversionRate: continuedSessions > 0 ? 'Devam Ediyor' : 'Tek Seans',
          status: continuedSessions >= 3 ? 'Düzenli' : continuedSessions > 0 ? 'Devam' : 'Tek'
        });
      }
    }

    // İstatistikler
    const totalClients = conversionData.length;
    const singleSession = conversionData.filter(c => c.status === 'Tek').length;
    const continued = conversionData.filter(c => c.status === 'Devam').length;
    const regular = conversionData.filter(c => c.status === 'Düzenli').length;

    res.json({
      success: true,
      data: {
        clients: conversionData,
        statistics: {
          total: totalClients,
          singleSession,
          continued,
          regular,
          conversionRate: totalClients > 0 ? ((continued + regular) / totalClients * 100).toFixed(1) : 0
        }
      }
    });
  } catch (error) {
    console.error('Client conversion error:', error);
    res.status(500).json({
      success: false,
      message: 'Danışan dönüşüm raporu alınamadı'
    });
  }
};

module.exports = exports;
