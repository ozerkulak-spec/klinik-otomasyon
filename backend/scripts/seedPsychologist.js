const mongoose = require('mongoose');
const User = require('../src/models/User');
const PsychologistEarning = require('../src/models/PsychologistEarning');
const SessionNote = require('../src/models/SessionNote');

require('dotenv').config();

const seedPsychologistData = async () => {
  try {
    // MongoDB bağlantısı
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB bağlantısı başarılı');

    // Psikolog kullanıcısını bul
    const psychologist = await User.findOne({ 
      email: 'psikolog@klinik.com',
      role: 'psikolog' 
    });

    if (!psychologist) {
      console.log('❌ Psikolog kullanıcısı bulunamadı. Önce seed.js ile kullanıcı oluşturun.');
      process.exit(1);
    }

    console.log('✅ Psikolog bulundu:', psychologist.firstName, psychologist.lastName);

    // Psikolog bilgilerini güncelle
    psychologist.title = 'Uzman Psikolog';
    psychologist.specialization = 'Bilişsel Davranışçı Terapi, Travma Terapisi';
    psychologist.address = 'Bağdat Caddesi No: 123/A, Kadıköy/İstanbul';
    psychologist.licenseNumber = 'PSK-2018-4567';
    psychologist.startDate = new Date('2020-01-15');
    psychologist.defaultSessionPrice = 1200;
    psychologist.biography = 'İstanbul Üniversitesi Psikoloji Bölümü mezunu. Bilişsel Davranışçı Terapi ve Travma Terapisi alanlarında 5 yıllık deneyime sahip. Özellikle anksiyete, depresyon ve travma sonrası stres bozukluğu tedavisinde uzmanlaşmıştır.';

    // Çalışma saatleri ekle (Örnek)
    psychologist.workingHours = [
      { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' }, // Pazartesi
      { dayOfWeek: 2, startTime: '09:00', endTime: '17:00' }, // Salı
      { dayOfWeek: 3, startTime: '09:00', endTime: '17:00' }, // Çarşamba
      { dayOfWeek: 4, startTime: '09:00', endTime: '17:00' }, // Perşembe
      { dayOfWeek: 5, startTime: '09:00', endTime: '15:00' }  // Cuma
    ];

    await psychologist.save();
    console.log('✅ Psikolog bilgileri güncellendi');

    // Örnek kazanç kayıtları oluştur (son 30 gün)
    console.log('\n📊 Örnek kazanç kayıtları oluşturuluyor...');

    const earningsData = [];
    const today = new Date();

    // Son 30 günde toplam 40 seans
    for (let i = 0; i < 40; i++) {
      const daysAgo = Math.floor(Math.random() * 30);
      const sessionDate = new Date(today);
      sessionDate.setDate(today.getDate() - daysAgo);

      // Rastgele seans ücreti (1000-1500 arası)
      const sessionPrice = 1000 + Math.floor(Math.random() * 6) * 100;

      // Rastgele danışan tipi
      const clientTypes = ['own', 'referred', 'corporate'];
      const clientType = clientTypes[Math.floor(Math.random() * clientTypes.length)];

      // Danışan tipine göre komisyon oranları
      let clinicPercentage, psychologistPercentage;
      if (clientType === 'own') {
        clinicPercentage = 30;
        psychologistPercentage = 70;
      } else if (clientType === 'corporate') {
        clinicPercentage = 20;
        psychologistPercentage = 80;
      } else {
        clinicPercentage = 40;
        psychologistPercentage = 60;
      }

      const clinicShare = (sessionPrice * clinicPercentage) / 100;
      const psychologistShare = (sessionPrice * psychologistPercentage) / 100;

      // Durum belirleme (son 7 gün hariç ödendi)
      const status = daysAgo > 7 ? 'paid' : 'pending';

      earningsData.push({
        psychologist: psychologist._id,
        sessionDate: sessionDate,
        sessionPrice: sessionPrice,
        clinicPercentage: clinicPercentage,
        psychologistPercentage: psychologistPercentage,
        clinicShare: clinicShare,
        psychologistShare: psychologistShare,
        clientType: clientType,
        status: status,
        paymentMethod: status === 'paid' ? (Math.random() > 0.5 ? 'bank_transfer' : 'cash') : null,
        notes: i % 5 === 0 ? 'Özel not: Bu seans için özel ücretlendirme yapıldı.' : null
      });
    }

    // Önceki kazanç kayıtlarını temizle
    await PsychologistEarning.deleteMany({ psychologist: psychologist._id });
    
    // Yeni kayıtları ekle
    const earnings = await PsychologistEarning.insertMany(earningsData);
    console.log(`✅ ${earnings.length} kazanç kaydı oluşturuldu`);

    // Örnek seans notları oluştur
    console.log('\n📝 Örnek seans notları oluşturuluyor...');

    const notesData = [
      {
        psychologist: psychologist._id,
        content: 'İlk seans: Danışan anksiyete belirtileri ile başvurdu. Bilişsel Davranışçı Terapi yaklaşımı ile tedavi planı oluşturuldu.',
        type: 'session_note',
        sessionDate: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000)
      },
      {
        psychologist: psychologist._id,
        content: 'Haftalık planlama: Önümüzdeki hafta 12 seans planlandı. Pazartesi ve Çarşamba tam kapasite.',
        type: 'planning_note',
        sessionDate: new Date()
      },
      {
        psychologist: psychologist._id,
        content: 'Danışan ile 4. seans yapıldı. Bilişsel çarpıtmalar üzerine çalışıldı. Ev ödevi olarak düşünce kaydı tutması istendi.',
        type: 'session_note',
        sessionDate: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
      },
      {
        psychologist: psychologist._id,
        content: 'Kişisel not: Yeni terapötik teknikler üzerine araştırma yapmak. CBT ve EMDR entegrasyonu konusunda eğitim almayı düşünüyorum.',
        type: 'private_note',
        sessionDate: new Date()
      },
      {
        psychologist: psychologist._id,
        content: 'Grup terapisi planlaması: Ekim ayında sosyal anksiyete grubu başlatılacak. 6-8 kişilik grup hedefleniyor.',
        type: 'planning_note',
        sessionDate: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000)
      }
    ];

    // Önceki notları temizle
    await SessionNote.deleteMany({ psychologist: psychologist._id });
    
    // Yeni notları ekle
    const notes = await SessionNote.insertMany(notesData);
    console.log(`✅ ${notes.length} seans notu oluşturuldu`);

    // Özet istatistikler
    console.log('\n📈 ÖZET İSTATİSTİKLER:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    const totalEarnings = earnings.reduce((sum, e) => sum + e.psychologistShare, 0);
    const paidEarnings = earnings.filter(e => e.status === 'paid').reduce((sum, e) => sum + e.psychologistShare, 0);
    const pendingEarnings = earnings.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.psychologistShare, 0);

    console.log(`👤 Psikolog: ${psychologist.firstName} ${psychologist.lastName}`);
    console.log(`📧 Email: ${psychologist.email}`);
    console.log(`📋 Uzmanlık: ${psychologist.specialization}`);
    console.log(`📅 İşe Başlama: ${psychologist.startDate.toLocaleDateString('tr-TR')}`);
    console.log(`💰 Varsayılan Seans Ücreti: ${psychologist.defaultSessionPrice} ₺`);
    console.log(`\n💵 KAZANÇLAR:`);
    console.log(`   Toplam Seans: ${earnings.length}`);
    console.log(`   Toplam Kazanç: ${totalEarnings.toFixed(0)} ₺`);
    console.log(`   Ödenen: ${paidEarnings.toFixed(0)} ₺`);
    console.log(`   Bekleyen: ${pendingEarnings.toFixed(0)} ₺`);
    console.log(`\n📝 NOTLAR:`);
    console.log(`   Seans Notları: ${notes.filter(n => n.type === 'session_note').length}`);
    console.log(`   Planlama Notları: ${notes.filter(n => n.type === 'planning_note').length}`);
    console.log(`   Özel Notlar: ${notes.filter(n => n.type === 'private_note').length}`);

    console.log('\n✅ Psikolog modülü seed işlemi tamamlandı!');
    console.log('\n🔐 GİRİŞ BİLGİLERİ:');
    console.log('   Email: psikolog@klinik.com');
    console.log('   Şifre: 123456');
    console.log('   Panel: /psychologist-panel');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error);
    process.exit(1);
  }
};

// Script çalıştır
seedPsychologistData();
