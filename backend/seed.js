require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');

const users = [
  {
    name: 'Admin Kullanıcı',
    email: 'admin@klinik.com',
    phone: '05551234567',
    password: 'admin123',
    role: 'yonetici',
    isActive: true
  },
  {
    name: 'Sekreter Ayşe',
    email: 'sekreter@klinik.com',
    phone: '05559876543',
    password: 'sekreter123',
    role: 'sekreter',
    isActive: true
  },
  {
    name: 'Mehmet Yılmaz',
    email: 'psikolog@klinik.com',
    phone: '05556667788',
    password: 'psikolog123',
    role: 'psikolog',
    title: 'Dr.',
    specialization: 'Bilişsel Davranışçı Terapi',
    commissionRate: 60,
    isActive: true
  }
];

const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB bağlantısı başarılı');

    await User.deleteMany({});
    console.log('Eski kullanıcılar silindi');

    for (const userData of users) {
      await User.create(userData);
    }
    
    console.log('✅ Test kullanıcıları oluşturuldu:');
    console.log('   Admin: admin@klinik.com / admin123');
    console.log('   Sekreter: sekreter@klinik.com / sekreter123');
    console.log('   Psikolog: psikolog@klinik.com / psikolog123');

    process.exit(0);
  } catch (error) {
    console.error('Hata:', error);
    process.exit(1);
  }
};

seedUsers();
