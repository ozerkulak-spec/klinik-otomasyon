import React, { useState, useEffect } from 'react';

const PricingSettings = ({ client, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    customSessionPrice: '',
    commissionType: 'percentage',
    clinicPercentage: 40,
    psychologistPercentage: 60,
    clinicFixedAmount: 0
  });

  useEffect(() => {
    if (client?.pricing) {
      setFormData({
        customSessionPrice: client.pricing.customSessionPrice || '',
        commissionType: client.pricing.commissionType || 'percentage',
        clinicPercentage: client.pricing.clinicPercentage || 40,
        psychologistPercentage: client.pricing.psychologistPercentage || 60,
        clinicFixedAmount: client.pricing.clinicFixedAmount || 0
      });
    }
  }, [client]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newData = { ...formData, [name]: value };

    // Yüzde bazlı komisyonda otomatik hesaplama
    if (formData.commissionType === 'percentage') {
      if (name === 'clinicPercentage') {
        newData.psychologistPercentage = 100 - parseInt(value || 0);
      } else if (name === 'psychologistPercentage') {
        newData.clinicPercentage = 100 - parseInt(value || 0);
      }
    }

    setFormData(newData);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validasyon
    if (formData.commissionType === 'percentage') {
      const total = parseInt(formData.clinicPercentage) + parseInt(formData.psychologistPercentage);
      if (total !== 100) {
        alert('Klinik ve Psikolog yüzdeleri toplamı 100 olmalıdır');
        return;
      }
    }

    onUpdate({ pricing: formData });
    setIsEditing(false);
  };

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Ücret & Komisyon Ayarları</h2>
        {!isEditing && (
          <button onClick={() => setIsEditing(true)} className="btn-edit">
            Düzenle
          </button>
        )}
      </div>

      <div className="pricing-info-box">
        <p>
          ℹ️ Bu ayarlar sadece bu danışan için geçerlidir. Boş bırakıldığında 
          sistemdeki varsayılan değerler kullanılır.
        </p>
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="pricing-form">
          <div className="form-section">
            <h3>Seans Ücreti</h3>
            <div className="form-group">
              <label>Özel Seans Ücreti (₺)</label>
              <input
                type="number"
                name="customSessionPrice"
                value={formData.customSessionPrice}
                onChange={handleChange}
                min="0"
                step="0.01"
                placeholder="Boş bırakılırsa varsayılan ücret kullanılır"
              />
              <small>Bu danışan için özel seans ücreti belirleyebilirsiniz</small>
            </div>
          </div>

          <div className="form-section">
            <h3>Komisyon Tipi</h3>
            <div className="form-group">
              <label>Komisyon Hesaplama Yöntemi</label>
              <select
                name="commissionType"
                value={formData.commissionType}
                onChange={handleChange}
              >
                <option value="percentage">Yüzde Bazlı</option>
                <option value="fixed_amount">Sabit Tutar Bazlı</option>
              </select>
            </div>
          </div>

          {formData.commissionType === 'percentage' ? (
            <div className="form-section">
              <h3>Yüzde Bazlı Komisyon</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label>Klinik Payı (%)</label>
                  <input
                    type="number"
                    name="clinicPercentage"
                    value={formData.clinicPercentage}
                    onChange={handleChange}
                    min="0"
                    max="100"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Psikolog Payı (%)</label>
                  <input
                    type="number"
                    name="psychologistPercentage"
                    value={formData.psychologistPercentage}
                    onChange={handleChange}
                    min="0"
                    max="100"
                    required
                  />
                </div>
              </div>
              <div className="percentage-visual">
                <div className="percentage-bar">
                  <div 
                    className="clinic-portion"
                    style={{ width: `${formData.clinicPercentage}%` }}
                  >
                    Klinik: {formData.clinicPercentage}%
                  </div>
                  <div 
                    className="psychologist-portion"
                    style={{ width: `${formData.psychologistPercentage}%` }}
                  >
                    Psikolog: {formData.psychologistPercentage}%
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="form-section">
              <h3>Sabit Tutar Bazlı Komisyon</h3>
              <div className="form-group">
                <label>Klinik Sabit Payı (₺)</label>
                <input
                  type="number"
                  name="clinicFixedAmount"
                  value={formData.clinicFixedAmount}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  required
                />
                <small>
                  Her seanstan klinik bu tutarı alır, kalan psikolog payına gider
                </small>
              </div>
            </div>
          )}

          <div className="pricing-example">
            <h4>Örnek Hesaplama</h4>
            {formData.commissionType === 'percentage' ? (
              <div className="example-content">
                <p>1000 ₺'lik bir seans için:</p>
                <ul>
                  <li>Klinik Payı: {(1000 * formData.clinicPercentage / 100).toFixed(2)} ₺</li>
                  <li>Psikolog Payı: {(1000 * formData.psychologistPercentage / 100).toFixed(2)} ₺</li>
                </ul>
              </div>
            ) : (
              <div className="example-content">
                <p>1000 ₺'lik bir seans için:</p>
                <ul>
                  <li>Klinik Payı: {formData.clinicFixedAmount} ₺</li>
                  <li>Psikolog Payı: {Math.max(0, 1000 - formData.clinicFixedAmount)} ₺</li>
                </ul>
              </div>
            )}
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
        <div className="pricing-display">
          <div className="pricing-section">
            <h3>Seans Ücreti</h3>
            <div className="pricing-value">
              {client.pricing?.customSessionPrice 
                ? `${client.pricing.customSessionPrice} ₺` 
                : 'Varsayılan ücret kullanılıyor'}
            </div>
          </div>

          <div className="pricing-section">
            <h3>Komisyon Tipi</h3>
            <div className="pricing-value">
              {client.pricing?.commissionType === 'percentage' 
                ? 'Yüzde Bazlı' 
                : 'Sabit Tutar Bazlı'}
            </div>
          </div>

          {client.pricing?.commissionType === 'percentage' ? (
            <div className="pricing-section">
              <h3>Komisyon Dağılımı</h3>
              <div className="percentage-visual">
                <div className="percentage-bar">
                  <div 
                    className="clinic-portion"
                    style={{ width: `${client.pricing.clinicPercentage}%` }}
                  >
                    Klinik: {client.pricing.clinicPercentage}%
                  </div>
                  <div 
                    className="psychologist-portion"
                    style={{ width: `${client.pricing.psychologistPercentage}%` }}
                  >
                    Psikolog: {client.pricing.psychologistPercentage}%
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="pricing-section">
              <h3>Klinik Sabit Payı</h3>
              <div className="pricing-value">
                {client.pricing?.clinicFixedAmount || 0} ₺
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PricingSettings;
