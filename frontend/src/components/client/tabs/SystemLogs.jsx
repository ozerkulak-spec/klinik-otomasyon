import React, { useState, useEffect } from 'react';
import { getClientLogs } from '../../../services/clientProfileService';

const SystemLogs = ({ clientId }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, [clientId]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const data = await getClientLogs(clientId);
      setLogs(data.logs);
    } catch (error) {
      console.error('Log yükleme hatası:', error);
      alert('Loglar yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const getActionLabel = (action) => {
    const labels = {
      client_created: '👤 Danışan Oluşturuldu',
      client_updated: '✏️ Profil Güncellendi',
      client_deleted: '🗑️ Danışan Silindi',
      appointment_created: '📅 Randevu Oluşturuldu',
      appointment_updated: '✏️ Randevu Güncellendi',
      appointment_cancelled: '❌ Randevu İptal Edildi',
      payment_added: '💰 Ödeme Eklendi',
      payment_cancelled: '❌ Ödeme İptal Edildi',
      note_added: '📝 Not Eklendi',
      note_updated: '✏️ Not Güncellendi',
      note_deleted: '🗑️ Not Silindi',
      pricing_updated: '💵 Ücret Ayarları Güncellendi',
      commission_updated: '📊 Komisyon Ayarları Güncellendi'
    };
    return labels[action] || action;
  };

  const getActionColor = (action) => {
    if (action.includes('created') || action.includes('added')) return '#2ecc71';
    if (action.includes('updated')) return '#3498db';
    if (action.includes('deleted') || action.includes('cancelled')) return '#e74c3c';
    return '#95a5a6';
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Sistem Log</h2>
        <div className="log-info">
          Son 100 işlem gösteriliyor
        </div>
      </div>

      <div className="logs-timeline">
        {logs.length === 0 ? (
          <div className="empty-state">Henüz sistem logu bulunmuyor</div>
        ) : (
          logs.map((log, index) => (
            <div key={log._id} className="log-entry">
              <div className="log-connector">
                {index !== logs.length - 1 && <div className="connector-line" />}
              </div>
              
              <div 
                className="log-icon"
                style={{ backgroundColor: getActionColor(log.action) }}
              >
                {getActionLabel(log.action).split(' ')[0]}
              </div>
              
              <div className="log-content">
                <div className="log-header">
                  <span className="log-action">
                    {getActionLabel(log.action)}
                  </span>
                  <span className="log-time">
                    {new Date(log.timestamp).toLocaleString('tr-TR')}
                  </span>
                </div>
                
                <div className="log-body">
                  <div className="log-user">
                    <span className="user-icon">👤</span>
                    <span>
                      {log.performedBy?.firstName} {log.performedBy?.lastName}
                    </span>
                    <span className="user-role">
                      ({getRoleLabel(log.performedBy?.role)})
                    </span>
                  </div>

                  {log.details && Object.keys(log.details).length > 0 && (
                    <div className="log-details">
                      <details>
                        <summary>Detaylar</summary>
                        <pre>{JSON.stringify(log.details, null, 2)}</pre>
                      </details>
                    </div>
                  )}

                  {log.ipAddress && (
                    <div className="log-meta">
                      <span className="meta-icon">🌐</span>
                      <span className="meta-text">IP: {log.ipAddress}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const getRoleLabel = (role) => {
  const labels = {
    yonetici: 'Yönetici',
    sekreter: 'Sekreter',
    psikolog: 'Psikolog'
  };
  return labels[role] || role;
};

export default SystemLogs;
