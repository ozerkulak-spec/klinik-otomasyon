import React, { useState, useEffect } from 'react';

const GeneralInfo = ({ client, onUpdate, userRole }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    gender: '',
    address: '',
    identityNumber: '',
    clientType: '',
    isActive: true
  });

  useEffect(() => {
    if (client) {
      setFormData({
        firstName: client.firstName || '',
        lastName: client.lastName || '',
        phone: client.phone || '',
        email: client.email || '',
        gender: client.gender || '',
        address: client.address || '',
        identityNumber: client.identityNumber || '',
        clientType: client.clientType || 'own',
        isActive: client.isActive !== undefined ? client.isActive : true
      });
    }
  }, [client]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onUpdate(formData);
    setIsEditing(false);
  };

  const canEdit = userRole !== 'psikolog';

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Genel Bilgiler</h2>
        {canEdit && !isEditing && (
          <button onClick={() => setIsEditing(true)} className="btn-edit">
            Düzenle
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="general-info-form">
          <div className="form-grid">
            <div className="form-group">
              <label>Ad</label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="Ad"
              />
            </div>

            <div className="form-group">
              <label>Soyad</label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Soyad"
              />
            </div>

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

            <div className="form-group">
              <label>E-posta</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="E-posta"
              />
            </div>

            <div className="form-group">
              <label>Cinsiyet</label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="">Seçiniz</option>
                <option value="male">Erkek</option>
                <option value="female">Kadın</option>
                <option value="other">Diğer</option>
                <option value="prefer_not_to_say">Belirtmek İstemiyorum</option>
              </select>
            </div>

            <div className="form-group">
              <label>TC Kimlik No</label>
              <input
                type="text"
                name="identityNumber"
                value={formData.identityNumber}
                onChange={handleChange}
                placeholder="TC Kimlik No"
                maxLength="11"
              />
            </div>

            <div className="form-group">
              <label>Danışan Tipi</label>
              <select
                name="clientType"
                value={formData.clientType}
                onChange={handleChange}
              >
                <option value="referred">Yönlendirilmiş</option>
                <option value="own">Psikoloğun Kendi</option>
                <option value="corporate">Kurumsal</option>
                <option value="other">Diğer</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label>Adres</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Adres"
                rows="3"
              />
            </div>

            <div className="form-group full-width">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                />
                Aktif Danışan
              </label>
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
        <div className="info-display">
          <div className="info-grid">
            <InfoItem label="Ad Soyad" value={`${client.firstName || ''} ${client.lastName || ''}`} />
            <InfoItem label="Telefon" value={client.phone} />
            <InfoItem label="E-posta" value={client.email} />
            <InfoItem label="Cinsiyet" value={getGenderLabel(client.gender)} />
            <InfoItem label="TC Kimlik" value={client.identityNumber || '-'} />
            <InfoItem label="Danışan Tipi" value={getClientTypeLabel(client.clientType)} />
            <InfoItem label="Adres" value={client.address || '-'} className="full-width" />
            <InfoItem label="Durum" value={client.isActive ? 'Aktif' : 'Pasif'} />
            <InfoItem label="Kayıt Tarihi" value={new Date(client.registrationDate).toLocaleDateString('tr-TR')} />
          </div>
        </div>
      )}
    </div>
  );
};

const InfoItem = ({ label, value, className = '' }) => (
  <div className={`info-item ${className}`}>
    <span className="info-label">{label}:</span>
    <span className="info-value">{value || '-'}</span>
  </div>
);

const getGenderLabel = (gender) => {
  const labels = {
    male: 'Erkek',
    female: 'Kadın',
    other: 'Diğer',
    prefer_not_to_say: 'Belirtmek İstemiyorum'
  };
  return labels[gender] || '-';
};

const getClientTypeLabel = (type) => {
  const labels = {
    referred: 'Yönlendirilmiş',
    own: 'Psikoloğun Kendi',
    corporate: 'Kurumsal',
    other: 'Diğer'
  };
  return labels[type] || type;
};

export default GeneralInfo;
