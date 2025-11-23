import React, { useState, useEffect } from 'react';
import { getMyClients } from '../../../services/psychologistService';

const ClientsTab = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const data = await getMyClients();
      setClients(data.clients);
    } catch (error) {
      console.error('Danışan yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredClients = clients.filter(client =>
    client.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.phone?.includes(searchTerm)
  );

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="clients-tab">
      <div className="tab-header">
        <h2>Danışanlarım ({clients.length})</h2>
        <div className="search-box">
          <input
            type="text"
            placeholder="🔍 Danışan ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="clients-grid">
        {filteredClients.length === 0 ? (
          <div className="empty-state">
            {searchTerm ? 'Arama sonucu bulunamadı' : 'Henüz danışanınız bulunmuyor'}
          </div>
        ) : (
          filteredClients.map(client => (
            <div key={client._id} className="client-card">
              <div className="client-header">
                <div className="client-avatar">
                  {client.firstName?.charAt(0)}{client.lastName?.charAt(0)}
                </div>
                <div className="client-info">
                  <h3>{client.firstName} {client.lastName}</h3>
                  <p className="client-phone">{client.phone}</p>
                  {client.email && (
                    <p className="client-email">{client.email}</p>
                  )}
                </div>
              </div>

              <div className="client-stats">
                <div className="stat-item">
                  <span className="stat-icon">📊</span>
                  <div className="stat-content">
                    <div className="stat-label">Toplam Seans</div>
                    <div className="stat-value">{client.stats?.totalSessions || 0}</div>
                  </div>
                </div>

                <div className="stat-item">
                  <span className="stat-icon">✅</span>
                  <div className="stat-content">
                    <div className="stat-label">Tamamlanan</div>
                    <div className="stat-value">{client.stats?.completedSessions || 0}</div>
                  </div>
                </div>

                {client.stats?.lastSessionDate && (
                  <div className="stat-item full">
                    <span className="stat-icon">📅</span>
                    <div className="stat-content">
                      <div className="stat-label">Son Seans</div>
                      <div className="stat-value">
                        {new Date(client.stats.lastSessionDate).toLocaleDateString('tr-TR')}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="client-type-badge">
                {getClientTypeLabel(client.clientType)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const getClientTypeLabel = (type) => {
  const labels = {
    referred: '🔀 Yönlendirilmiş',
    own: '👤 Kendi Danışanı',
    corporate: '🏢 Kurumsal',
    other: '📋 Diğer'
  };
  return labels[type] || type;
};

export default ClientsTab;
