import React, { useState, useEffect } from 'react';
import financeService from '../../services/financeService';
import './PsychologistPayment.css';

const PsychologistPayment = ({ psychologist, onClose, onSuccess }) => {
  const [pendingData, setPendingData] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingPending, setLoadingPending] = useState(true);
  const [error, setError] = useState('');
  const [showSessionList, setShowSessionList] = useState(false);

  useEffect(() => {
    loadPendingData();
  }, [psychologist._id]);

  const loadPendingData = async () => {
    try {
      setLoadingPending(true);
      const response = await financeService.getPsychologistPending(psychologist._id);
      if (response.success) {
        setPendingData(response.data);
      }
    } catch (err) {
      setError('Bekleyen hakedişler yüklenemedi');
    } finally {
      setLoadingPending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!amount || parseFloat(amount) <= 0) {
      setError('Geçerli bir tutar giriniz');
      return;
    }

    if (parseFloat(amount) > pendingData.totalPending) {
      setError(`Tutar toplam bekleyen tutardan (${pendingData.totalPending.toFixed(2)} ₺) fazla olamaz`);
      return;
    }

    try {
      setLoading(true);
      const response = await financeService.payToPsychologist(
        psychologist._id,
        parseFloat(amount),
        paymentMethod,
        description,
        notes
      );

      if (response.success) {
        onSuccess && onSuccess(response.data);
        setTimeout(() => onClose && onClose(), 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Ödeme yapılamadı');
    } finally {
      setLoading(false);
    }
  };

  const handleFullPayment = () => {
    setAmount(pendingData.totalPending.toFixed(2));
  };

  if (loadingPending) {
    return (
      <div className="psychologist-payment-modal">
        <div className="psychologist-payment-content">
          <div className="loading">Yükleniyor...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="psychologist-payment-modal">
      <div className="psychologist-payment-content">
        <div className="modal-header">
          <h2>💸 Psikoloğa Ödeme Yap</h2>
          <button className="close-btn" onClick={onClose}>✖</button>
        </div>

        <div className="psychologist-info-card">
          <div className="psychologist-avatar">
            {psychologist.firstName?.charAt(0)}{psychologist.lastName?.charAt(0)}
          </div>
          <div className="psychologist-details">
            <h3>{psychologist.firstName} {psychologist.lastName}</h3>
            <p>{psychologist.email}</p>
          </div>
        </div>

        <div className="pending-summary">
          <div className="summary-item">
            <span className="summary-icon">📊</span>
            <div className="summary-content">
              <div className="summary-label">Toplam Bekleyen Seans</div>
              <div className="summary-value">{pendingData?.sessionCount || 0}</div>
            </div>
          </div>

          <div className="summary-item total">
            <span className="summary-icon">💰</span>
            <div className="summary-content">
              <div className="summary-label">Toplam Bekleyen Tutar</div>
              <div className="summary-value">
                {pendingData?.totalPending?.toFixed(2) || '0.00'} ₺
              </div>
            </div>
          </div>
        </div>

        {pendingData?.totalPending === 0 ? (
          <div className="info-message">
            ✅ Bu psikoloğun bekleyen hakedişi bulunmuyor
          </div>
        ) : (
          <>
            {error && (
              <div className="error-message">
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="payment-form">
              <div className="form-group">
                <label>Ödeme Tutarı (₺)</label>
                <div className="amount-input-group">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={pendingData.totalPending}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    required
                  />
                  <button
                    type="button"
                    className="full-payment-btn"
                    onClick={handleFullPayment}
                  >
                    Tamamı
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Ödeme Yöntemi</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  required
                >
                  <option value="bank_transfer">Havale/EFT</option>
                  <option value="cash">Nakit</option>
                  <option value="check">Çek</option>
                  <option value="other">Diğer</option>
                </select>
              </div>

              <div className="form-group">
                <label>Açıklama (Opsiyonel)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Örn: Ocak 2025 ödemeleri"
                />
              </div>

              <div className="form-group">
                <label>Not (Opsiyonel)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows="3"
                  placeholder="Ödemeyle ilgili detaylar..."
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={onClose}
                  disabled={loading}
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={loading}
                >
                  {loading ? 'İşleniyor...' : '✅ Ödemeyi Gerçekleştir'}
                </button>
              </div>
            </form>

            {/* Bekleyen Seanslar Listesi */}
            <div className="pending-sessions-section">
              <button
                type="button"
                className="toggle-sessions-btn"
                onClick={() => setShowSessionList(!showSessionList)}
              >
                {showSessionList ? '▼' : '▶'} Bekleyen Seanslar ({pendingData?.sessionCount || 0})
              </button>

              {showSessionList && pendingData?.sessions && (
                <div className="sessions-list">
                  {pendingData.sessions.map((session) => (
                    <div key={session._id} className="session-item">
                      <div className="session-info">
                        <div className="session-date">
                          📅 {new Date(session.sessionDate).toLocaleDateString('tr-TR')}
                        </div>
                        <div className="session-client">
                          👤 {session.client?.firstName} {session.client?.lastName}
                        </div>
                      </div>
                      <div className="session-amount">
                        <span className="amount-label">Bekleyen:</span>
                        <span className="amount-value">
                          {session.psychologistPending.toFixed(2)} ₺
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PsychologistPayment;
