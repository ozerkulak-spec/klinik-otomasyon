// Veritabanına test verisi ekleme scripti - Modül 2
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');
const Room = require('./src/models/Room');
const WorkingHours = require('./src/models/WorkingHours');
const SpecialDay = require('./src/models/SpecialDay');

const seedModule2 = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB bağlantısı başarılı\n');

    // 1. Odaları oluştur
    console.log('📦 Odalar oluşturuluyor...');
    await Room.deleteMany({});
    
    const rooms = await Room.insertMany([
      {
        name: 'Beyaz Oda',
        color: 'Beyaz',
        colorCode: '#FFFFFF',
        description: 'Geniş ve aydınlık terapi odası'
      },
      {
        name: 'Yeşil Oda',
        color: 'Yeşil',
        colorCode: '#4CAF50',
        description: 'Doğa temalı sakin oda'
      },
      {
        name: 'Mavi Oda',
        color: 'Mavi',
        colorCode: '#2196F3',
        description: 'Huzur verici mavi tonlu oda'
      },
      {
        name: 'Turuncu Oda',
        color: 'Turuncu',
        colorCode: '#FF9800',
        description: 'Enerji dolu sıcak oda'
      }
    ]);
    console.log(`   ✓ ${rooms.length} oda oluşturuldu\n`);

    // 2. Psikologları bul
    const psychologists = await User.find({ role: 'psikolog' });
    
    if (psychologists.length === 0) {
      console.log('⚠️  Psikolog bulunamadı. Önce seed.js scriptini çalıştırın!');
      process.exit(1);
    }

    console.log(`👨‍⚕️ ${psychologists.length} psikolog bulundu\n`);

    // 3. Çalışma saatlerini oluştur
    console.log('📅 Çalışma saatleri oluşturuluyor...');
    await WorkingHours.deleteMany({});
    
    const psychologist = psychologists[0]; // İlk psikoloğu kullan
    
    const workingHours = await WorkingHours.create({
      psychologist: psychologist._id,
      weeklySchedule: [
        {
          dayOfWeek: 1, // Pazartesi
          timeSlots: [
            { startTime: '09:00', endTime: '13:00' },
            { startTime: '14:00', endTime: '18:00' }
          ]
        },
        {
          dayOfWeek: 2, // Salı
          timeSlots: [
            { startTime: '09:00', endTime: '13:00' },
            { startTime: '14:00', endTime: '18:00' }
          ]
        },
        {
          dayOfWeek: 3, // Çarşamba
          timeSlots: [
            { startTime: '10:00', endTime: '14:00' },
            { startTime: '15:00', endTime: '19:00' }
          ]
        },
        {
          dayOfWeek: 4, // Perşembe
          timeSlots: [
            { startTime: '09:00', endTime: '13:00' },
            { startTime: '14:00', endTime: '18:00' }
          ]
        },
        {
          dayOfWeek: 5, // Cuma
          timeSlots: [
            { startTime: '09:00', endTime: '12:00' },
            { startTime: '13:00', endTime: '16:00' }
          ]
        }
      ],
      authorizedRooms: [rooms[0]._id, rooms[1]._id, rooms[2]._id], // Beyaz, Yeşil, Mavi
      defaultSessionDuration: 50
    });
    console.log(`   ✓ ${psychologist.name} için çalışma saatleri tanımlandı`);
    console.log(`   ✓ Yetkili odalar: Beyaz, Yeşil, Mavi\n`);

    // 4. Özel gün örneği
    console.log('🗓️  Özel gün örneği oluşturuluyor...');
    await SpecialDay.deleteMany({});
    
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    await SpecialDay.create({
      psychologist: psychologist._id,
      date: tomorrow,
      type: 'custom',
      customTimeSlots: [
        { startTime: '10:00', endTime: '12:00' }
      ],
      reason: 'Yarım gün çalışma - öğleden sonra toplantı'
    });
    console.log('   ✓ Yarın için özel çalışma saati tanımlandı (10:00-12:00)\n');

    console.log('═══════════════════════════════════════');
    console.log('✅ Modül 2 test verileri başarıyla oluşturuldu!');
    console.log('═══════════════════════════════════════\n');
    
    console.log('📊 Özet:');
    console.log(`   - ${rooms.length} oda (Beyaz, Yeşil, Mavi, Turuncu)`);
    console.log(`   - ${psychologists.length} psikolog için çalışma saatleri`);
    console.log(`   - 1 özel gün örneği\n`);
    
    console.log('🧪 Test için API endpoint\'leri:');
    console.log('   GET  /api/rooms');
    console.log('   GET  /api/working-hours');
    console.log('   GET  /api/availability/rooms?date=2025-11-25');
    console.log('   POST /api/appointments\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error);
    process.exit(1);
  }
};

seedModule2();
