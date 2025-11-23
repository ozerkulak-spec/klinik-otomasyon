import React, { useState, useEffect } from 'react';
import { getClientDebtStatus } from '../../../services/paymentService';

const DebtStatus = ({ clientId }) => {
  const [sessionDebts, setSessionDebts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDebtStatus();
  }, [clientId]);

  const loadDebtStatus = async () => {
    try {
      setLoading(true);
      const data = await getClientDebtStatus(clientId);
      setSessionDebts(data.sessionDebts);
      setSummary(data.summary);
    } catch (error) {
      console.error('Borç durumu yükleme hatası:', error);
      alert('Borç durumu yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Borç Durumu</h2>
      </div>

      {summary && (
        <div className="debt-summary">
          <h3>Genel Borç Havuzu</h3>
          <div className="stats-cards">
            <div className="stat-card">
              <div className="stat-label">Toplam Seans Sayısı</div>
              <div className="stat-value">{summary.totalSessions}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Toplam Seans Ücreti</div>
              <div className="stat-value">{summary.totalSessionsPrice} ₺</div>
            </div>
            <div className="stat-card highlight">
              <div className="stat-label">Toplam Ödenen</div>
              <div className="stat-value" style={{ color: '#2ecc71' }}>
                {summary.totalPaid} ₺
              </div>
            </div>
            <div className="stat-card highlight">
              <div className="stat-label">Toplam Borç</div>
              <div className="stat-value" style={{ color: summary.totalDebt > 0 ? '#e74c3c' : '#2ecc71' }}>
                {summary.totalDebt} ₺
              </div>
            </div>
            {summary.unusedPayments > 0 && (
              <div className="stat-card">
                <div className="stat-label">Kullanılmamış Ödeme</div>
                <div className="stat-value">{summary.unusedPayments} ₺</div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="session-debts">
        <h3>Seans Bazlı Borç Tablosu</h3>
        <div className="table-container">
          <table className="debt-table">
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Saat</th>
                <th>Psikolog</th>
                <th>Oda</th>
                <th>Seans Ücreti</th>
                <th>Ödenen</th>
                <th>Borç</th>
                <th>Durum</th>
              </tr>
            </thead>
            <tbody>
              {sessionDebts.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-state">Henüz seans bulunmuyor</td>
                </tr>
              ) : (
                sessionDebts.map(session => (
                  <tr key={session.appointmentId} className={session.debt > 0 ? 'has-debt' : ''}>
                    <td>{new Date(session.date).toLocaleDateString('tr-TR')}</td>
                    <td>{session.startTime}</td>
                    <td>
                      {session.psychologist?.firstName} {session.psychologist?.lastName}
                    </td>
                    <td>
                      <span 
                        className="room-badge small"
                        style={{ backgroundColor: session.room?.color }}
                      >
                        {session.room?.name}
                      </span>
                    </td>
                    <td>{session.sessionPrice} ₺</td>
                    <td style={{ color: '#2ecc71' }}>{session.paid} ₺</td>
                    <td style={{ color: session.debt > 0 ? '#e74c3c' : '#2ecc71', fontWeight: 'bold' }}>
                      {session.debt} ₺
                    </td>
                    <td>
                      <span className={`status-badge small ${session.status}`}>
                        {getStatusLabel(session.status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const getStatusLabel = (status) => {
  const labels = {
    scheduled: 'Planlandı',
    completed: 'Tamamlandı',
    cancelled: 'İptal',
    no_show: 'Gelmedi'
  };
  return labels[status] || status;
};

export default DebtStatus;
