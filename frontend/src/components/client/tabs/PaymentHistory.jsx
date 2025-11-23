import React, { useState, useEffect } from 'react';
import { getClientPayments, createPayment } from '../../../services/paymentService';

const PaymentHistory = ({ clientId }) => {
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    paymentMethod: 'cash',
    paymentDate: new Date().toISOString().split('T')[0],
    description: ''
  });

  useEffect(() => {
    loadPayments();
  }, [clientId]);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const data = await getClientPayments(clientId);
      setPayments(data.payments);
      setStats(data.stats);
    } catch (error) {
      console.error('Ödeme yükleme hatası:', error);
      alert('Ödemeler yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createPayment({
        clientId,
        ...formData,
        amount: parseFloat(formData.amount)
      });
      alert('Ödeme başarıyla kaydedildi');
      setShowAddForm(false);
      setFormData({
        amount: '',
        paymentMethod: 'cash',
        paymentDate: new Date().toISOString().split('T')[0],
        description: ''
      });
      loadPayments();
    } catch (error) {
      console.error('Ödeme ekleme hatası:', error);
      alert(error.response?.data?.message || 'Ödeme kaydedilemedi');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const getPaymentMethodLabel = (method) => {
    const labels = {
      cash: 'Nakit',
      credit_card: 'Kredi Kartı',
      debit_card: 'Banka Kartı',
      bank_transfer: 'Havale/EFT',
      other: 'Diğer'
    };
    return labels[method] || method;
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Ödeme Geçmişi</h2>
        <button 
          onClick={() => setShowAddForm(!showAddForm)} 
          className="btn-primary"
        >
          {showAddForm ? 'İptal' : '+ Ödeme Ekle'}
        </button>
      </div>

      {stats && (
        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-label">Toplam Ödeme Sayısı</div>
            <div className="stat-value">{stats.totalPayments}</div>
          </div>
          <div className="stat-card highlight">
            <div className="stat-label">Toplam Tutar</div>
            <div className="stat-value">{stats.totalAmount} ₺</div>
          </div>
          {Object.entries(stats.byMethod || {}).map(([method, amount]) => (
            <div key={method} className="stat-card">
              <div className="stat-label">{getPaymentMethodLabel(method)}</div>
              <div className="stat-value">{amount} ₺</div>
            </div>
          ))}
        </div>
      )}

      {showAddForm && (
        <div className="add-payment-form">
          <h3>Yeni Ödeme</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Tutar (₺) *</label>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  required
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </div>

              <div className="form-group">
                <label>Ödeme Yöntemi *</label>
                <select
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={handleChange}
                  required
                >
                  <option value="cash">Nakit</option>
                  <option value="credit_card">Kredi Kartı</option>
                  <option value="debit_card">Banka Kartı</option>
                  <option value="bank_transfer">Havale/EFT</option>
                  <option value="other">Diğer</option>
                </select>
              </div>

              <div className="form-group">
                <label>Ödeme Tarihi *</label>
                <input
                  type="date"
                  name="paymentDate"
                  value={formData.paymentDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label>Açıklama</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Ödeme ile ilgili notlar..."
                  rows="2"
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary">Ödemeyi Kaydet</button>
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)} 
                className="btn-secondary"
              >
                İptal
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="payments-list">
        {payments.length === 0 ? (
          <div className="empty-state">Henüz ödeme bulunmuyor</div>
        ) : (
          payments.map(payment => (
            <div key={payment._id} className="payment-card">
              <div className="payment-header">
                <div className="payment-date">
                  <span className="date-icon">📅</span>
                  <span>{new Date(payment.paymentDate).toLocaleDateString('tr-TR')}</span>
                </div>
                <div className="payment-amount">{payment.amount} ₺</div>
              </div>
              <div className="payment-body">
                <div className="payment-info">
                  <span className="info-label">Yöntem:</span>
                  <span className="info-value">{getPaymentMethodLabel(payment.paymentMethod)}</span>
                </div>
                {payment.description && (
                  <div className="payment-info">
                    <span className="info-label">Açıklama:</span>
                    <span className="info-value">{payment.description}</span>
                  </div>
                )}
                <div className="payment-info">
                  <span className="info-label">İşleyen:</span>
                  <span className="info-value">
                    {payment.processedBy?.firstName} {payment.processedBy?.lastName}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PaymentHistory;
