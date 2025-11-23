import React, { useState, useEffect } from 'react';
import { getMyEarnings, getEarningsReport } from '../../../services/psychologistService';

const EarningsTab = () => {
  const [earnings, setEarnings] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('daily'); // daily, weekly, monthly
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadData();
  }, [viewMode, statusFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [earningsData, reportData] = await Promise.all([
        getMyEarnings(statusFilter !== 'all' ? { status: statusFilter } : {}),
        getEarningsReport(viewMode)
      ]);
      setEarnings(earningsData.earnings);
      setReport(reportData);
    } catch (error) {
      console.error('Kazanç yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return `${amount.toFixed(0)} ₺`;
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { text: '⏳ Bekliyor', color: '#f39c12' },
      paid: { text: '✅ Ödendi', color: '#2ecc71' },
      cancelled: { text: '❌ İptal', color: '#95a5a6' }
    };
    const badge = badges[status] || badges.pending;
    return <span className="status-badge" style={{ backgroundColor: badge.color }}>{badge.text}</span>;
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="earnings-tab">
      <div className="tab-header">
        <h2>Kazançlarım</h2>
        <div className="view-mode-toggle">
          <button
            className={viewMode === 'daily' ? 'active' : ''}
            onClick={() => setViewMode('daily')}
          >
            Günlük
          </button>
          <button
            className={viewMode === 'weekly' ? 'active' : ''}
            onClick={() => setViewMode('weekly')}
          >
            Haftalık
          </button>
          <button
            className={viewMode === 'monthly' ? 'active' : ''}
            onClick={() => setViewMode('monthly')}
          >
            Aylık
          </button>
        </div>
      </div>

      {/* Özet Kartları */}
      {report && (
        <div className="summary-cards">
          <div className="summary-card total">
            <span className="card-icon">💰</span>
            <div className="card-content">
              <div className="card-label">Toplam Kazanç (NET)</div>
              <div className="card-value">{formatCurrency(report.totalEarnings)}</div>
            </div>
          </div>

          <div className="summary-card pending">
            <span className="card-icon">⏳</span>
            <div className="card-content">
              <div className="card-label">Bekleyen</div>
              <div className="card-value">{formatCurrency(report.pendingEarnings)}</div>
            </div>
          </div>

          <div className="summary-card paid">
            <span className="card-icon">✅</span>
            <div className="card-content">
              <div className="card-label">Ödenen</div>
              <div className="card-value">{formatCurrency(report.paidEarnings)}</div>
            </div>
          </div>

          <div className="summary-card sessions">
            <span className="card-icon">📊</span>
            <div className="card-content">
              <div className="card-label">Toplam Seans</div>
              <div className="card-value">{report.totalSessions}</div>
            </div>
          </div>
        </div>
      )}

      {/* Müşteri Tipi Analizi */}
      {report && report.byClientType && (
        <div className="client-type-breakdown">
          <h3>Danışan Tipi Analizi</h3>
          <div className="breakdown-grid">
            {report.byClientType.map(item => (
              <div key={item._id} className="breakdown-card">
                <div className="breakdown-header">
                  <span className="type-icon">{getClientTypeIcon(item._id)}</span>
                  <span className="type-label">{getClientTypeLabel(item._id)}</span>
                </div>
                <div className="breakdown-stats">
                  <div className="stat">
                    <span className="stat-label">Seans</span>
                    <span className="stat-value">{item.count}</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Kazanç</span>
                    <span className="stat-value">{formatCurrency(item.totalEarnings)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filtre ve Liste */}
      <div className="earnings-list-section">
        <div className="list-header">
          <h3>Detaylı Liste</h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tüm Durumlar</option>
            <option value="pending">Bekleyen</option>
            <option value="paid">Ödenen</option>
            <option value="cancelled">İptal</option>
          </select>
        </div>

        <div className="earnings-list">
          {earnings.length === 0 ? (
            <div className="empty-state">Kazanç kaydı bulunamadı</div>
          ) : (
            earnings.map(earning => (
              <div key={earning._id} className="earning-card">
                <div className="earning-header">
                  <div className="earning-date">
                    <span className="date-icon">📅</span>
                    <span>{new Date(earning.sessionDate).toLocaleDateString('tr-TR')}</span>
                  </div>
                  {getStatusBadge(earning.status)}
                </div>

                <div className="earning-body">
                  <div className="earning-row">
                    <div className="earning-info">
                      <span className="info-icon">👤</span>
                      <span>
                        {earning.client 
                          ? `${earning.client.firstName} ${earning.client.lastName}`
                          : 'Danışan'}
                      </span>
                    </div>
                    <div className="earning-type">
                      {getClientTypeLabel(earning.clientType)}
                    </div>
                  </div>

                  <div className="earning-amounts">
                    <div className="amount-item">
                      <span className="amount-label">Seans Ücreti:</span>
                      <span className="amount-value">{formatCurrency(earning.sessionPrice)}</span>
                    </div>
                    <div className="amount-item highlight">
                      <span className="amount-label">Sizin Payınız ({earning.psychologistPercentage}%):</span>
                      <span className="amount-value">{formatCurrency(earning.psychologistShare)}</span>
                    </div>
                  </div>

                  {earning.paymentMethod && (
                    <div className="payment-method">
                      💳 {earning.paymentMethod === 'cash' ? 'Nakit' : earning.paymentMethod === 'credit_card' ? 'Kredi Kartı' : 'Havale'}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const getClientTypeIcon = (type) => {
  const icons = {
    referred: '🔀',
    own: '👤',
    corporate: '🏢',
    other: '📋'
  };
  return icons[type] || '📋';
};

const getClientTypeLabel = (type) => {
  const labels = {
    referred: 'Yönlendirilmiş',
    own: 'Kendi Danışanı',
    corporate: 'Kurumsal',
    other: 'Diğer'
  };
  return labels[type] || type;
};

export default EarningsTab;
