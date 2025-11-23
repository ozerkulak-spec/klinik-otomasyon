import React from 'react';

const WorkingHoursTab = ({ profile }) => {
  const workingHours = profile?.workingHours || { weeklySchedule: [] };
  const authorizedRooms = profile?.workingHours?.authorizedRooms || [];

  const dayNames = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  return (
    <div className="working-hours-tab">
      <div className="tab-header">
        <h2>Çalışma Günleri & Saatleri</h2>
        <div className="info-badge">
          ℹ️ Çalışma saatleriniz yönetici tarafından belirlenir
        </div>
      </div>

      <div className="working-hours-content">
        <div className="schedule-section">
          <h3>Haftalık Çalışma Takvimi</h3>
          
          {workingHours.weeklySchedule && workingHours.weeklySchedule.length > 0 ? (
            <div className="schedule-list">
              {workingHours.weeklySchedule.map((day, index) => (
                <div key={index} className="schedule-card">
                  <div className="schedule-day">
                    <span className="day-icon">📅</span>
                    <span className="day-name">{dayNames[day.dayOfWeek]}</span>
                  </div>
                  <div className="schedule-times">
                    {day.timeSlots && day.timeSlots.length > 0 ? (
                      day.timeSlots.map((slot, idx) => (
                        <div key={idx} className="time-slot">
                          <span className="time-icon">🕐</span>
                          <span>{slot.startTime} - {slot.endTime}</span>
                        </div>
                      ))
                    ) : (
                      <span className="no-slots">Çalışma saati yok</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              Henüz çalışma saatleriniz tanımlanmamış. Lütfen yöneticinizle görüşün.
            </div>
          )}
        </div>

        <div className="rooms-section">
          <h3>Yetkili Olduğunuz Odalar</h3>
          
          {authorizedRooms && authorizedRooms.length > 0 ? (
            <div className="rooms-grid">
              {authorizedRooms.map(room => (
                <div key={room._id} className="room-card">
                  <div 
                    className="room-color" 
                    style={{ backgroundColor: room.color }}
                  />
                  <div className="room-name">{room.name}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              Henüz oda yetkilendirmeniz yapılmamış.
            </div>
          )}
        </div>

        <div className="session-info-section">
          <h3>Seans Bilgileri</h3>
          <div className="session-info-grid">
            <div className="session-info-card">
              <div className="info-icon">⏱️</div>
              <div className="info-content">
                <div className="info-label">Varsayılan Seans Süresi</div>
                <div className="info-value">
                  {workingHours.defaultSessionDuration || 50} dakika
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkingHoursTab;
