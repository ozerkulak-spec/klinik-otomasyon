import React, { useState, useEffect } from 'react';
import analyticsService from '../../services/analyticsService';
import './ExpenseManagement.css';

const ExpenseManagement = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    category: '',
    type: '',
    paymentMethod: ''
  });

  const [newExpense, setNewExpense] = useState({
    type: 'general',
    category: '',
    amount: '',
    description: '',
    expenseDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash',
    receiptNumber: ''
  });

  const userRole = localStorage.getItem('role');
  const isManager = userRole === 'yonetici';

  useEffect(() => {
    loadExpenses();
  }, [filters]);

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const response = await analyticsService.getExpenses(filters);
      setExpenses(response.data.expenses);
    } catch (error) {
      console.error('Expense load error:', error);
      alert('Giderler yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();

    if (!newExpense.category || !newExpense.amount || !newExpense.description) {
      alert('Lütfen tüm zorunlu alanları doldurun');
      return;
    }

    try {
      await analyticsService.createExpense(newExpense);
      alert('Gider başarıyla eklendi');
      setShowAddModal(false);
      resetForm();
      loadExpenses();
    } catch (error) {
      console.error('Create expense error:', error);
      alert(error.response?.data?.message || 'Gider eklenemedi');
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm('Bu gideri silmek istediğinize emin misiniz?')) {
      return;
    }

    try {
      await analyticsService.deleteExpense(expenseId);
      alert('Gider başarıyla silindi');
      loadExpenses();
    } catch (error) {
      console.error('Delete expense error:', error);
      alert(error.response?.data?.message || 'Gider silinemedi');
    }
  };

  const handleApproveExpense = async (expenseId) => {
    try {
      await analyticsService.approveExpense(expenseId);
      alert('Gider onaylandı');
      loadExpenses();
    } catch (error) {
      console.error('Approve expense error:', error);
      alert(error.response?.data?.message || 'Gider onaylanamadı');
    }
  };

  const resetForm = () => {
    setNewExpense({
      type: 'general',
      category: '',
      amount: '',
      description: '',
      expenseDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash',
      receiptNumber: ''
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getCategoryLabel = (category) => {
    const labels = {
      salary: 'Maaş',
      rent: 'Kira',
      utilities: 'Faturalar',
      supplies: 'Malzeme',
      maintenance: 'Bakım',
      marketing: 'Pazarlama',
      tax: 'Vergi',
      insurance: 'Sigorta',
      consulting: 'Danışmanlık',
      other: 'Diğer'
    };
    return labels[category] || category;
  };

  const getPaymentMethodLabel = (method) => {
    const labels = {
      cash: 'Nakit',
      bank_transfer: 'Havale',
      credit_card: 'Kredi Kartı',
      check: 'Çek',
      other: 'Diğer'
    };
    return labels[method] || method;
  };

  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <div className="expense-management">
      <div className="expense-header">
        <h1>Gider Yönetimi</h1>
        <button className="add-expense-btn" onClick={() => setShowAddModal(true)}>
          + Yeni Gider Ekle
        </button>
      </div>

      {/* Filters */}
      <div className="expense-filters">
        <div className="filter-group">
          <label>Başlangıç Tarihi</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label>Bitiş Tarihi</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label>Kategori</label>
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="">Tümü</option>
            <option value="salary">Maaş</option>
            <option value="rent">Kira</option>
            <option value="utilities">Faturalar</option>
            <option value="supplies">Malzeme</option>
            <option value="maintenance">Bakım</option>
            <option value="marketing">Pazarlama</option>
            <option value="tax">Vergi</option>
            <option value="insurance">Sigorta</option>
            <option value="consulting">Danışmanlık</option>
            <option value="other">Diğer</option>
          </select>
        </div>

        {isManager && (
          <div className="filter-group">
            <label>Tür</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">Tümü</option>
              <option value="general">Genel</option>
              <option value="secret">Gizli</option>
            </select>
          </div>
        )}

        <div className="filter-group">
          <label>Ödeme Yöntemi</label>
          <select
            value={filters.paymentMethod}
            onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value })}
          >
            <option value="">Tümü</option>
            <option value="cash">Nakit</option>
            <option value="bank_transfer">Havale</option>
            <option value="credit_card">Kredi Kartı</option>
            <option value="check">Çek</option>
            <option value="other">Diğer</option>
          </select>
        </div>

        <button className="clear-filters-btn" onClick={() => setFilters({ startDate: '', endDate: '', category: '', type: '', paymentMethod: '' })}>
          Filtreleri Temizle
        </button>
      </div>

      {/* Total Summary */}
      <div className="expense-summary">
        <div className="summary-card">
          <h3>Toplam Gider</h3>
          <p className="summary-amount">{formatCurrency(totalExpenses)}</p>
          <p className="summary-count">{expenses.length} kayıt</p>
        </div>
      </div>

      {/* Expense List */}
      <div className="expense-list">
        {loading ? (
          <div className="loading-state">Yükleniyor...</div>
        ) : expenses.length === 0 ? (
          <div className="empty-state">Gider kaydı bulunamadı</div>
        ) : (
          <table className="expense-table">
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Kategori</th>
                <th>Açıklama</th>
                <th>Tutar</th>
                <th>Ödeme Yöntemi</th>
                {isManager && <th>Tür</th>}
                {isManager && <th>Durum</th>}
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense._id}>
                  <td>{new Date(expense.expenseDate).toLocaleDateString('tr-TR')}</td>
                  <td>
                    <span className={`category-badge ${expense.category}`}>
                      {getCategoryLabel(expense.category)}
                    </span>
                  </td>
                  <td className="description-cell">{expense.description}</td>
                  <td className="amount-cell">{formatCurrency(expense.amount)}</td>
                  <td>{getPaymentMethodLabel(expense.paymentMethod)}</td>
                  {isManager && (
                    <td>
                      <span className={`type-badge ${expense.type}`}>
                        {expense.type === 'secret' ? '🔒 Gizli' : '📋 Genel'}
                      </span>
                    </td>
                  )}
                  {isManager && (
                    <td>
                      {expense.type === 'secret' && (
                        expense.isApproved ? (
                          <span className="approval-badge approved">✅ Onaylı</span>
                        ) : (
                          <span className="approval-badge pending">⏳ Bekliyor</span>
                        )
                      )}
                    </td>
                  )}
                  <td className="actions-cell">
                    {isManager && expense.type === 'secret' && !expense.isApproved && (
                      <button
                        className="approve-btn"
                        onClick={() => handleApproveExpense(expense._id)}
                      >
                        Onayla
                      </button>
                    )}
                    <button
                      className="delete-btn"
                      onClick={() => handleDeleteExpense(expense._id)}
                    >
                      Sil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Yeni Gider Ekle</h2>
              <button className="close-modal-btn" onClick={() => setShowAddModal(false)}>×</button>
            </div>

            <form onSubmit={handleAddExpense} className="expense-form">
              {isManager && (
                <div className="form-group">
                  <label>Gider Türü *</label>
                  <select
                    value={newExpense.type}
                    onChange={(e) => setNewExpense({ ...newExpense, type: e.target.value })}
                    required
                  >
                    <option value="general">Genel (Herkes Görebilir)</option>
                    <option value="secret">Gizli (Sadece Yönetici)</option>
                  </select>
                </div>
              )}

              <div className="form-group">
                <label>Kategori *</label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                  required
                >
                  <option value="">Seçin</option>
                  <option value="salary">Maaş</option>
                  <option value="rent">Kira</option>
                  <option value="utilities">Faturalar</option>
                  <option value="supplies">Malzeme</option>
                  <option value="maintenance">Bakım</option>
                  <option value="marketing">Pazarlama</option>
                  <option value="tax">Vergi</option>
                  <option value="insurance">Sigorta</option>
                  <option value="consulting">Danışmanlık</option>
                  <option value="other">Diğer</option>
                </select>
              </div>

              <div className="form-group">
                <label>Tutar *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="form-group">
                <label>Açıklama *</label>
                <textarea
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  rows="3"
                  placeholder="Gider açıklaması..."
                  required
                />
              </div>

              <div className="form-group">
                <label>Tarih *</label>
                <input
                  type="date"
                  value={newExpense.expenseDate}
                  onChange={(e) => setNewExpense({ ...newExpense, expenseDate: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Ödeme Yöntemi *</label>
                <select
                  value={newExpense.paymentMethod}
                  onChange={(e) => setNewExpense({ ...newExpense, paymentMethod: e.target.value })}
                  required
                >
                  <option value="cash">Nakit</option>
                  <option value="bank_transfer">Havale</option>
                  <option value="credit_card">Kredi Kartı</option>
                  <option value="check">Çek</option>
                  <option value="other">Diğer</option>
                </select>
              </div>

              <div className="form-group">
                <label>Fiş/Fatura No</label>
                <input
                  type="text"
                  value={newExpense.receiptNumber}
                  onChange={(e) => setNewExpense({ ...newExpense, receiptNumber: e.target.value })}
                  placeholder="Opsiyonel"
                />
              </div>

              <div className="form-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowAddModal(false)}>
                  İptal
                </button>
                <button type="submit" className="submit-btn">
                  Gider Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseManagement;
