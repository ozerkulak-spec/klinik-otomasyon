import React, { useState, useEffect } from 'react';
import CreateAppointment from '../components/appointment/CreateAppointment';
import { getAppointments, cancelAppointment } from '../services/appointmentService';
import './SekreterDashboard.css';

const SekreterDashboard = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  const [showCreateAppointment, setShowCreateAppointment] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    if (!showCreateAppointment) {
      loadAppointments();
    }
  }, [selectedDate, showCreateAppointment]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await getAppointments({ date: selectedDate });
      setAppointments(data.appointments || []);
    } catch (error) {
      console.error('Randevular yüklenemedi:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (id) => {
    if (!window.confirm('Bu randevuyu iptal etmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      await cancelAppointment(id, { reason: 'Sekreter tarafından iptal edildi' });
      alert('Randevu iptal edildi');
      loadAppointments();
    } catch (error) {
      alert('Randevu iptal edilemedi: ' + error.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const filteredAppointments = appointments.filter(apt => {
    if (filterStatus === 'all') return true;
    return apt.status === filterStatus;
  });

  const getStatusText = (status) => {
    const texts = {
      scheduled: 'Planlandı',
      completed: 'Tamamlandı',
      cancelled: 'İptal',
      'no-show': 'Gelmedi'
    };
    return texts[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      scheduled: '#2196F3',
      completed: '#4CAF50',
      cancelled: '#f44336',
      'no-show': '#FF9800'
    };
    return colors[status] || '#999';
  };

  return (
    <div className="secretary-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-left">
          <h1>📋 Sekreter Paneli</h1>
          <p className="subtitle">Hoş geldiniz, {user.name}</p>
        </div>
        <div className="header-right">
          <button onClick={() => setShowCreateAppointment(!showCreateAppointment)} className="btn-new-appointment">
            {showCreateAppointment ? '✕ Kapat' : '+ Yeni Randevu'}
          </button>
          <button onClick={handleLogout} className="btn-logout">
            🚪 Çıkış
          </button>
        </div>
      </div>

      {showCreateAppointment ? (
        <div className="appointment-form-container">
          <CreateAppointment
            onSuccess={() => {
              setShowCreateAppointment(false);
              alert('Randevu başarıyla oluşturuldu!');
              loadAppointments();
            }}
            onCancel={() => setShowCreateAppointment(false)}
          />
        </div>
      ) : (
        <div className="appointments-container">
          {/* Filters */}
          <div className="filters-section">
            <div className="date-filter">
              <label>📅 Tarih:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="date-input"
              />
              <button
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                className="btn-today"
              >
                Bugün
              </button>
            </div>

            <div className="status-filter">
              <label>🔍 Durum:</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="status-select"
              >
                <option value="all">Tümü</option>
                <option value="scheduled">Planlandı</option>
                <option value="completed">Tamamlandı</option>
                <option value="cancelled">İptal</option>
                <option value="no-show">Gelmedi</option>
              </select>
            </div>

            <div className="summary">
              <span className="summary-item">
                Toplam: <strong>{filteredAppointments.length}</strong>
              </span>
            </div>
          </div>

          {/* Appointments List */}
          {loading ? (
            <div className="loading">Yükleniyor...</div>
          ) : filteredAppointments.length === 0 ? (
            <div className="no-data">
              <p>📭 Bu tarih için randevu bulunamadı</p>
            </div>
          ) : (
            <div className="appointments-list">
              {filteredAppointments.map((apt) => (
                <div key={apt._id} className="appointment-item">
                  <div className="apt-time-section">
                    <div className="time">{apt.startTime}</div>
                    <div className="separator">-</div>
                    <div className="time">{apt.endTime}</div>
                    <div className="duration">{apt.duration} dk</div>
                  </div>

                  <div className="apt-info-section">
                    <div className="apt-client">
                      <h3>{apt.clientName}</h3>
                      <span className="phone">📞 {apt.clientPhone}</span>
                    </div>

                    <div className="apt-details">
                      <div className="detail-item">
                        <span className="label">Psikolog:</span>
                        <span className="value">
                          {apt.psychologist?.title} {apt.psychologist?.name}
                        </span>
                      </div>
                      <div className="detail-item">
                        <span className="label">Oda:</span>
                        <span
                          className="room-badge"
                          style={{ backgroundColor: apt.room?.colorCode }}
                        >
                          {apt.room?.name}
                        </span>
                      </div>
                      {apt.notes && (
                        <div className="detail-item notes">
                          <span className="label">Not:</span>
                          <span className="value">{apt.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="apt-actions-section">
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(apt.status) }}
                    >
                      {getStatusText(apt.status)}
                    </span>

                    {apt.status === 'scheduled' && (
                      <button
                        onClick={() => handleCancelAppointment(apt._id)}
                        className="btn-cancel"
                      >
                        ❌ İptal Et
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SekreterDashboard;
