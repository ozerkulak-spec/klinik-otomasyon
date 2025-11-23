// Modül 3 test verileri - Danışan yönetimi
require('dotenv').config();
const mongoose = require('mongoose');
const Client = require('./src/models/Client');

const testClients = [
  {
    firstName: 'Ahmet',
    lastName: 'Yılmaz',
    email: 'ahmet.yilmaz@example.com',
    phone: '05551112233',
    dateOfBirth: new Date('1990-05-15'),
    gender: 'male',
    address: {
      street: 'Atatürk Caddesi No:123',
      city: 'İstanbul',
      district: 'Kadıköy',
      postalCode: '34710'
    },
    emergencyContact: {
      name: 'Ayşe Yılmaz',
      phone: '05552223344',
      relationship: 'Eş'
    },
    kvkkConsent: {
      given: true,
      date: new Date(),
      ipAddress: '127.0.0.1'
    },
    marketingConsent: {
      given: true,
      date: new Date()
    },
    notes: 'İlk görüşme notları buraya',
    status: 'active',
    isActive: true
  },
  {
    firstName: 'Zeynep',
    lastName: 'Kaya',
    email: 'zeynep.kaya@example.com',
    phone: '05553334455',
    dateOfBirth: new Date('1985-08-20'),
    gender: 'female',
    address: {
      street: 'İstiklal Sokak No:45',
      city: 'İstanbul',
      district: 'Beşiktaş',
      postalCode: '34340'
    },
    kvkkConsent: {
      given: true,
      date: new Date(),
      ipAddress: '127.0.0.1'
    },
    status: 'active',
    isActive: true
  },
  {
    firstName: 'Mehmet',
    lastName: 'Demir',
    email: 'mehmet.demir@example.com',
    phone: '05554445566',
    dateOfBirth: new Date('1995-03-10'),
    gender: 'male',
    kvkkConsent: {
      given: true,
      date: new Date(),
      ipAddress: '127.0.0.1'
    },
    status: 'active',
    isActive: true
  }
];

const seedModule3 = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB bağlantısı başarılı\n');

    // Eski danışanları sil
    await Client.deleteMany({});
    console.log('📦 Danışanlar temizlendi\n');

    // Yeni danışanları ekle
    console.log('👥 Danışanlar oluşturuluyor...');
    for (const clientData of testClients) {
      const client = await Client.create(clientData);
      console.log(`   ✓ ${client.fullName} - ${client.phone}`);
    }

    console.log('\n═══════════════════════════════════════');
    console.log('✅ Modül 3 test verileri başarıyla oluşturuldu!');
    console.log('═══════════════════════════════════════\n');

    console.log('📊 Özet:');
    console.log('   - 3 test danışanı');
    console.log('   - KVKK onayları verilmiş');
    console.log('   - İletişim bilgileri tam\n');

    console.log('🧪 Test için API endpoint\'leri:');
    console.log('   GET    /api/clients');
    console.log('   POST   /api/clients');
    console.log('   GET    /api/clients/:id');
    console.log('   PUT    /api/clients/:id');
    console.log('   DELETE /api/clients/:id');
    console.log('   GET    /api/clients/:id/stats\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error);
    process.exit(1);
  }
};

seedModule3();
