import React, { useState, useEffect } from 'react';
import financeService from '../../services/financeService';
import './PaymentReceive.css';

const PaymentReceive = ({ sessionFinance: initialSession, onClose, onSuccess }) => {
  const [sessionFinance, setSessionFinance] = useState(initialSession);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!amount || parseFloat(amount) <= 0) {
      setError('Geçerli bir tutar giriniz');
      return;
    }

    if (parseFloat(amount) > sessionFinance.remainingClientDebt) {
      setError(`Tutar kalan borçtan (${sessionFinance.remainingClientDebt.toFixed(2)} ₺) fazla olamaz`);
      return;
    }

    try {
      setLoading(true);
      const response = await financeService.receivePayment(
        sessionFinance._id,
        parseFloat(amount),
        paymentMethod,
        notes
      );

      if (response.success) {
        setSessionFinance(response.data.sessionFinance);
        onSuccess && onSuccess(response.data);
        
        // Formu temizle veya kapat
        if (response.data.remainingDebt === 0) {
          setTimeout(() => onClose && onClose(), 1500);
        } else {
          setAmount('');
          setNotes('');
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Ödeme kaydedilemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleFullPayment = () => {
    setAmount(sessionFinance.remainingClientDebt.toFixed(2));
  };

  return (
    <div className="payment-receive-modal">
      <div className="payment-receive-content">
        <div className="modal-header">
          <h2>💰 Ödeme Al</h2>
          <button className="close-btn" onClick={onClose}>✖</button>
        </div>

        <div className="session-info-card">
          <div className="info-row">
            <span className="label">Danışan:</span>
            <span className="value">
              {sessionFinance.client?.firstName} {sessionFinance.client?.lastName}
            </span>
          </div>
          <div className="info-row">
            <span className="label">Psikolog:</span>
            <span className="value">
              {sessionFinance.psychologist?.firstName} {sessionFinance.psychologist?.lastName}
            </span>
          </div>
          <div className="info-row">
            <span className="label">Seans Tarihi:</span>
            <span className="value">
              {new Date(sessionFinance.sessionDate).toLocaleDateString('tr-TR')}
            </span>
          </div>
          <div className="info-row highlight">
            <span className="label">Seans Ücreti:</span>
            <span className="value">{sessionFinance.sessionPrice.toFixed(2)} ₺</span>
          </div>
          <div className="info-row">
            <span className="label">Ödenen:</span>
            <span className="value success">{sessionFinance.totalPaid.toFixed(2)} ₺</span>
          </div>
          <div className="info-row">
            <span className="label">Kalan Borç:</span>
            <span className="value danger">{sessionFinance.remainingClientDebt.toFixed(2)} ₺</span>
          </div>
        </div>

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="payment-form">
          <div className="form-group">
            <label>Ödeme Tutarı (₺)</label>
            <div className="amount-input-group">
              <input
                type="number"
                step="0.01"
                min="0"
                max={sessionFinance.remainingClientDebt}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
              <button
                type="button"
                className="full-payment-btn"
                onClick={handleFullPayment}
              >
                Tamamı
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Ödeme Yöntemi</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              required
            >
              <option value="cash">Nakit</option>
              <option value="credit_card">Kredi Kartı</option>
              <option value="bank_transfer">Havale/EFT</option>
              <option value="check">Çek</option>
              <option value="other">Diğer</option>
            </select>
          </div>

          <div className="form-group">
            <label>Not (Opsiyonel)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="3"
              placeholder="Ödemeyle ilgili not..."
            />
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={onClose}
              disabled={loading}
            >
              İptal
            </button>
            <button
              type="submit"
              className="btn-submit"
              disabled={loading}
            >
              {loading ? 'Kaydediliyor...' : '✅ Ödemeyi Kaydet'}
            </button>
          </div>
        </form>

        {/* Ödeme Geçmişi */}
        {sessionFinance.paymentRecords && sessionFinance.paymentRecords.length > 0 && (
          <div className="payment-history">
            <h3>Ödeme Geçmişi</h3>
            <div className="history-list">
              {sessionFinance.paymentRecords.map((payment, index) => (
                <div key={index} className="history-item">
                  <div className="history-info">
                    <span className="history-date">
                      📅 {new Date(payment.paymentDate).toLocaleDateString('tr-TR')}
                    </span>
                    <span className="history-method">
                      {getPaymentMethodLabel(payment.paymentMethod)}
                    </span>
                  </div>
                  <div className="history-amount">
                    {payment.amount.toFixed(2)} ₺
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const getPaymentMethodLabel = (method) => {
  const labels = {
    cash: '💵 Nakit',
    credit_card: '💳 Kredi Kartı',
    bank_transfer: '🏦 Havale/EFT',
    check: '📝 Çek',
    other: '📋 Diğer'
  };
  return labels[method] || method;
};

export default PaymentReceive;
