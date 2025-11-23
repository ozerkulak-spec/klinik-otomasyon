import React, { useState, useEffect } from 'react';
import { getAppointments } from '../../services/appointmentService';
import './PsychologistCalendar.css';

const PsychologistCalendar = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('day'); // 'day' veya 'week'

  useEffect(() => {
    loadAppointments();
  }, [selectedDate]);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const data = await getAppointments({ 
        date: selectedDate,
        psychologistId: user.id 
      });
      setAppointments(data.appointments);
    } catch (error) {
      console.error('Randevular yüklenemedi:', error);
    } finally {
      setLoading(false);
    }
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

  const getStatusText = (status) => {
    const texts = {
      scheduled: 'Planlandı',
      completed: 'Tamamlandı',
      cancelled: 'İptal',
      'no-show': 'Gelmedi'
    };
    return texts[status] || status;
  };

  const formatTime = (dateString, time) => {
    return time;
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <div className="psychologist-calendar">
      <div className="calendar-header">
        <h1>Randevu Takvimim</h1>
        <div className="user-info">
          <span className="user-name">{user.title} {user.name}</span>
          <span className="user-role">Psikolog</span>
          <button onClick={handleLogout} className="btn-logout">
            🚪 Çıkış
          </button>
        </div>
      </div>

      <div className="calendar-controls">
        <div className="date-selector">
          <button 
            onClick={() => {
              const prevDay = new Date(selectedDate);
              prevDay.setDate(prevDay.getDate() - 1);
              setSelectedDate(prevDay.toISOString().split('T')[0]);
            }}
            className="btn-nav"
          >
            ◀ Önceki Gün
          </button>
          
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
          
          <button 
            onClick={() => {
              const nextDay = new Date(selectedDate);
              nextDay.setDate(nextDay.getDate() + 1);
              setSelectedDate(nextDay.toISOString().split('T')[0]);
            }}
            className="btn-nav"
          >
            Sonraki Gün ▶
          </button>
        </div>

        <div className="view-toggle">
          <button
            className={viewMode === 'day' ? 'active' : ''}
            onClick={() => setViewMode('day')}
          >
            Gün
          </button>
          <button
            className={viewMode === 'week' ? 'active' : ''}
            onClick={() => setViewMode('week')}
          >
            Hafta
          </button>
        </div>
      </div>

      <div className="calendar-date-display">
        <h2>{new Date(selectedDate).toLocaleDateString('tr-TR', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })}</h2>
      </div>

      {loading ? (
        <div className="loading">Yükleniyor...</div>
      ) : (
        <div className="appointments-container">
          {appointments.length === 0 ? (
            <div className="no-appointments">
              <p>📅 Bu tarihte randevunuz bulunmuyor</p>
            </div>
          ) : (
            <div className="appointments-list">
              {appointments.map((apt) => (
                <div 
                  key={apt._id} 
                  className="appointment-card"
                  style={{ borderLeftColor: getStatusColor(apt.status) }}
                >
                  <div className="apt-time">
                    <span className="time-start">{apt.startTime}</span>
                    <span className="time-separator">-</span>
                    <span className="time-end">{apt.endTime}</span>
                    <span className="duration">({apt.duration} dk)</span>
                  </div>
                  
                  <div className="apt-content">
                    <div className="apt-header">
                      <h3 className="client-name">{apt.clientName}</h3>
                      <span 
                        className="apt-status"
                        style={{ backgroundColor: getStatusColor(apt.status) }}
                      >
                        {getStatusText(apt.status)}
                      </span>
                    </div>
                    
                    <div className="apt-details">
                      <div className="detail-row">
                        <span className="icon">📞</span>
                        <span>{apt.clientPhone}</span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="icon">🚪</span>
                        <span 
                          className="room-badge"
                          style={{ backgroundColor: apt.room.colorCode }}
                        >
                          {apt.room.name}
                        </span>
                      </div>
                      
                      {apt.notes && (
                        <div className="detail-row notes">
                          <span className="icon">📝</span>
                          <span>{apt.notes}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="calendar-footer">
        <div className="stats">
          <div className="stat-item">
            <span className="stat-label">Toplam Randevu</span>
            <span className="stat-value">{appointments.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Planlanmış</span>
            <span className="stat-value">
              {appointments.filter(a => a.status === 'scheduled').length}
            </span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Tamamlanan</span>
            <span className="stat-value">
              {appointments.filter(a => a.status === 'completed').length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PsychologistCalendar;
