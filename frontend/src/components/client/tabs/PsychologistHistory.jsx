import React, { useState, useEffect } from 'react';
import { getClientPsychologistHistory } from '../../../services/clientProfileService';

const PsychologistHistory = ({ clientId }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, [clientId]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await getClientPsychologistHistory(clientId);
      setHistory(data.history);
    } catch (error) {
      console.error('Psikolog geçmişi yükleme hatası:', error);
      alert('Psikolog geçmişi yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Psikolog Geçmişi</h2>
      </div>

      <div className="psychologist-history-list">
        {history.length === 0 ? (
          <div className="empty-state">Henüz psikolog geçmişi bulunmuyor</div>
        ) : (
          history.map((item, index) => (
            <div key={item.psychologist._id} className="psychologist-history-card">
              <div className="psy-header">
                <div className="psy-info">
                  <div className="psy-avatar">{index + 1}</div>
                  <div className="psy-details">
                    <h3>
                      {item.psychologist.firstName} {item.psychologist.lastName}
                    </h3>
                    <p className="psy-dates">
                      {new Date(item.firstSession).toLocaleDateString('tr-TR')} - {new Date(item.lastSession).toLocaleDateString('tr-TR')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="psy-stats">
                <div className="psy-stat">
                  <div className="stat-icon">📊</div>
                  <div className="stat-content">
                    <div className="stat-label">Toplam Seans</div>
                    <div className="stat-value">{item.totalSessions}</div>
                  </div>
                </div>

                <div className="psy-stat">
                  <div className="stat-icon">✅</div>
                  <div className="stat-content">
                    <div className="stat-label">Tamamlanan</div>
                    <div className="stat-value">{item.completedSessions}</div>
                  </div>
                </div>

                <div className="psy-stat">
                  <div className="stat-icon">📅</div>
                  <div className="stat-content">
                    <div className="stat-label">Planlanmış</div>
                    <div className="stat-value">{item.scheduledSessions}</div>
                  </div>
                </div>

                <div className="psy-stat highlight">
                  <div className="stat-icon">💰</div>
                  <div className="stat-content">
                    <div className="stat-label">Toplam Gelir</div>
                    <div className="stat-value">{item.totalRevenue} ₺</div>
                  </div>
                </div>
              </div>

              <div className="psy-footer">
                <div className="completion-rate">
                  <div className="rate-label">Tamamlanma Oranı:</div>
                  <div className="rate-bar">
                    <div 
                      className="rate-fill"
                      style={{ 
                        width: `${(item.completedSessions / item.totalSessions * 100).toFixed(0)}%` 
                      }}
                    />
                  </div>
                  <div className="rate-value">
                    {(item.completedSessions / item.totalSessions * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PsychologistHistory;
