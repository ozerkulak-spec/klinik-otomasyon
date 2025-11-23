import React, { useState, useEffect } from 'react';
import analyticsService from '../../services/analyticsService';
import './SecretaryDashboard.css';

const SecretaryDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadDashboardData();
    // Her 2 dakikada bir otomatik yenile
    const interval = setInterval(loadDashboardData, 120000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await analyticsService.getSecretaryDashboard();
      setDashboardData(response.data);
    } catch (err) {
      console.error('Dashboard load error:', err);
      setError('Dashboard verileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatTime = (time) => {
    if (!time) return '';
    return time.slice(0, 5); // HH:mm
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      scheduled: { text: 'Planlandı', class: 'scheduled' },
      completed: { text: 'Tamamlandı', class: 'completed' },
      'no-show': { text: 'Gelmedi', class: 'no-show' },
      cancelled: { text: 'İptal', class: 'cancelled' }
    };
    const badge = statusMap[status] || { text: status, class: 'default' };
    return <span className={`status-badge ${badge.class}`}>{badge.text}</span>;
  };

  if (loading) {
    return (
      <div className="secretary-dashboard">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Dashboard yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="secretary-dashboard">
        <div className="error-container">
          <p>{error}</p>
          <button onClick={loadDashboardData}>Tekrar Dene</button>
        </div>
      </div>
    );
  }

  const {
    todayAppointments,
    todayPayments,
    todayStats,
    roomTodayStatus
  } = dashboardData;

  // Filtreleme
  const filteredAppointments = todayAppointments.filter(apt => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      apt.client?.firstName?.toLowerCase().includes(search) ||
      apt.client?.lastName?.toLowerCase().includes(search) ||
      apt.psychologist?.firstName?.toLowerCase().includes(search) ||
      apt.psychologist?.lastName?.toLowerCase().includes(search) ||
      apt.room?.name?.toLowerCase().includes(search)
    );
  });

  return (
    <div className="secretary-dashboard">
      <div className="dashboard-header">
        <h1>Sekreter Dashboard - {new Date().toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h1>
        <button className="refresh-btn" onClick={loadDashboardData}>
          🔄 Yenile
        </button>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <div className="stat-box total">
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <h3>Toplam Randevu</h3>
            <p className="stat-number">{todayStats.total}</p>
          </div>
        </div>

        <div className="stat-box completed">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <h3>Gelen</h3>
            <p className="stat-number">{todayStats.completed}</p>
          </div>
        </div>

        <div className="stat-box scheduled">
          <div className="stat-icon">⏰</div>
          <div className="stat-info">
            <h3>Bekliyor</h3>
            <p className="stat-number">{todayStats.scheduled}</p>
          </div>
        </div>

        <div className="stat-box no-show">
          <div className="stat-icon">❌</div>
          <div className="stat-info">
            <h3>Gelmedi</h3>
            <p className="stat-number">{todayStats.noShow}</p>
          </div>
        </div>

        <div className="stat-box payment">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <h3>Alınan Ödeme</h3>
            <p className="stat-number">{formatCurrency(todayPayments.total)}</p>
            <p className="stat-detail">{todayPayments.count} işlem</p>
          </div>
        </div>
      </div>

      {/* Room Status */}
      <div className="room-status-section">
        <h2>Oda Durumu (Bugün)</h2>
        <div className="room-status-grid">
          {roomTodayStatus && roomTodayStatus.map((room, index) => (
            <div key={index} className="room-status-card" style={{ borderColor: room.color }}>
              <div className="room-status-header">
                <span className="room-color-dot" style={{ backgroundColor: room.color }}></span>
                <h3>{room.room}</h3>
              </div>
              <p className="room-appointment-count">{room.appointmentCount} randevu</p>
            </div>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <div className="search-bar">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Danışan, psikolog veya oda ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-search" onClick={() => setSearchTerm('')}>✕</button>
          )}
        </div>
      </div>

      {/* Today's Appointments Table */}
      <div className="appointments-section">
        <h2>Bugünkü Randevular</h2>
        <div className="appointments-table-wrapper">
          <table className="appointments-table">
            <thead>
              <tr>
                <th>Saat</th>
                <th>Danışan</th>
                <th>Psikolog</th>
                <th>Oda</th>
                <th>Durum</th>
                <th>İletişim</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="no-data">
                    {searchTerm ? 'Arama sonucu bulunamadı' : 'Bugün randevu yok'}
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((apt, index) => (
                  <tr key={index} className={`appointment-row ${apt.status}`}>
                    <td className="time-cell">{formatTime(apt.startTime)}</td>
                    <td>
                      <div className="client-cell">
                        <span className="client-avatar">
                          {apt.client?.firstName?.charAt(0)}{apt.client?.lastName?.charAt(0)}
                        </span>
                        <span>{apt.client?.firstName} {apt.client?.lastName}</span>
                      </div>
                    </td>
                    <td>
                      {apt.psychologist?.firstName} {apt.psychologist?.lastName}
                    </td>
                    <td>
                      <div className="room-cell">
                        <span className="room-dot" style={{ backgroundColor: apt.room?.color }}></span>
                        {apt.room?.name}
                      </div>
                    </td>
                    <td>{getStatusBadge(apt.status)}</td>
                    <td className="contact-cell">
                      {apt.client?.phone && (
                        <a href={`tel:${apt.client.phone}`} className="phone-link">
                          📞 {apt.client.phone}
                        </a>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Today's Payments */}
      <div className="payments-section">
        <h2>Bugün Alınan Ödemeler</h2>
        {todayPayments.details && todayPayments.details.length > 0 ? (
          <div className="payments-list">
            {todayPayments.details.map((payment, index) => (
              <div key={index} className="payment-item">
                <div className="payment-info">
                  <p className="payment-client">
                    <strong>{payment.client?.firstName} {payment.client?.lastName}</strong>
                  </p>
                  <p className="payment-psychologist">
                    Psikolog: {payment.psychologist?.firstName} {payment.psychologist?.lastName}
                  </p>
                  <p className="payment-method">
                    {payment.paymentMethod === 'cash' && '💵 Nakit'}
                    {payment.paymentMethod === 'credit_card' && '💳 Kredi Kartı'}
                    {payment.paymentMethod === 'bank_transfer' && '🏦 Havale'}
                    {payment.paymentMethod === 'check' && '📝 Çek'}
                  </p>
                </div>
                <div className="payment-amount">
                  {formatCurrency(payment.amount)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="no-data">Bugün henüz ödeme alınmadı</p>
        )}
      </div>
    </div>
  );
};

export default SecretaryDashboard;
