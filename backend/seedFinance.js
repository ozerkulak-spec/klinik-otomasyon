require('dotenv').config();
const mongoose = require('mongoose');
const CommissionRule = require('./src/models/CommissionRule');
const SessionFinance = require('./src/models/SessionFinance');
const User = require('./src/models/User');
const Client = require('./src/models/Client');
const Appointment = require('./src/models/Appointment');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/klinik-otomasyon');
    console.log('✅ MongoDB bağlantısı başarılı');
  } catch (error) {
    console.error('❌ MongoDB bağlantı hatası:', error);
    process.exit(1);
  }
};

const seedFinanceData = async () => {
  try {
    await connectDB();

    console.log('\n🔄 Mevcut finansal veriler temizleniyor...');
    await CommissionRule.deleteMany({});
    await SessionFinance.deleteMany({});
    console.log('✅ Temizlik tamamlandı');

    // Psikologları ve danışanları bul
    const psychologist1 = await User.findOne({ email: 'psikolog@klinik.com' });
    const psychologist2 = await User.findOne({ email: 'ayse@klinik.com' });
    const clients = await Client.find().limit(5);

    if (!psychologist1 || clients.length === 0) {
      console.error('❌ Psikolog veya danışan bulunamadı. Önce seed.js çalıştırın.');
      process.exit(1);
    }

    console.log('\n📊 Komisyon kuralları oluşturuluyor...');

    // 1. Psikolog 1 için varsayılan kural (%60-40)
    await CommissionRule.create({
      ruleLevel: 'psychologist',
      psychologist: psychologist1._id,
      commissionType: 'percentage',
      clinicPercentage: 40,
      psychologistPercentage: 60,
      description: 'Varsayılan komisyon oranı',
      isActive: true
    });

    // 2. Özel danışan için sabit tutar kuralı
    if (clients[0]) {
      await CommissionRule.create({
        ruleLevel: 'client',
        client: clients[0]._id,
        commissionType: 'fixed_amount',
        clinicFixedAmount: 300,
        description: 'Özel danışan - klinik sabit tutar',
        isActive: true
      });
    }

    // 3. VIP danışan - tamamı psikoloğa
    if (clients[1]) {
      await CommissionRule.create({
        ruleLevel: 'client',
        client: clients[1]._id,
        commissionType: 'special',
        specialType: 'all_psychologist',
        description: 'VIP danışan - tüm gelir psikoloğa',
        isActive: true
      });
    }

    // 4. Psikolog 2 için farklı oran (%70-30)
    if (psychologist2) {
      await CommissionRule.create({
        ruleLevel: 'psychologist',
        psychologist: psychologist2._id,
        commissionType: 'percentage',
        clinicPercentage: 30,
        psychologistPercentage: 70,
        description: 'Kıdemli psikolog oranı',
        isActive: true
      });
    }

    console.log('✅ 4 komisyon kuralı oluşturuldu');

    console.log('\n💰 Örnek SessionFinance kayıtları oluşturuluyor...');

    // Örnek randevuları bul veya oluştur
    const appointments = await Appointment.find({
      psychologist: psychologist1._id,
      status: { $in: ['scheduled', 'completed'] }
    }).limit(10);

    let createdCount = 0;

    for (let i = 0; i < Math.min(10, appointments.length); i++) {
      const appointment = appointments[i];
      const client = clients[i % clients.length];

      // SessionFinance zaten varsa atla
      const existing = await SessionFinance.findOne({ appointment: appointment._id });
      if (existing) continue;

      // Komisyon hesapla (basit varsayılan)
      const sessionPrice = 1000 + (i * 100);
      const clinicShare = sessionPrice * 0.4;
      const psychologistShare = sessionPrice * 0.6;

      // Rastgele ödeme durumu
      const isPaid = Math.random() > 0.5;
      const paidAmount = isPaid ? sessionPrice : (Math.random() > 0.5 ? sessionPrice * 0.5 : 0);

      const sessionFinance = await SessionFinance.create({
        appointment: appointment._id,
        psychologist: psychologist1._id,
        client: client._id,
        sessionPrice,
        commissionType: 'percentage',
        clinicShare,
        psychologistShare,
        clinicPercentage: 40,
        psychologistPercentage: 60,
        commissionRuleLevel: 'default',
        sessionDate: appointment.date,
        totalPaid: paidAmount,
        remainingClientDebt: sessionPrice - paidAmount,
        psychologistAccrued: (paidAmount * 0.6),
        psychologistPending: (paidAmount * 0.6),
        financialStatus: paidAmount === 0 ? 'unpaid' : 
                        paidAmount < sessionPrice ? 'partially_paid' : 'fully_paid'
      });

      // Ödeme kayıtları ekle
      if (paidAmount > 0) {
        sessionFinance.paymentRecords.push({
          amount: paidAmount,
          paymentDate: new Date(appointment.date),
          paymentMethod: ['cash', 'credit_card', 'bank_transfer'][Math.floor(Math.random() * 3)],
          receivedBy: psychologist1._id,
          notes: 'Örnek ödeme kaydı'
        });
        await sessionFinance.save();
      }

      // Appointment'a SessionFinance referansını ekle
      appointment.sessionFinance = sessionFinance._id;
      await appointment.save();

      createdCount++;
    }

    console.log(`✅ ${createdCount} SessionFinance kaydı oluşturuldu`);

    console.log('\n📈 Özet Rapor:');
    const totalSessions = await SessionFinance.countDocuments();
    const totalPending = await SessionFinance.aggregate([
      { $group: { _id: null, total: { $sum: '$psychologistPending' } } }
    ]);
    const totalDebt = await SessionFinance.aggregate([
      { $group: { _id: null, total: { $sum: '$remainingClientDebt' } } }
    ]);

    console.log(`  - Toplam Seans: ${totalSessions}`);
    console.log(`  - Toplam Danışan Borcu: ${totalDebt[0]?.total.toFixed(2) || 0} ₺`);
    console.log(`  - Psikolog Bekleyen Hakediş: ${totalPending[0]?.total.toFixed(2) || 0} ₺`);

    console.log('\n✅ Finans modülü seed işlemi tamamlandı!\n');
    console.log('Test etmek için:');
    console.log('1. Sekreter olarak giriş yapın');
    console.log('2. Bir seansa ödeme ekleyin: POST /api/finance/receive-payment');
    console.log('3. Yönetici olarak psikoloğa ödeme yapın: POST /api/finance/pay-psychologist');
    console.log('4. Danışan borç özetini görüntüleyin: GET /api/finance/client-debt/:clientId\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed işlemi sırasında hata:', error);
    process.exit(1);
  }
};

seedFinanceData();
