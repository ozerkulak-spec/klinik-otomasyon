import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import './YoneticiDashboard.css';

const YoneticiDashboard = () => {
  const user = JSON.parse(localStorage.getItem('user'));
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPsychologists: 0,
    totalRooms: 4,
    todayAppointments: 0,
    weeklyRevenue: 0,
    monthlyRevenue: 0
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      // Şimdilik mock data, sonra API'den çekeceğiz
      setStats({
        totalUsers: 15,
        totalPsychologists: 5,
        totalRooms: 4,
        todayAppointments: 8,
        weeklyRevenue: 12500,
        monthlyRevenue: 48000
      });
      setLoading(false);
    } catch (error) {
      console.error('Dashboard verisi yüklenemedi:', error);
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-left">
          <h1>🏥 Klinik Yönetim Sistemi</h1>
          <p className="subtitle">Yönetici Paneli</p>
        </div>
        <div className="header-right">
          <div className="user-info">
            <span className="user-name">{user.name}</span>
            <span className="user-role">{user.role}</span>
          </div>
          <button onClick={handleLogout} className="btn-logout">
            🚪 Çıkış
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="dashboard-tabs">
        <button
          className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          📊 Dashboard
        </button>
        <button
          className={`tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          👥 Kullanıcılar
        </button>
        <button
          className={`tab ${activeTab === 'rooms' ? 'active' : ''}`}
          onClick={() => setActiveTab('rooms')}
        >
          🚪 Odalar
        </button>
        <button
          className={`tab ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          📈 Raporlar
        </button>
        <button
          className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          ⚙️ Ayarlar
        </button>
      </div>

      {/* Content */}
      <div className="dashboard-content">
        {loading ? (
          <div className="loading-spinner">Yükleniyor...</div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <div className="dashboard-grid">
                {/* Stats Cards */}
                <div className="stats-row">
                  <div className="stat-card purple">
                    <div className="stat-icon">👥</div>
                    <div className="stat-content">
                      <h3>{stats.totalUsers}</h3>
                      <p>Toplam Kullanıcı</p>
                    </div>
                  </div>

                  <div className="stat-card blue">
                    <div className="stat-icon">👨‍⚕️</div>
                    <div className="stat-content">
                      <h3>{stats.totalPsychologists}</h3>
                      <p>Psikolog</p>
                    </div>
                  </div>

                  <div className="stat-card green">
                    <div className="stat-icon">🚪</div>
                    <div className="stat-content">
                      <h3>{stats.totalRooms}</h3>
                      <p>Oda</p>
                    </div>
                  </div>

                  <div className="stat-card orange">
                    <div className="stat-icon">📅</div>
                    <div className="stat-content">
                      <h3>{stats.todayAppointments}</h3>
                      <p>Bugünkü Randevu</p>
                    </div>
                  </div>
                </div>

                {/* Revenue Cards */}
                <div className="revenue-row">
                  <div className="revenue-card">
                    <h3>💰 Haftalık Gelir</h3>
                    <div className="revenue-amount">
                      ₺{stats.weeklyRevenue.toLocaleString('tr-TR')}
                    </div>
                    <p className="revenue-label">Son 7 gün</p>
                  </div>

                  <div className="revenue-card">
                    <h3>💎 Aylık Gelir</h3>
                    <div className="revenue-amount">
                      ₺{stats.monthlyRevenue.toLocaleString('tr-TR')}
                    </div>
                    <p className="revenue-label">Son 30 gün</p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="quick-actions">
                  <h2>⚡ Hızlı İşlemler</h2>
                  <div className="action-grid">
                    <button className="action-btn" onClick={() => setActiveTab('users')}>
                      <span className="action-icon">➕</span>
                      <span>Yeni Kullanıcı Ekle</span>
                    </button>
                    <button className="action-btn" onClick={() => setActiveTab('rooms')}>
                      <span className="action-icon">🚪</span>
                      <span>Oda Yönetimi</span>
                    </button>
                    <button className="action-btn" onClick={() => setActiveTab('reports')}>
                      <span className="action-icon">📊</span>
                      <span>Rapor Görüntüle</span>
                    </button>
                    <button className="action-btn" onClick={() => setActiveTab('settings')}>
                      <span className="action-icon">⚙️</span>
                      <span>Sistem Ayarları</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="content-section">
                <h2>👥 Kullanıcı Yönetimi</h2>
                <div className="coming-soon">
                  <p>🚧 Kullanıcı yönetimi modülü yakında eklenecek</p>
                  <p>• Kullanıcı ekleme, düzenleme, silme</p>
                  <p>• Rol yönetimi</p>
                  <p>• Psikolog komisyon ayarları</p>
                </div>
              </div>
            )}

            {activeTab === 'rooms' && (
              <div className="content-section">
                <h2>🚪 Oda Yönetimi</h2>
                <div className="rooms-grid">
                  <div className="room-card" style={{ borderColor: '#FFFFFF' }}>
                    <div className="room-color" style={{ background: '#FFFFFF', border: '2px solid #ddd' }}></div>
                    <h3>Beyaz Oda</h3>
                    <span className="room-status active">Aktif</span>
                  </div>
                  <div className="room-card" style={{ borderColor: '#4CAF50' }}>
                    <div className="room-color" style={{ background: '#4CAF50' }}></div>
                    <h3>Yeşil Oda</h3>
                    <span className="room-status active">Aktif</span>
                  </div>
                  <div className="room-card" style={{ borderColor: '#2196F3' }}>
                    <div className="room-color" style={{ background: '#2196F3' }}></div>
                    <h3>Mavi Oda</h3>
                    <span className="room-status active">Aktif</span>
                  </div>
                  <div className="room-card" style={{ borderColor: '#FF9800' }}>
                    <div className="room-color" style={{ background: '#FF9800' }}></div>
                    <h3>Turuncu Oda</h3>
                    <span className="room-status active">Aktif</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'reports' && (
              <div className="content-section">
                <h2>📈 Raporlar ve Analizler</h2>
                <div className="coming-soon">
                  <p>🚧 Raporlama modülü yakında eklenecek</p>
                  <p>• Gelir/gider raporları</p>
                  <p>• Psikolog performans raporları</p>
                  <p>• Randevu istatistikleri</p>
                  <p>• Excel/PDF export</p>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="content-section">
                <h2>⚙️ Sistem Ayarları</h2>
                <div className="coming-soon">
                  <p>🚧 Ayarlar modülü yakında eklenecek</p>
                  <p>• Genel sistem ayarları</p>
                  <p>• Email/SMS ayarları</p>
                  <p>• KVKK ve güvenlik ayarları</p>
                  <p>• Yedekleme ayarları</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default YoneticiDashboard;
