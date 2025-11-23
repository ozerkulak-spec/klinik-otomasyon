import React, { useState, useEffect } from 'react';
import { getMySessions } from '../../../services/psychologistService';

const SessionsTab = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, today, week, month
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadSessions();
  }, [filter, statusFilter]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const params = {};

      // Tarih filtresi
      const now = new Date();
      if (filter === 'today') {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        params.startDate = today.toISOString();
        params.endDate = new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString();
      } else if (filter === 'week') {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        params.startDate = weekStart.toISOString();
      } else if (filter === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        params.startDate = monthStart.toISOString();
      }

      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const data = await getMySessions(params);
      setSessions(data.sessions);
    } catch (error) {
      console.error('Seans yükleme hatası:', error);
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
      cancelled: 'İptal',
      no_show: 'Gelmedi'
    };
    return labels[status] || status;
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="sessions-tab">
      <div className="tab-header">
        <h2>Seanslarım</h2>
        <div className="filters">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="filter-select">
            <option value="all">Tüm Seanslar</option>
            <option value="today">Bugün</option>
            <option value="week">Bu Hafta</option>
            <option value="month">Bu Ay</option>
          </select>
          
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="filter-select">
            <option value="all">Tüm Durumlar</option>
            <option value="scheduled">Planlandı</option>
            <option value="completed">Tamamlandı</option>
            <option value="cancelled">İptal</option>
            <option value="no_show">Gelmedi</option>
          </select>
        </div>
      </div>

      <div className="sessions-list">
        {sessions.length === 0 ? (
          <div className="empty-state">Seans bulunamadı</div>
        ) : (
          sessions.map(session => (
            <div key={session._id} className="session-card">
              <div className="session-header">
                <div className="session-date">
                  <span className="date-icon">📅</span>
                  <span className="date-text">
                    {new Date(session.date).toLocaleDateString('tr-TR')}
                  </span>
                  <span className="time-badge">
                    {session.startTime} - {session.endTime}
                  </span>
                </div>
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(session.status) }}
                >
                  {getStatusLabel(session.status)}
                </span>
              </div>

              <div className="session-body">
                <div className="session-info-row">
                  <div className="info-item">
                    <span className="info-icon">👤</span>
                    <span className="info-text">
                      {session.client 
                        ? `${session.client.firstName} ${session.client.lastName}`
                        : session.clientName || 'Danışan'}
                    </span>
                  </div>

                  <div className="info-item">
                    <span 
                      className="room-badge"
                      style={{ backgroundColor: session.room?.color }}
                    >
                      {session.room?.name}
                    </span>
                  </div>

                  {session.sessionPrice > 0 && (
                    <div className="info-item">
                      <span className="info-icon">💰</span>
                      <span className="info-text">{session.sessionPrice} ₺</span>
                    </div>
                  )}
                </div>

                {session.earning && (
                  <div className="earning-info">
                    <div className="earning-item">
                      <span className="earning-label">Sizin Payınız:</span>
                      <span className="earning-value">{session.earning.psychologistShare.toFixed(0)} ₺</span>
                    </div>
                    <div className="earning-status">
                      {session.earning.status === 'paid' ? (
                        <span className="paid-badge">✅ Ödendi</span>
                      ) : (
                        <span className="pending-badge">⏳ Bekliyor</span>
                      )}
                    </div>
                  </div>
                )}

                {session.notes && (
                  <div className="session-notes">
                    <span className="notes-icon">📝</span>
                    <span className="notes-text">{session.notes}</span>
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

export default SessionsTab;
