import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getClientProfile,
  updateClientProfile,
  getClientAppointments,
  getClientPsychologistHistory,
  getClientLogs
} from '../../services/clientProfileService';
import { getClientPayments, getClientDebtStatus } from '../../services/paymentService';
import { getClientNotes } from '../../services/clientNoteService';
import './ClientProfile.css';

// Sekme bileşenleri
import GeneralInfo from './tabs/GeneralInfo';
import Appointments from './tabs/Appointments';
import PaymentHistory from './tabs/PaymentHistory';
import DebtStatus from './tabs/DebtStatus';
import PsychologistHistory from './tabs/PsychologistHistory';
import PricingSettings from './tabs/PricingSettings';
import Notes from './tabs/Notes';
import SystemLogs from './tabs/SystemLogs';

const ClientProfile = () => {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('general');
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    // Kullanıcı rolünü localStorage'dan al
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserRole(user.role || '');
    
    loadClientProfile();
  }, [clientId]);

  const loadClientProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getClientProfile(clientId);
      setClient(data.client);
    } catch (err) {
      console.error('Profil yükleme hatası:', err);
      setError(err.response?.data?.message || 'Profil yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (updates) => {
    try {
      const result = await updateClientProfile(clientId, updates);
      setClient(result.client);
      alert('Profil başarıyla güncellendi');
    } catch (err) {
      console.error('Güncelleme hatası:', err);
      alert(err.response?.data?.message || 'Güncelleme başarısız');
    }
  };

  if (loading) {
    return (
      <div className="client-profile-container">
        <div className="loading">Yükleniyor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="client-profile-container">
        <div className="error-message">{error}</div>
        <button onClick={() => navigate(-1)} className="btn-back">Geri Dön</button>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="client-profile-container">
        <div className="error-message">Danışan bulunamadı</div>
        <button onClick={() => navigate(-1)} className="btn-back">Geri Dön</button>
      </div>
    );
  }

  // Sekme görünürlük kontrolleri
  const tabs = [
    { id: 'general', label: 'Genel Bilgiler', roles: ['yonetici', 'sekreter', 'psikolog'] },
    { id: 'appointments', label: 'Randevular', roles: ['yonetici', 'sekreter', 'psikolog'] },
    { id: 'payments', label: 'Ödeme Geçmişi', roles: ['yonetici', 'sekreter'] },
    { id: 'debt', label: 'Borç Durumu', roles: ['yonetici', 'sekreter'] },
    { id: 'psychologist-history', label: 'Psikolog Geçmişi', roles: ['yonetici', 'sekreter'] },
    { id: 'pricing', label: 'Ücret & Komisyon', roles: ['yonetici'] },
    { id: 'notes', label: 'Notlar', roles: ['yonetici', 'sekreter', 'psikolog'] },
    { id: 'logs', label: 'Sistem Log', roles: ['yonetici'] }
  ];

  const visibleTabs = tabs.filter(tab => tab.roles.includes(userRole));

  return (
    <div className="client-profile-container">
      {/* Header */}
      <div className="profile-header">
        <button onClick={() => navigate(-1)} className="btn-back">
          ← Geri
        </button>
        <div className="profile-header-info">
          <h1>{client.firstName} {client.lastName}</h1>
          <div className="profile-badges">
            <span className={`badge badge-${client.isActive ? 'success' : 'danger'}`}>
              {client.isActive ? 'Aktif' : 'Pasif'}
            </span>
            <span className="badge badge-info">{getClientTypeLabel(client.clientType)}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="profile-tabs">
        {visibleTabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="profile-content">
        {activeTab === 'general' && (
          <GeneralInfo 
            client={client} 
            onUpdate={handleUpdate}
            userRole={userRole}
          />
        )}
        {activeTab === 'appointments' && (
          <Appointments clientId={clientId} />
        )}
        {activeTab === 'payments' && (
          <PaymentHistory clientId={clientId} />
        )}
        {activeTab === 'debt' && (
          <DebtStatus clientId={clientId} />
        )}
        {activeTab === 'psychologist-history' && (
          <PsychologistHistory clientId={clientId} />
        )}
        {activeTab === 'pricing' && userRole === 'yonetici' && (
          <PricingSettings 
            client={client}
            onUpdate={handleUpdate}
          />
        )}
        {activeTab === 'notes' && (
          <Notes 
            clientId={clientId}
            userRole={userRole}
          />
        )}
        {activeTab === 'logs' && userRole === 'yonetici' && (
          <SystemLogs clientId={clientId} />
        )}
      </div>
    </div>
  );
};

// Yardımcı fonksiyonlar
const getClientTypeLabel = (type) => {
  const labels = {
    referred: 'Yönlendirilmiş',
    own: 'Psikoloğun Kendi',
    corporate: 'Kurumsal',
    other: 'Diğer'
  };
  return labels[type] || type;
};

export default ClientProfile;
