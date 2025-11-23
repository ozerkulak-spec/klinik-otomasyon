import React, { useState, useEffect } from 'react';
import { updateMyProfile } from '../../../services/psychologistService';

const ProfileTab = ({ profile, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    phone: '',
    address: '',
    biography: ''
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        phone: profile.phone || '',
        address: profile.address || '',
        biography: profile.biography || ''
      });
    }
  }, [profile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateMyProfile({
        phone: formData.phone,
        address: formData.address,
        psychologistInfo: {
          biography: formData.biography
        }
      });
      alert('Profil başarıyla güncellendi');
      setIsEditing(false);
      onUpdate();
    } catch (error) {
      console.error('Profil güncelleme hatası:', error);
      alert('Profil güncellenemedi');
    }
  };

  return (
    <div className="profile-tab">
      <div className="tab-header">
        <h2>Profil Bilgileri</h2>
        {!isEditing && (
          <button onClick={() => setIsEditing(true)} className="btn-edit">
            Düzenle
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="profile-form">
          <div className="form-grid">
            <div className="form-group">
              <label>Telefon</label>
              <input
                type="text"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Telefon"
              />
            </div>

            <div className="form-group full-width">
              <label>Adres</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Adres"
                rows="2"
              />
            </div>

            <div className="form-group full-width">
              <label>Biyografi</label>
              <textarea
                name="biography"
                value={formData.biography}
                onChange={handleChange}
                placeholder="Kendiniz hakkında..."
                rows="4"
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn-primary">Kaydet</button>
            <button 
              type="button" 
              onClick={() => setIsEditing(false)} 
              className="btn-secondary"
            >
              İptal
            </button>
          </div>
        </form>
      ) : (
        <div className="profile-display">
          <div className="info-section">
            <h3>Genel Bilgiler</h3>
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Ad Soyad:</span>
                <span className="info-value">{profile?.name}</span>
              </div>
              <div className="info-item">
                <span className="info-label">E-posta:</span>
                <span className="info-value">{profile?.email}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Telefon:</span>
                <span className="info-value">{profile?.phone || '-'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Uzmanlık:</span>
                <span className="info-value">{profile?.specialization || '-'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Lisans No:</span>
                <span className="info-value">{profile?.licenseNumber || '-'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Başlama Tarihi:</span>
                <span className="info-value">
                  {profile?.startDate 
                    ? new Date(profile.startDate).toLocaleDateString('tr-TR')
                    : '-'}
                </span>
              </div>
              <div className="info-item full-width">
                <span className="info-label">Adres:</span>
                <span className="info-value">{profile?.address || '-'}</span>
              </div>
            </div>
          </div>

          <div className="info-section">
            <h3>Biyografi</h3>
            <p className="biography">
              {profile?.biography || 'Henüz biyografi eklenmemiş'}
            </p>
          </div>

          <div className="info-section">
            <h3>Ücret & Komisyon Bilgileri</h3>
            <div className="pricing-info">
              <div className="pricing-card">
                <div className="pricing-label">Varsayılan Seans Ücreti</div>
                <div className="pricing-value">{profile?.defaultSessionPrice || 1000} ₺</div>
                <small>Yönetici tarafından belirlenir</small>
              </div>
              
              <div className="commission-grid">
                <div className="commission-card">
                  <h4>Kendi Danışanı</h4>
                  <div className="commission-bar">
                    <div className="commission-fill" style={{width: '70%'}}>
                      Sizin: 70%
                    </div>
                  </div>
                </div>
                <div className="commission-card">
                  <h4>Yönlendirilmiş</h4>
                  <div className="commission-bar">
                    <div className="commission-fill" style={{width: '60%'}}>
                      Sizin: 60%
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileTab;
