import React, { useState, useEffect } from 'react';
import { getClientAppointments } from '../../../services/clientProfileService';

const Appointments = ({ clientId }) => {
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, past, future

  useEffect(() => {
    loadAppointments();
  }, [clientId, filter]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const type = filter === 'all' ? null : filter;
      const data = await getClientAppointments(clientId, type);
      setAppointments(data.appointments);
      setStats(data.stats);
    } catch (error) {
      console.error('Randevu yükleme hatası:', error);
      alert('Randevular yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      scheduled: '#3498db',
      completed: '#2ecc71',
      cancelled: '#95a5a6',
      no_show: '#e74c3c'
    };
    return colors[status] || '#95a5a6';
  };

  const getStatusLabel = (status) => {
    const labels = {
      scheduled: 'Planlandı',
      completed: 'Tamamlandı',
      cancelled: 'İptal Edildi',
      no_show: 'Gelmedi'
    };
    return labels[status] || status;
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Randevular</h2>
        <div className="filter-buttons">
          <button 
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tümü
          </button>
          <button 
            className={`filter-btn ${filter === 'future' ? 'active' : ''}`}
            onClick={() => setFilter('future')}
          >
            Gelecek
          </button>
          <button 
            className={`filter-btn ${filter === 'past' ? 'active' : ''}`}
            onClick={() => setFilter('past')}
          >
            Geçmiş
          </button>
        </div>
      </div>

      {stats && (
        <div className="stats-cards">
          <div className="stat-card">
            <div className="stat-label">Toplam Randevu</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Planlandı</div>
            <div className="stat-value">{stats.scheduled}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Tamamlandı</div>
            <div className="stat-value">{stats.completed}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">İptal</div>
            <div className="stat-value">{stats.cancelled}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Gelmedi</div>
            <div className="stat-value">{stats.noShow}</div>
          </div>
          <div className="stat-card highlight">
            <div className="stat-label">Toplam Gelir</div>
            <div className="stat-value">{stats.totalRevenue} ₺</div>
          </div>
        </div>
      )}

      <div className="appointments-list">
        {appointments.length === 0 ? (
          <div className="empty-state">Henüz randevu bulunmuyor</div>
        ) : (
          appointments.map(apt => (
            <div key={apt._id} className="appointment-card">
              <div className="appointment-header">
                <div className="appointment-date">
                  <span className="date-icon">📅</span>
                  <span>{new Date(apt.date).toLocaleDateString('tr-TR')}</span>
                  <span className="time-badge">{apt.startTime} - {apt.endTime}</span>
                </div>
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(apt.status) }}
                >
                  {getStatusLabel(apt.status)}
                </span>
              </div>
              <div className="appointment-body">
                <div className="appointment-info">
                  <span className="info-icon">👨‍⚕️</span>
                  <span>{apt.psychologist?.firstName} {apt.psychologist?.lastName}</span>
                </div>
                <div className="appointment-info">
                  <span 
                    className="room-badge"
                    style={{ backgroundColor: apt.room?.color }}
                  >
                    {apt.room?.name}
                  </span>
                </div>
                {apt.sessionPrice > 0 && (
                  <div className="appointment-info">
                    <span className="info-icon">💰</span>
                    <span>{apt.sessionPrice} ₺</span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Appointments;
