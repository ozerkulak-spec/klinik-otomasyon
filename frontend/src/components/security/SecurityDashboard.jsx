import React, { useState, useEffect } from 'react';
import securityService from '../../services/securityService';
import './SecurityDashboard.css';

const SecurityDashboard = () => {
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [securityEvents, setSecurityEvents] = useState([]);
  const [sensitiveAccess, setSensitiveAccess] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    action: '',
    userId: '',
    page: 1,
    limit: 20
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs();
    }
  }, [activeTab, filters]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, eventsRes, accessRes] = await Promise.all([
        securityService.getAuditStats(),
        securityService.getSecurityEvents(),
        securityService.getSensitiveDataAccess()
      ]);

      setStats(statsRes.data);
      setSecurityEvents(eventsRes.data);
      setSensitiveAccess(accessRes.data);
    } catch (error) {
      console.error('Dashboard load error:', error);
      alert('Dashboard verileri yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async () => {
    try {
      const response = await securityService.getAuditLogs(filters);
      setLogs(response.data.logs);
    } catch (error) {
      console.error('Logs load error:', error);
      alert('Loglar yüklenemedi');
    }
  };

  const handleExport = async () => {
    try {
      await securityService.exportLogs(filters);
      alert('Loglar başarıyla export edildi');
    } catch (error) {
      console.error('Export error:', error);
      alert('Export başarısız');
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString('tr-TR');
  };

  const getActionBadgeClass = (action) => {
    if (action.includes('FAILED') || action.includes('DENIED') || action.includes('UNAUTHORIZED')) {
      return 'danger';
    }
    if (action.includes('CREATE') || action.includes('LOGIN')) {
      return 'success';
    }
    if (action.includes('UPDATE') || action.includes('CHANGE')) {
      return 'warning';
    }
    if (action.includes('DELETE')) {
      return 'danger';
    }
    return 'info';
  };

  const getActionLabel = (action) => {
    const labels = {
      LOGIN: 'Giriş',
      LOGOUT: 'Çıkış',
      LOGIN_FAILED: 'Giriş Başarısız',
      PASSWORD_RESET_REQUEST: 'Şifre Sıfırlama İsteği',
      PASSWORD_RESET_COMPLETE: 'Şifre Sıfırlama',
      USER_CREATE: 'Kullanıcı Oluştur',
      USER_UPDATE: 'Kullanıcı Güncelle',
      USER_DELETE: 'Kullanıcı Sil',
      CLIENT_CREATE: 'Danışan Oluştur',
      CLIENT_UPDATE: 'Danışan Güncelle',
      CLIENT_VIEW: 'Danışan Görüntüle',
      APPOINTMENT_CREATE: 'Randevu Oluştur',
      APPOINTMENT_UPDATE: 'Randevu Güncelle',
      APPOINTMENT_DELETE: 'Randevu Sil',
      PAYMENT_CREATE: 'Ödeme Al',
      PAYMENT_DELETE: 'Ödeme Sil',
      EXPENSE_CREATE: 'Gider Ekle',
      EXPENSE_UPDATE: 'Gider Güncelle',
      EXPENSE_DELETE: 'Gider Sil',
      EXPENSE_APPROVE: 'Gider Onayla',
      UNAUTHORIZED_ACCESS: 'Yetkisiz Erişim',
      PERMISSION_DENIED: 'Yetki Reddedildi',
      DATA_EXPORT: 'Veri Export'
    };
    return labels[action] || action;
  };

  if (loading) {
    return (
      <div className="security-dashboard">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Güvenlik dashboard yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="security-dashboard">
      <div className="dashboard-header">
        <h1>🔒 Güvenlik & Audit Dashboard</h1>
        <button className="refresh-btn" onClick={loadDashboardData}>
          🔄 Yenile
        </button>
      </div>

      {/* Tabs */}
      <div className="dashboard-tabs">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Genel Bakış
        </button>
        <button
          className={`tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          Audit Logları
        </button>
        <button
          className={`tab-btn ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          Güvenlik Olayları
        </button>
        <button
          className={`tab-btn ${activeTab === 'sensitive' ? 'active' : ''}`}
          onClick={() => setActiveTab('sensitive')}
        >
          Hassas Veri Erişimi
        </button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && stats && (
        <div className="overview-tab">
          <div className="stats-cards">
            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>Toplam İşlem</h3>
                <p className="stat-value">{stats.totalLogs?.toLocaleString('tr-TR')}</p>
              </div>
            </div>

            <div className="stat-card success">
              <div className="stat-icon">✅</div>
              <div className="stat-content">
                <h3>Başarılı İşlem</h3>
                <p className="stat-value">
                  {stats.successStats?.find(s => s._id === true)?.count || 0}
                </p>
              </div>
            </div>

            <div className="stat-card danger">
              <div className="stat-icon">❌</div>
              <div className="stat-content">
                <h3>Başarısız İşlem</h3>
                <p className="stat-value">
                  {stats.successStats?.find(s => s._id === false)?.count || 0}
                </p>
              </div>
            </div>

            <div className="stat-card warning">
              <div className="stat-icon">⚠️</div>
              <div className="stat-content">
                <h3>Güvenlik Olayı</h3>
                <p className="stat-value">{stats.securityEvents}</p>
              </div>
            </div>

            <div className="stat-card info">
              <div className="stat-icon">🔐</div>
              <div className="stat-content">
                <h3>Hassas Veri Erişimi</h3>
                <p className="stat-value">{stats.sensitiveAccessCount}</p>
              </div>
            </div>
          </div>

          {/* En Çok Yapılan İşlemler */}
          <div className="chart-section">
            <h2>En Çok Yapılan İşlemler</h2>
            <table className="stats-table">
              <thead>
                <tr>
                  <th>İşlem</th>
                  <th>Sayı</th>
                  <th>Grafik</th>
                </tr>
              </thead>
              <tbody>
                {stats.actionStats?.map((item, index) => (
                  <tr key={index}>
                    <td>
                      <span className={`action-badge ${getActionBadgeClass(item._id)}`}>
                        {getActionLabel(item._id)}
                      </span>
                    </td>
                    <td className="text-right">{item.count}</td>
                    <td>
                      <div className="progress-bar">
                        <div 
                          className="progress-fill"
                          style={{ 
                            width: `${(item.count / stats.actionStats[0].count) * 100}%` 
                          }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* En Aktif Kullanıcılar */}
          <div className="chart-section">
            <h2>En Aktif Kullanıcılar</h2>
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>Rol</th>
                  <th>İşlem Sayısı</th>
                </tr>
              </thead>
              <tbody>
                {stats.userStats?.map((item, index) => (
                  <tr key={index}>
                    <td>
                      <div className="user-cell">
                        <span className="user-avatar">
                          {item.user.firstName?.charAt(0)}{item.user.lastName?.charAt(0)}
                        </span>
                        {item.user.firstName} {item.user.lastName}
                      </div>
                    </td>
                    <td>
                      <span className={`role-badge ${item.user.role}`}>
                        {item.user.role}
                      </span>
                    </td>
                    <td className="text-right">{item.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="logs-tab">
          {/* Filters */}
          <div className="filters-section">
            <div className="filter-group">
              <label>Başlangıç Tarihi</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              />
            </div>

            <div className="filter-group">
              <label>Bitiş Tarihi</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              />
            </div>

            <div className="filter-group">
              <label>İşlem</label>
              <select
                value={filters.action}
                onChange={(e) => setFilters({ ...filters, action: e.target.value })}
              >
                <option value="">Tümü</option>
                <option value="LOGIN">Giriş</option>
                <option value="LOGOUT">Çıkış</option>
                <option value="LOGIN_FAILED">Giriş Başarısız</option>
                <option value="CLIENT_CREATE">Danışan Oluştur</option>
                <option value="APPOINTMENT_CREATE">Randevu Oluştur</option>
                <option value="PAYMENT_CREATE">Ödeme Al</option>
                <option value="EXPENSE_CREATE">Gider Ekle</option>
              </select>
            </div>

            <button className="export-btn" onClick={handleExport}>
              📥 Export CSV
            </button>
          </div>

          {/* Logs Table */}
          <div className="logs-table-section">
            <table className="logs-table">
              <thead>
                <tr>
                  <th>Tarih/Saat</th>
                  <th>Kullanıcı</th>
                  <th>İşlem</th>
                  <th>Kaynak</th>
                  <th>IP Adresi</th>
                  <th>Durum</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="no-data">Log bulunamadı</td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id}>
                      <td className="timestamp-cell">{formatDate(log.timestamp)}</td>
                      <td>
                        <div className="user-cell">
                          {log.userSnapshot && (
                            <>
                              <span className="user-avatar-small">
                                {log.userSnapshot.firstName?.charAt(0)}{log.userSnapshot.lastName?.charAt(0)}
                              </span>
                              {log.userSnapshot.firstName} {log.userSnapshot.lastName}
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`action-badge ${getActionBadgeClass(log.action)}`}>
                          {getActionLabel(log.action)}
                        </span>
                        {log.sensitiveDataAccess && (
                          <span className="sensitive-badge">🔐 Hassas</span>
                        )}
                      </td>
                      <td>{log.resourceType || '-'}</td>
                      <td className="ip-cell">{log.ipAddress}</td>
                      <td>
                        {log.success ? (
                          <span className="status-badge success">✓ Başarılı</span>
                        ) : (
                          <span className="status-badge danger">✗ Başarısız</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Security Events Tab */}
      {activeTab === 'security' && (
        <div className="security-tab">
          <h2>⚠️ Güvenlik Olayları</h2>
          <table className="security-table">
            <thead>
              <tr>
                <th>Tarih/Saat</th>
                <th>Kullanıcı</th>
                <th>Olay</th>
                <th>IP Adresi</th>
                <th>Detaylar</th>
              </tr>
            </thead>
            <tbody>
              {securityEvents.length === 0 ? (
                <tr>
                  <td colSpan="5" className="no-data">Güvenlik olayı bulunamadı</td>
                </tr>
              ) : (
                securityEvents.map((event) => (
                  <tr key={event._id} className="security-event-row">
                    <td>{formatDate(event.timestamp)}</td>
                    <td>
                      {event.userSnapshot && (
                        <div className="user-cell">
                          {event.userSnapshot.firstName} {event.userSnapshot.lastName}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="action-badge danger">
                        {getActionLabel(event.action)}
                      </span>
                    </td>
                    <td className="ip-cell">{event.ipAddress}</td>
                    <td className="details-cell">
                      {event.errorMessage || JSON.stringify(event.details)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Sensitive Access Tab */}
      {activeTab === 'sensitive' && (
        <div className="sensitive-tab">
          <h2>🔐 Hassas Veri Erişimleri (KVKK)</h2>
          <table className="sensitive-table">
            <thead>
              <tr>
                <th>Tarih/Saat</th>
                <th>Kullanıcı</th>
                <th>Rol</th>
                <th>İşlem</th>
                <th>Kaynak</th>
                <th>IP Adresi</th>
              </tr>
            </thead>
            <tbody>
              {sensitiveAccess.length === 0 ? (
                <tr>
                  <td colSpan="6" className="no-data">Hassas veri erişimi bulunamadı</td>
                </tr>
              ) : (
                sensitiveAccess.map((access) => (
                  <tr key={access._id} className="sensitive-row">
                    <td>{formatDate(access.timestamp)}</td>
                    <td>
                      {access.userSnapshot && (
                        `${access.userSnapshot.firstName} ${access.userSnapshot.lastName}`
                      )}
                    </td>
                    <td>
                      <span className={`role-badge ${access.userSnapshot?.role}`}>
                        {access.userSnapshot?.role}
                      </span>
                    </td>
                    <td>
                      <span className={`action-badge ${getActionBadgeClass(access.action)}`}>
                        {getActionLabel(access.action)}
                      </span>
                    </td>
                    <td>{access.resourceType || '-'}</td>
                    <td className="ip-cell">{access.ipAddress}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SecurityDashboard;
