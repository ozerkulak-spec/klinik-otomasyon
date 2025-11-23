import React, { useState, useEffect } from 'react';
import financeService from '../../services/financeService';
import './ClientDebtSummary.css';

const ClientDebtSummary = ({ clientId }) => {
  const [debtData, setDebtData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('summary'); // summary, sessions, payments

  useEffect(() => {
    loadDebtData();
  }, [clientId]);

  const loadDebtData = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await financeService.getClientDebt(clientId);
      if (response.success) {
        setDebtData(response.data);
      }
    } catch (err) {
      setError('Borç bilgileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!debtData) {
    return <div className="no-data">Veri bulunamadı</div>;
  }

  const { client, summary, sessions, paymentHistory } = debtData;

  return (
    <div className="client-debt-summary">
      <div className="summary-header">
        <div className="client-info">
          <div className="client-avatar">
            {client.firstName?.charAt(0)}{client.lastName?.charAt(0)}
          </div>
          <div className="client-details">
            <h2>{client.firstName} {client.lastName}</h2>
            <p>{client.phone}</p>
          </div>
        </div>
      </div>

      {/* Özet Kartları */}
      <div className="summary-cards">
        <div className="summary-card total">
          <span className="card-icon">💰</span>
          <div className="card-content">
            <div className="card-label">Toplam Seans Ücreti</div>
            <div className="card-value">{summary.totalSessionPrice.toFixed(2)} ₺</div>
          </div>
        </div>

        <div className="summary-card paid">
          <span className="card-icon">✅</span>
          <div className="card-content">
            <div className="card-label">Ödenen</div>
            <div className="card-value">{summary.totalPaid.toFixed(2)} ₺</div>
          </div>
        </div>

        <div className="summary-card debt">
          <span className="card-icon">⏳</span>
          <div className="card-content">
            <div className="card-label">Kalan Borç</div>
            <div className="card-value">{summary.totalDebt.toFixed(2)} ₺</div>
          </div>
        </div>

        <div className="summary-card sessions">
          <span className="card-icon">📊</span>
          <div className="card-content">
            <div className="card-label">Toplam Seans</div>
            <div className="card-value">{summary.sessionCount}</div>
          </div>
        </div>
      </div>

      {/* Ödeme Oranı */}
      {summary.totalSessionPrice > 0 && (
        <div className="payment-progress">
          <div className="progress-label">
            Ödeme Oranı: %{((summary.totalPaid / summary.totalSessionPrice) * 100).toFixed(1)}
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(summary.totalPaid / summary.totalSessionPrice) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Görünüm Seçici */}
      <div className="view-selector">
        <button
          className={viewMode === 'summary' ? 'active' : ''}
          onClick={() => setViewMode('summary')}
        >
          📋 Özet
        </button>
        <button
          className={viewMode === 'sessions' ? 'active' : ''}
          onClick={() => setViewMode('sessions')}
        >
          📅 Seanslar ({sessions.length})
        </button>
        <button
          className={viewMode === 'payments' ? 'active' : ''}
          onClick={() => setViewMode('payments')}
        >
          💵 Ödemeler ({paymentHistory.length})
        </button>
      </div>

      {/* İçerik */}
      <div className="view-content">
        {viewMode === 'summary' && (
          <div className="summary-view">
            <div className="summary-info-card">
              <h3>Genel Bilgiler</h3>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Toplam Seans:</span>
                  <span className="info-value">{summary.sessionCount}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Ödenen Seans:</span>
                  <span className="info-value">{summary.paidSessionCount}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Borçlu Seans:</span>
                  <span className="info-value">{summary.sessionCount - summary.paidSessionCount}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'sessions' && (
          <div className="sessions-view">
            {sessions.length === 0 ? (
              <div className="empty-state">Henüz seans bulunmuyor</div>
            ) : (
              sessions.map((session) => (
                <div key={session._id} className="session-card">
                  <div className="session-header">
                    <div className="session-date">
                      📅 {new Date(session.sessionDate).toLocaleDateString('tr-TR')}
                    </div>
                    <div className={`session-status ${session.financialStatus}`}>
                      {getFinancialStatusLabel(session.financialStatus)}
                    </div>
                  </div>
                  <div className="session-body">
                    <div className="session-row">
                      <span>👤 Psikolog:</span>
                      <span>{session.psychologist?.firstName} {session.psychologist?.lastName}</span>
                    </div>
                    <div className="session-row">
                      <span>💰 Seans Ücreti:</span>
                      <span>{session.sessionPrice.toFixed(2)} ₺</span>
                    </div>
                    <div className="session-row">
                      <span>✅ Ödenen:</span>
                      <span className="success">{session.totalPaid.toFixed(2)} ₺</span>
                    </div>
                    <div className="session-row">
                      <span>⏳ Kalan:</span>
                      <span className="danger">{session.remainingClientDebt.toFixed(2)} ₺</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {viewMode === 'payments' && (
          <div className="payments-view">
            {paymentHistory.length === 0 ? (
              <div className="empty-state">Henüz ödeme bulunmuyor</div>
            ) : (
              paymentHistory.map((payment, index) => (
                <div key={index} className="payment-card">
                  <div className="payment-header">
                    <div className="payment-date">
                      📅 {new Date(payment.paymentDate).toLocaleDateString('tr-TR')}
                      {' '}
                      {new Date(payment.paymentDate).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="payment-amount">
                      {payment.amount.toFixed(2)} ₺
                    </div>
                  </div>
                  <div className="payment-body">
                    <div className="payment-method">
                      {getPaymentMethodLabel(payment.paymentMethod)}
                    </div>
                    <div className="payment-session">
                      Seans: {new Date(payment.sessionDate).toLocaleDateString('tr-TR')}
                    </div>
                    {payment.notes && (
                      <div className="payment-notes">
                        📝 {payment.notes}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const getFinancialStatusLabel = (status) => {
  const labels = {
    unpaid: '⏳ Ödenmedi',
    partially_paid: '🟡 Kısmi Ödendi',
    fully_paid: '✅ Ödendi',
    psychologist_paid: '✅ Tamamlandı',
    completed: '✅ Tamamlandı'
  };
  return labels[status] || status;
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

export default ClientDebtSummary;
