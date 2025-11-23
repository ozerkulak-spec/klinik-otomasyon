import React, { useState } from 'react';
import {
  getAvailableRooms,
  getAvailablePsychologists,
  getAvailableTimeSlots
} from '../../services/availabilityService';
import { createAppointment } from '../../services/appointmentService';
import './CreateAppointment.css';

const CreateAppointment = ({ onSuccess, onCancel }) => {
  const [step, setStep] = useState(1); // 1: Tarih, 2: Oda, 3: Psikolog, 4: Saat, 5: Bilgiler
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Form verileri
  const [selectedDate, setSelectedDate] = useState('');
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  
  const [availablePsychologists, setAvailablePsychologists] = useState([]);
  const [selectedPsychologist, setSelectedPsychologist] = useState(null);
  
  const [availableTimeSlots, setAvailableTimeSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [duration, setDuration] = useState(50);
  
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [price, setPrice] = useState('');

  // Adım 1: Tarih seçimi ve müsait odaları getir
  const handleDateSelect = async () => {
    if (!selectedDate) {
      setError('Lütfen bir tarih seçin');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const data = await getAvailableRooms(selectedDate);
      setAvailableRooms(data.rooms);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Odalar yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  // Adım 2: Oda seçimi ve müsait psikologları getir
  const handleRoomSelect = async (room) => {
    setSelectedRoom(room);
    setLoading(true);
    setError('');
    
    try {
      const data = await getAvailablePsychologists(selectedDate, room.room.id);
      setAvailablePsychologists(data.psychologists);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Psikologlar yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  // Adım 3: Psikolog seçimi ve müsait saatleri getir
  const handlePsychologistSelect = async (psychologist) => {
    setSelectedPsychologist(psychologist);
    setDuration(psychologist.defaultSessionDuration);
    setLoading(true);
    setError('');
    
    try {
      const data = await getAvailableTimeSlots(
        selectedDate,
        selectedRoom.room.id,
        psychologist.id,
        psychologist.defaultSessionDuration
      );
      setAvailableTimeSlots(data.availableSlots);
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.message || 'Saatler yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  // Adım 4: Saat seçimi
  const handleTimeSelect = (time) => {
    setSelectedTime(time);
    setStep(5);
  };

  // Adım 5: Randevu oluştur
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!clientName || !clientPhone) {
      setError('Danışan adı ve telefonu gereklidir');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      await createAppointment({
        clientName,
        clientPhone,
        psychologistId: selectedPsychologist.id,
        roomId: selectedRoom.room.id,
        date: selectedDate,
        startTime: selectedTime,
        duration,
        notes,
        price: price ? parseFloat(price) : 0
      });
      
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Randevu oluşturulamadı');
    } finally {
      setLoading(false);
    }
  };

  // Geri butonları
  const handleBack = () => {
    setError('');
    if (step > 1) setStep(step - 1);
  };

  return (
    <div className="create-appointment">
      <div className="appointment-header">
        <h2>Yeni Randevu Oluştur</h2>
        <div className="step-indicator">
          Adım {step} / 5
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Adım 1: Tarih Seçimi */}
      {step === 1 && (
        <div className="step-content">
          <h3>1. Randevu Tarihini Seçin</h3>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            className="date-input"
          />
          <div className="button-group">
            <button onClick={onCancel} className="btn-secondary">İptal</button>
            <button onClick={handleDateSelect} disabled={loading} className="btn-primary">
              {loading ? 'Yükleniyor...' : 'Devam Et'}
            </button>
          </div>
        </div>
      )}

      {/* Adım 2: Oda Seçimi */}
      {step === 2 && (
        <div className="step-content">
          <h3>2. Oda Seçin</h3>
          <div className="selection-info">
            <strong>Tarih:</strong> {new Date(selectedDate).toLocaleDateString('tr-TR')}
          </div>
          <div className="room-grid">
            {availableRooms.map((roomData) => (
              <div
                key={roomData.room.id}
                className="room-card"
                style={{ borderColor: roomData.room.colorCode }}
                onClick={() => handleRoomSelect(roomData)}
              >
                <div
                  className="room-color"
                  style={{ backgroundColor: roomData.room.colorCode }}
                />
                <div className="room-name">{roomData.room.name}</div>
                <div className="room-status">
                  {roomData.hasAvailability ? '✓ Müsait' : '⚠ Kısıtlı'}
                </div>
              </div>
            ))}
          </div>
          <div className="button-group">
            <button onClick={handleBack} className="btn-secondary">Geri</button>
          </div>
        </div>
      )}

      {/* Adım 3: Psikolog Seçimi */}
      {step === 3 && (
        <div className="step-content">
          <h3>3. Psikolog Seçin</h3>
          <div className="selection-info">
            <strong>Tarih:</strong> {new Date(selectedDate).toLocaleDateString('tr-TR')} | 
            <strong> Oda:</strong> {selectedRoom.room.name}
          </div>
          <div className="psychologist-list">
            {availablePsychologists.length === 0 ? (
              <p className="no-data">Bu tarih ve odada müsait psikolog yok</p>
            ) : (
              availablePsychologists.map((psy) => (
                <div
                  key={psy.id}
                  className="psychologist-card"
                  onClick={() => handlePsychologistSelect(psy)}
                >
                  <div className="psy-name">{psy.title} {psy.name}</div>
                  <div className="psy-specialization">{psy.specialization}</div>
                  <div className="psy-availability">
                    {psy.totalAvailableSlots} müsait saat
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="button-group">
            <button onClick={handleBack} className="btn-secondary">Geri</button>
          </div>
        </div>
      )}

      {/* Adım 4: Saat Seçimi */}
      {step === 4 && (
        <div className="step-content">
          <h3>4. Saat Seçin</h3>
          <div className="selection-info">
            <strong>Tarih:</strong> {new Date(selectedDate).toLocaleDateString('tr-TR')} | 
            <strong> Oda:</strong> {selectedRoom.room.name} | 
            <strong> Psikolog:</strong> {selectedPsychologist.title} {selectedPsychologist.name}
          </div>
          <div className="time-slot-grid">
            {availableTimeSlots.length === 0 ? (
              <p className="no-data">Müsait saat yok</p>
            ) : (
              availableTimeSlots.map((time) => (
                <button
                  key={time}
                  className="time-slot"
                  onClick={() => handleTimeSelect(time)}
                >
                  {time}
                </button>
              ))
            )}
          </div>
          <div className="button-group">
            <button onClick={handleBack} className="btn-secondary">Geri</button>
          </div>
        </div>
      )}

      {/* Adım 5: Danışan Bilgileri */}
      {step === 5 && (
        <div className="step-content">
          <h3>5. Danışan Bilgileri</h3>
          <div className="selection-summary">
            <p><strong>Tarih:</strong> {new Date(selectedDate).toLocaleDateString('tr-TR')}</p>
            <p><strong>Saat:</strong> {selectedTime}</p>
            <p><strong>Oda:</strong> {selectedRoom.room.name}</p>
            <p><strong>Psikolog:</strong> {selectedPsychologist.title} {selectedPsychologist.name}</p>
            <p><strong>Süre:</strong> {duration} dakika</p>
          </div>
          
          <form onSubmit={handleSubmit} className="client-form">
            <div className="form-group">
              <label>Danışan Adı *</label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Örn: Ahmet Yılmaz"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Telefon *</label>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="Örn: 05xx xxx xx xx"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Ücret (TL)</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Örn: 500"
                min="0"
              />
            </div>
            
            <div className="form-group">
              <label>Notlar</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ek bilgiler..."
                rows="3"
              />
            </div>
            
            <div className="button-group">
              <button type="button" onClick={handleBack} className="btn-secondary">Geri</button>
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Oluşturuluyor...' : 'Randevu Oluştur'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CreateAppointment;
