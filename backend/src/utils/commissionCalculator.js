const CommissionRule = require('../models/CommissionRule');

/**
 * Öncelik sırasına göre komisyon kuralı bulur:
 * 1. Seansa özel kural
 * 2. Danışana özel kural
 * 3. Psikoloğa özel kural
 * 4. Psikoloğun varsayılan komisyon oranı (fallback)
 */
async function findCommissionRule(appointmentId, clientId, psychologistId, psychologistData) {
  const now = new Date();

  // 1. Seansa özel kural ara
  if (appointmentId) {
    const sessionRule = await CommissionRule.findOne({
      ruleLevel: 'session',
      appointment: appointmentId,
      isActive: true,
      $or: [
        { validFrom: { $exists: false } },
        { validFrom: null },
        { validFrom: { $lte: now } }
      ],
      $or: [
        { validUntil: { $exists: false } },
        { validUntil: null },
        { validUntil: { $gte: now } }
      ]
    });

    if (sessionRule) {
      return { rule: sessionRule, level: 'session' };
    }
  }

  // 2. Danışana özel kural ara
  if (clientId) {
    const clientRule = await CommissionRule.findOne({
      ruleLevel: 'client',
      client: clientId,
      isActive: true,
      $or: [
        { validFrom: { $exists: false } },
        { validFrom: null },
        { validFrom: { $lte: now } }
      ],
      $or: [
        { validUntil: { $exists: false } },
        { validUntil: null },
        { validUntil: { $gte: now } }
      ]
    });

    if (clientRule) {
      return { rule: clientRule, level: 'client' };
    }
  }

  // 3. Psikoloğa özel kural ara
  if (psychologistId) {
    const psychologistRule = await CommissionRule.findOne({
      ruleLevel: 'psychologist',
      psychologist: psychologistId,
      isActive: true,
      $or: [
        { validFrom: { $exists: false } },
        { validFrom: null },
        { validFrom: { $lte: now } }
      ],
      $or: [
        { validUntil: { $exists: false } },
        { validUntil: null },
        { validUntil: { $gte: now } }
      ]
    });

    if (psychologistRule) {
      return { rule: psychologistRule, level: 'psychologist' };
    }
  }

  // 4. Fallback: Psikoloğun varsayılan komisyon oranı
  if (psychologistData && psychologistData.commissionRate) {
    return {
      rule: null,
      level: 'default',
      defaultRate: psychologistData.commissionRate
    };
  }

  // Hiçbir kural bulunamadı, sistem varsayılanı kullan (60-40)
  return {
    rule: null,
    level: 'default',
    defaultRate: 60 // %60 psikolog, %40 klinik
  };
}

/**
 * Komisyon hesaplar
 * @param {Number} sessionPrice - Seans ücreti
 * @param {Object} rule - Komisyon kuralı
 * @param {String} level - Kural seviyesi
 * @param {Number} defaultRate - Varsayılan oran (fallback)
 * @returns {Object} - { commissionType, clinicShare, psychologistShare, clinicPercentage, psychologistPercentage }
 */
function calculateCommission(sessionPrice, rule, level, defaultRate = 60) {
  if (!sessionPrice || sessionPrice <= 0) {
    throw new Error('Seans ücreti geçerli değil');
  }

  // Kural yoksa varsayılan oran kullan
  if (!rule) {
    const psychologistPercentage = defaultRate;
    const clinicPercentage = 100 - psychologistPercentage;

    return {
      commissionType: 'percentage',
      clinicShare: (sessionPrice * clinicPercentage) / 100,
      psychologistShare: (sessionPrice * psychologistPercentage) / 100,
      clinicPercentage,
      psychologistPercentage,
      ruleLevel: level || 'default'
    };
  }

  // Kural tipine göre hesapla
  switch (rule.commissionType) {
    case 'percentage':
      return {
        commissionType: 'percentage',
        clinicShare: (sessionPrice * rule.clinicPercentage) / 100,
        psychologistShare: (sessionPrice * rule.psychologistPercentage) / 100,
        clinicPercentage: rule.clinicPercentage,
        psychologistPercentage: rule.psychologistPercentage,
        ruleLevel: level,
        ruleId: rule._id
      };

    case 'fixed_amount':
      const clinicFixed = rule.clinicFixedAmount;
      const psychologistFixed = sessionPrice - clinicFixed;

      if (psychologistFixed < 0) {
        throw new Error('Klinik sabit tutarı seans ücretinden fazla olamaz');
      }

      return {
        commissionType: 'fixed_amount',
        clinicShare: clinicFixed,
        psychologistShare: psychologistFixed,
        clinicPercentage: (clinicFixed / sessionPrice) * 100,
        psychologistPercentage: (psychologistFixed / sessionPrice) * 100,
        ruleLevel: level,
        ruleId: rule._id
      };

    case 'special':
      let clinicShareSpecial = 0;
      let psychologistShareSpecial = 0;

      if (rule.specialType === 'all_clinic') {
        clinicShareSpecial = sessionPrice;
        psychologistShareSpecial = 0;
      } else if (rule.specialType === 'all_psychologist') {
        clinicShareSpecial = 0;
        psychologistShareSpecial = sessionPrice;
      } else {
        // custom: kural içinde belirtilen yüzdeleri kullan
        if (rule.clinicPercentage !== undefined && rule.psychologistPercentage !== undefined) {
          clinicShareSpecial = (sessionPrice * rule.clinicPercentage) / 100;
          psychologistShareSpecial = (sessionPrice * rule.psychologistPercentage) / 100;
        } else {
          throw new Error('Özel komisyon tipi için yüzdeler belirtilmelidir');
        }
      }

      return {
        commissionType: 'special',
        specialType: rule.specialType,
        clinicShare: clinicShareSpecial,
        psychologistShare: psychologistShareSpecial,
        clinicPercentage: (clinicShareSpecial / sessionPrice) * 100,
        psychologistPercentage: (psychologistShareSpecial / sessionPrice) * 100,
        ruleLevel: level,
        ruleId: rule._id
      };

    default:
      throw new Error('Geçersiz komisyon tipi');
  }
}

/**
 * Seans için komisyon hesaplar (tüm işlem)
 * @param {String} appointmentId - Randevu ID
 * @param {String} clientId - Danışan ID
 * @param {String} psychologistId - Psikolog ID
 * @param {Number} sessionPrice - Seans ücreti
 * @param {Object} psychologistData - Psikolog bilgileri (commissionRate vs)
 * @returns {Object} - Hesaplanmış komisyon detayları
 */
async function calculateSessionCommission(appointmentId, clientId, psychologistId, sessionPrice, psychologistData) {
  // Uygun kuralı bul
  const { rule, level, defaultRate } = await findCommissionRule(
    appointmentId,
    clientId,
    psychologistId,
    psychologistData
  );

  // Komisyonu hesapla
  const commission = calculateCommission(sessionPrice, rule, level, defaultRate);

  return {
    ...commission,
    appliedRule: rule ? rule._id : null
  };
}

module.exports = {
  findCommissionRule,
  calculateCommission,
  calculateSessionCommission
};
