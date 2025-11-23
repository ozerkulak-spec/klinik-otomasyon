import React, { useState, useEffect } from 'react';
import { getMySessions, addUnavailableBlock, removeUnavailableBlock } from '../../../services/psychologistService';

const CalendarTab = () => {
  const [sessions, setSessions] = useState([]);
  const [unavailableBlocks, setUnavailableBlocks] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('week'); // week, month
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [blockForm, setBlockForm] = useState({
    date: '',
    reason: '',
    startTime: '',
    endTime: ''
  });

  useEffect(() => {
    loadCalendarData();
  }, [currentDate, view]);

  const loadCalendarData = async () => {
    try {
      setLoading(true);
      const { start, end } = getDateRange();
      const data = await getMySessions({ 
        startDate: start.toISOString(), 
        endDate: end.toISOString() 
      });
      setSessions(data.sessions);
      
      // Unavailable blocks backend'den gelecek (getMyProfile içinde)
      // Şimdilik boş bırakıyoruz
      setUnavailableBlocks([]);
    } catch (error) {
      console.error('Takvim yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = () => {
    if (view === 'week') {
      const start = new Date(currentDate);
      start.setDate(currentDate.getDate() - currentDate.getDay());
      start.setHours(0, 0, 0, 0);
      
      const end = new Date(start);
      end.setDate(start.getDate() + 7);
      
      return { start, end };
    } else {
      const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      return { start, end };
    }
  };

  const getWeekDays = () => {
    const { start } = getDateRange();
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const getSessionsForDate = (date) => {
    return sessions.filter(session => {
      const sessionDate = new Date(session.date);
      return sessionDate.toDateString() === date.toDateString();
    });
  };

  const handlePrevPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'week') {
      newDate.setDate(currentDate.getDate() - 7);
    } else {
      newDate.setMonth(currentDate.getMonth() - 1);
    }
    setCurrentDate(newDate);
  };

  const handleNextPeriod = () => {
    const newDate = new Date(currentDate);
    if (view === 'week') {
      newDate.setDate(currentDate.getDate() + 7);
    } else {
      newDate.setMonth(currentDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleAddBlock = async (e) => {
    e.preventDefault();
    try {
      await addUnavailableBlock(blockForm);
      setBlockForm({ date: '', reason: '', startTime: '', endTime: '' });
      setShowBlockForm(false);
      loadCalendarData();
    } catch (error) {
      console.error('Blok ekleme hatası:', error);
      alert('Müsait olmayan zaman eklenemedi');
    }
  };

  const getTurkishDayName = (date) => {
    const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    return days[date.getDay()];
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

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="calendar-tab">
      <div className="calendar-header">
        <div className="calendar-title">
          <h2>📅 Takvimim</h2>
        </div>
        
        <div className="calendar-controls">
          <button className="btn-view" onClick={() => setView('week')}>
            {view === 'week' ? '✓ ' : ''}Hafta
          </button>
          <button className="btn-view" onClick={() => setView('month')}>
            {view === 'month' ? '✓ ' : ''}Ay
          </button>
        </div>

        <div className="calendar-navigation">
          <button onClick={handlePrevPeriod} className="nav-btn">◀</button>
          <button onClick={handleToday} className="today-btn">Bugün</button>
          <button onClick={handleNextPeriod} className="nav-btn">▶</button>
        </div>

        <button 
          className="add-block-btn"
          onClick={() => setShowBlockForm(!showBlockForm)}
        >
          {showBlockForm ? '❌ İptal' : '➕ Müsait Değil'}
        </button>
      </div>

      {/* Müsait Olmayan Zaman Ekleme Formu */}
      {showBlockForm && (
        <div className="block-form-card">
          <h3>Müsait Olmayan Zaman Ekle</h3>
          <form onSubmit={handleAddBlock}>
            <div className="form-row">
              <div className="form-group">
                <label>Tarih</label>
                <input
                  type="date"
                  value={blockForm.date}
                  onChange={(e) => setBlockForm({ ...blockForm, date: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Sebep</label>
                <input
                  type="text"
                  value={blockForm.reason}
                  onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                  placeholder="İzin, Toplantı, vb."
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Başlangıç (opsiyonel)</label>
                <input
                  type="time"
                  value={blockForm.startTime}
                  onChange={(e) => setBlockForm({ ...blockForm, startTime: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Bitiş (opsiyonel)</label>
                <input
                  type="time"
                  value={blockForm.endTime}
                  onChange={(e) => setBlockForm({ ...blockForm, endTime: e.target.value })}
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn-cancel" onClick={() => setShowBlockForm(false)}>
                İptal
              </button>
              <button type="submit" className="btn-save">
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Haftalık Görünüm */}
      {view === 'week' && (
        <div className="week-view">
          <div className="week-header">
            {getWeekDays().map((day, index) => (
              <div key={index} className={`day-header ${day.toDateString() === new Date().toDateString() ? 'today' : ''}`}>
                <div className="day-name">{getTurkishDayName(day)}</div>
                <div className="day-number">{day.getDate()}</div>
              </div>
            ))}
          </div>

          <div className="week-body">
            {getWeekDays().map((day, index) => {
              const daySessions = getSessionsForDate(day);
              return (
                <div key={index} className="day-column">
                  {daySessions.length === 0 ? (
                    <div className="no-sessions">Seans yok</div>
                  ) : (
                    daySessions.map(session => (
                      <div 
                        key={session._id} 
                        className="session-block"
                        style={{ borderLeftColor: getStatusColor(session.status) }}
                      >
                        <div className="session-time">
                          {session.startTime} - {session.endTime}
                        </div>
                        <div className="session-client">
                          👤 {session.client?.firstName} {session.client?.lastName}
                        </div>
                        <div className="session-room">
                          📍 {session.room?.name}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Aylık Görünüm (Basitleştirilmiş) */}
      {view === 'month' && (
        <div className="month-view">
          <h3 className="month-title">
            {currentDate.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
          </h3>
          
          <div className="sessions-summary">
            {sessions.length === 0 ? (
              <div className="empty-state">Bu ay seans bulunmuyor</div>
            ) : (
              sessions.map(session => (
                <div key={session._id} className="session-summary-card">
                  <div className="summary-date">
                    📅 {new Date(session.date).toLocaleDateString('tr-TR')}
                  </div>
                  <div className="summary-info">
                    <span>{session.startTime} - {session.endTime}</span>
                    <span>👤 {session.client?.firstName} {session.client?.lastName}</span>
                    <span>📍 {session.room?.name}</span>
                  </div>
                  <div 
                    className="summary-status"
                    style={{ backgroundColor: getStatusColor(session.status) }}
                  >
                    {session.status}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarTab;
