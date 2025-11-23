const Expense = require('../models/Expense');

/**
 * Yeni gider oluştur
 * POST /api/expenses
 * Sekreter: Sadece general gider ekleyebilir
 * Yönetici: Hem general hem secret gider ekleyebilir
 */
exports.createExpense = async (req, res) => {
  try {
    const { type, category, amount, description, expenseDate, paymentMethod, receiptNumber } = req.body;

    // Sekreter sadece general gider ekleyebilir
    if (req.user.role === 'sekreter' && type === 'secret') {
      return res.status(403).json({
        success: false,
        message: 'Sekreter gizli gider ekleyemez'
      });
    }

    const expense = new Expense({
      type,
      category,
      amount,
      description,
      expenseDate: expenseDate || new Date(),
      paymentMethod,
      receiptNumber,
      createdBy: req.user.userId
    });

    await expense.save();

    await expense.populate('createdBy', 'firstName lastName role');

    res.status(201).json({
      success: true,
      message: 'Gider başarıyla oluşturuldu',
      data: expense
    });
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Gider oluşturulamadı',
      error: error.message
    });
  }
};

/**
 * Gider listesini getir
 * GET /api/expenses
 * Sekreter: Sadece general giderleri görür
 * Yönetici: Tüm giderleri görür
 */
exports.getExpenses = async (req, res) => {
  try {
    const { startDate, endDate, category, type, paymentMethod } = req.query;

    const query = { isDeleted: false };

    // Sekreter sadece general giderleri görebilir
    if (req.user.role === 'sekreter') {
      query.type = 'general';
    } else if (type) {
      // Yönetici type filtresi kullanabilir
      query.type = type;
    }

    // Tarih filtresi
    if (startDate || endDate) {
      query.expenseDate = {};
      if (startDate) query.expenseDate.$gte = new Date(startDate);
      if (endDate) query.expenseDate.$lte = new Date(endDate);
    }

    // Kategori filtresi
    if (category) {
      query.category = category;
    }

    // Ödeme yöntemi filtresi
    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }

    const expenses = await Expense.find(query)
      .populate('createdBy', 'firstName lastName role')
      .populate('approvedBy', 'firstName lastName')
      .sort({ expenseDate: -1, createdAt: -1 });

    // Toplam hesapla
    const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

    res.json({
      success: true,
      data: {
        expenses,
        total,
        count: expenses.length
      }
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({
      success: false,
      message: 'Giderler getirilemedi',
      error: error.message
    });
  }
};

/**
 * Tek gider detayı
 * GET /api/expenses/:id
 */
exports.getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      isDeleted: false
    })
      .populate('createdBy', 'firstName lastName role')
      .populate('approvedBy', 'firstName lastName')
      .populate('deletedBy', 'firstName lastName');

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Gider bulunamadı'
      });
    }

    // Sekreter secret gideri göremez
    if (req.user.role === 'sekreter' && expense.type === 'secret') {
      return res.status(403).json({
        success: false,
        message: 'Bu gideri görüntüleme yetkiniz yok'
      });
    }

    res.json({
      success: true,
      data: expense
    });
  } catch (error) {
    console.error('Get expense by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Gider getirilemedi',
      error: error.message
    });
  }
};

/**
 * Gider güncelle
 * PUT /api/expenses/:id
 */
exports.updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Gider bulunamadı'
      });
    }

    // Sekreter secret gideri güncelleyemez
    if (req.user.role === 'sekreter' && expense.type === 'secret') {
      return res.status(403).json({
        success: false,
        message: 'Bu gideri güncelleme yetkiniz yok'
      });
    }

    // Type değişimi kontrolü
    if (req.body.type && req.user.role === 'sekreter' && req.body.type === 'secret') {
      return res.status(403).json({
        success: false,
        message: 'Gideri gizli olarak işaretleme yetkiniz yok'
      });
    }

    const { type, category, amount, description, expenseDate, paymentMethod, receiptNumber } = req.body;

    if (type) expense.type = type;
    if (category) expense.category = category;
    if (amount !== undefined) expense.amount = amount;
    if (description) expense.description = description;
    if (expenseDate) expense.expenseDate = expenseDate;
    if (paymentMethod) expense.paymentMethod = paymentMethod;
    if (receiptNumber !== undefined) expense.receiptNumber = receiptNumber;

    await expense.save();
    await expense.populate('createdBy', 'firstName lastName role');
    await expense.populate('approvedBy', 'firstName lastName');

    res.json({
      success: true,
      message: 'Gider başarıyla güncellendi',
      data: expense
    });
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Gider güncellenemedi',
      error: error.message
    });
  }
};

/**
 * Gider sil (soft delete)
 * DELETE /api/expenses/:id
 */
exports.deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Gider bulunamadı'
      });
    }

    // Sekreter secret gideri silemez
    if (req.user.role === 'sekreter' && expense.type === 'secret') {
      return res.status(403).json({
        success: false,
        message: 'Bu gideri silme yetkiniz yok'
      });
    }

    await expense.softDelete(req.user.userId);

    res.json({
      success: true,
      message: 'Gider başarıyla silindi'
    });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Gider silinemedi',
      error: error.message
    });
  }
};

/**
 * Gizli gideri onayla (sadece yönetici)
 * POST /api/expenses/:id/approve
 */
exports.approveExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Gider bulunamadı'
      });
    }

    if (expense.type !== 'secret') {
      return res.status(400).json({
        success: false,
        message: 'Sadece gizli giderler onaylanabilir'
      });
    }

    if (expense.isApproved) {
      return res.status(400).json({
        success: false,
        message: 'Bu gider zaten onaylı'
      });
    }

    expense.isApproved = true;
    expense.approvedBy = req.user.userId;
    expense.approvalDate = new Date();

    await expense.save();
    await expense.populate('createdBy', 'firstName lastName role');
    await expense.populate('approvedBy', 'firstName lastName');

    res.json({
      success: true,
      message: 'Gider başarıyla onaylandı',
      data: expense
    });
  } catch (error) {
    console.error('Approve expense error:', error);
    res.status(500).json({
      success: false,
      message: 'Gider onaylanamadı',
      error: error.message
    });
  }
};

/**
 * Kategori bazlı gider raporu
 * GET /api/expenses/report/by-category
 */
exports.getExpensesByCategory = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Sekreter secret giderleri göremez
    const includeSecret = req.user.role !== 'sekreter';

    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    const categoryReport = await Expense.getExpensesByCategory(start, end, includeSecret);

    res.json({
      success: true,
      data: categoryReport
    });
  } catch (error) {
    console.error('Get expenses by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Kategori bazlı rapor alınamadı',
      error: error.message
    });
  }
};

/**
 * Toplam gider raporu
 * GET /api/expenses/report/total
 */
exports.getTotalExpenses = async (req, res) => {
  try {
    const { startDate, endDate, type } = req.query;

    // Sekreter secret giderleri göremez
    const includeSecret = req.user.role !== 'sekreter';

    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    const totalReport = await Expense.getTotalExpenses(start, end, type, includeSecret);

    res.json({
      success: true,
      data: totalReport
    });
  } catch (error) {
    console.error('Get total expenses error:', error);
    res.status(500).json({
      success: false,
      message: 'Toplam gider raporu alınamadı',
      error: error.message
    });
  }
};

module.exports = exports;
