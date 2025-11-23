import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getMyProfile,
  getDashboardStats,
  getMyClients,
  getMySessions,
  getMyEarnings,
  getMyNotes
} from '../../services/psychologistService';
import './PsychologistPanel.css';

// Sekme bileşenleri
import ProfileTab from './tabs/ProfileTab';
import WorkingHoursTab from './tabs/WorkingHoursTab';
import ClientsTab from './tabs/ClientsTab';
import SessionsTab from './tabs/SessionsTab';
import EarningsTab from './tabs/EarningsTab';
import CalendarTab from './tabs/CalendarTab';
import NotesTab from './tabs/NotesTab';

const PsychologistPanel = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [profileData, statsData] = await Promise.all([
        getMyProfile(),
        getDashboardStats()
      ]);
      setProfile(profileData.profile);
      setStats(statsData.stats);
    } catch (error) {
      console.error('Veri yükleme hatası:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="psychologist-panel">
        <div className="loading">Yükleniyor...</div>
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', label: '📊 Dashboard', icon: '📊' },
    { id: 'profile', label: '👤 Profil', icon: '👤' },
    { id: 'working-hours', label: '🕐 Çalışma Saatleri', icon: '🕐' },
    { id: 'clients', label: '👥 Danışanlar', icon: '👥' },
    { id: 'sessions', label: '📅 Seanslar', icon: '📅' },
    { id: 'earnings', label: '💰 Gelir & Hakediş', icon: '💰' },
    { id: 'calendar', label: '📆 Takvim', icon: '📆' },
    { id: 'notes', label: '📝 Notlar', icon: '📝' }
  ];

  return (
    <div className="psychologist-panel">
      {/* Header */}
      <div className="panel-header">
        <div className="header-left">
          <h1>🧠 Psikolog Paneli</h1>
          <div className="user-info">
            <span className="user-name">{profile?.name}</span>
            <span className="user-role">Psikolog</span>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-logout">
          Çıkış Yap
        </button>
      </div>

      {/* Tabs */}
      <div className="panel-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label.replace(/^.+ /, '')}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="panel-content">
        {activeTab === 'dashboard' && (
          <DashboardTab stats={stats} profile={profile} />
        )}
        {activeTab === 'profile' && (
          <ProfileTab profile={profile} onUpdate={loadInitialData} />
        )}
        {activeTab === 'working-hours' && (
          <WorkingHoursTab profile={profile} />
        )}
        {activeTab === 'clients' && (
          <ClientsTab />
        )}
        {activeTab === 'sessions' && (
          <SessionsTab />
        )}
        {activeTab === 'earnings' && (
          <EarningsTab />
        )}
        {activeTab === 'calendar' && (
          <CalendarTab />
        )}
        {activeTab === 'notes' && (
          <NotesTab />
        )}
      </div>
    </div>
  );
};

// Dashboard Tab
const DashboardTab = ({ stats, profile }) => {
  return (
    <div className="dashboard-tab">
      <h2>Dashboard</h2>
      
      <div className="welcome-card">
        <h3>Hoş Geldiniz, {profile?.name}!</h3>
        <p>{profile?.specialization || 'Psikolog'}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-icon">📅</div>
          <div className="stat-content">
            <div className="stat-label">Bugünkü Seanslar</div>
            <div className="stat-value">{stats?.todaySessions || 0}</div>
          </div>
        </div>

        <div className="stat-card green">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-label">Bu Hafta</div>
            <div className="stat-value">{stats?.weekSessions || 0}</div>
          </div>
        </div>

        <div className="stat-card purple">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <div className="stat-label">Aktif Danışan</div>
            <div className="stat-value">{stats?.totalClients || 0}</div>
          </div>
        </div>

        <div className="stat-card orange">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <div className="stat-label">Bu Ay Kazanç</div>
            <div className="stat-value">{(stats?.monthlyEarnings || 0).toFixed(0)} ₺</div>
          </div>
        </div>

        <div className="stat-card success">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-label">Ödenen</div>
            <div className="stat-value">{(stats?.paidEarnings || 0).toFixed(0)} ₺</div>
          </div>
        </div>

        <div className="stat-card warning">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <div className="stat-label">Bekleyen</div>
            <div className="stat-value">{(stats?.pendingEarnings || 0).toFixed(0)} ₺</div>
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <h3>Hızlı Erişim</h3>
        <div className="action-grid">
          <div className="action-card">
            <div className="action-icon">📅</div>
            <div className="action-title">Bugünkü Seanslar</div>
            <div className="action-desc">Bugünün randevularını görüntüle</div>
          </div>
          <div className="action-card">
            <div className="action-icon">👥</div>
            <div className="action-title">Danışanlarım</div>
            <div className="action-desc">Tüm danışanları listele</div>
          </div>
          <div className="action-card">
            <div className="action-icon">📝</div>
            <div className="action-title">Not Ekle</div>
            <div className="action-desc">Yeni seans notu oluştur</div>
          </div>
          <div className="action-card">
            <div className="action-icon">💰</div>
            <div className="action-title">Gelir Raporu</div>
            <div className="action-desc">Detaylı gelir analizi</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PsychologistPanel;
