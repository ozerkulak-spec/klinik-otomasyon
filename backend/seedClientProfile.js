require('dotenv').config();
const mongoose = require('mongoose');
const Client = require('./src/models/Client');
const Payment = require('./src/models/Payment');
const ClientNote = require('./src/models/ClientNote');
const ClientLog = require('./src/models/ClientLog');
const User = require('./src/models/User');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB bağlantısı başarılı');
  } catch (error) {
    console.error('❌ MongoDB bağlantı hatası:', error);
    process.exit(1);
  }
};

const seedClientProfile = async () => {
  try {
    await connectDB();

    console.log('📦 Mevcut veriler temizleniyor...');
    await Payment.deleteMany({});
    await ClientNote.deleteMany({});
    await ClientLog.deleteMany({});
    console.log('✓ Ödemeler, notlar ve loglar temizlendi');

    // Kullanıcıları bul
    const admin = await User.findOne({ email: 'admin@klinik.com' });
    const sekreter = await User.findOne({ email: 'sekreter@klinik.com' });
    const psikolog = await User.findOne({ email: 'psikolog@klinik.com' });

    if (!admin || !sekreter || !psikolog) {
      console.log('❌ Kullanıcılar bulunamadı. Önce seed.js çalıştırın.');
      process.exit(1);
    }

    // Danışanları bul veya oluştur
    let client1 = await Client.findOne({ phone: '05551112233' });
    if (!client1) {
      client1 = await Client.create({
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
        phone: '05551112233',
        email: 'ahmet@example.com',
        gender: 'male',
        address: 'İstanbul, Kadıköy',
        identityNumber: '12345678901',
        clientType: 'own',
        isActive: true,
        assignedPsychologist: psikolog._id,
        registeredBy: sekreter._id,
        pricing: {
          customSessionPrice: 1200,
          commissionType: 'percentage',
          clinicPercentage: 40,
          psychologistPercentage: 60
        }
      });
    }

    console.log('\n💰 Ödemeler ekleniyor...');
    const payment1 = await Payment.create({
      client: client1._id,
      amount: 2000,
      paymentMethod: 'cash',
      paymentDate: new Date('2024-01-15'),
      description: 'İlk 2 seans ödemesi',
      processedBy: sekreter._id,
      status: 'completed'
    });
    console.log('  ✓ Ödeme 1: 2000 TL - Nakit');

    const payment2 = await Payment.create({
      client: client1._id,
      amount: 1500,
      paymentMethod: 'credit_card',
      paymentDate: new Date('2024-01-20'),
      description: 'Ek ödeme',
      processedBy: sekreter._id,
      status: 'completed'
    });
    console.log('  ✓ Ödeme 2: 1500 TL - Kredi Kartı');

    console.log('\n📝 Notlar ekleniyor...');
    const note1 = await ClientNote.create({
      client: client1._id,
      content: 'Danışan ilk seansta çok heyecanlıydı. Terapi sürecine olumlu yaklaşıyor.',
      type: 'general',
      createdBy: psikolog._id
    });
    console.log('  ✓ Genel not eklendi (Psikolog)');

    const note2 = await ClientNote.create({
      client: client1._id,
      content: 'Mali durumda sıkıntı var, esnek ödeme planı yapıldı.',
      type: 'admin_only',
      createdBy: admin._id
    });
    console.log('  ✓ Gizli not eklendi (Yönetici)');

    const note3 = await ClientNote.create({
      client: client1._id,
      content: 'Randevu hatırlatmaları için SMS gönderilsin.',
      type: 'general',
      createdBy: sekreter._id
    });
    console.log('  ✓ Genel not eklendi (Sekreter)');

    console.log('\n📊 Sistem logları ekleniyor...');
    await ClientLog.create({
      client: client1._id,
      performedBy: sekreter._id,
      action: 'client_created',
      details: {
        firstName: 'Ahmet',
        lastName: 'Yılmaz'
      },
      ipAddress: '192.168.1.100',
      timestamp: new Date('2024-01-10')
    });

    await ClientLog.create({
      client: client1._id,
      performedBy: admin._id,
      action: 'pricing_updated',
      details: {
        customSessionPrice: 1200,
        commissionType: 'percentage'
      },
      ipAddress: '192.168.1.101',
      timestamp: new Date('2024-01-11')
    });

    await ClientLog.create({
      client: client1._id,
      performedBy: sekreter._id,
      action: 'payment_added',
      details: {
        paymentId: payment1._id,
        amount: 2000,
        paymentMethod: 'cash'
      },
      ipAddress: '192.168.1.100',
      timestamp: new Date('2024-01-15')
    });

    await ClientLog.create({
      client: client1._id,
      performedBy: psikolog._id,
      action: 'note_added',
      details: {
        noteId: note1._id,
        type: 'general'
      },
      ipAddress: '192.168.1.102',
      timestamp: new Date('2024-01-16')
    });

    console.log('  ✓ 4 sistem logu eklendi');

    // Danışan toplam ödemesini güncelle
    client1.totalPaid = 3500;
    await client1.save();

    console.log('\n✅ DANIŞAN PROFİL MODÜLÜ test verileri başarıyla oluşturuldu!');
    console.log('\n📋 Özet:');
    console.log(`   - Danışan: ${client1.firstName} ${client1.lastName}`);
    console.log(`   - Toplam Ödeme: ${client1.totalPaid} TL`);
    console.log(`   - Özel Seans Ücreti: ${client1.pricing.customSessionPrice} TL`);
    console.log(`   - Komisyon: Klinik ${client1.pricing.clinicPercentage}% / Psikolog ${client1.pricing.psychologistPercentage}%`);
    console.log(`   - Ödemeler: 2 adet`);
    console.log(`   - Notlar: 3 adet (2 genel, 1 gizli)`);
    console.log(`   - Sistem Logları: 4 adet`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed hatası:', error);
    process.exit(1);
  }
};

seedClientProfile();
