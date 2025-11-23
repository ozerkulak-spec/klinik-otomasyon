const mongoose = require('mongoose');
require('dotenv').config();

const Expense = require('./src/models/Expense');
const User = require('./src/models/User');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB bağlantısı başarılı');
  } catch (error) {
    console.error('❌ MongoDB bağlantı hatası:', error);
    process.exit(1);
  }
};

const seedExpenses = async () => {
  try {
    await connectDB();

    // Kullanıcıları bul (yönetici ve sekreter)
    const manager = await User.findOne({ role: 'yonetici' });
    const secretary = await User.findOne({ role: 'sekreter' });

    if (!manager || !secretary) {
      console.error('❌ Yönetici veya sekreter bulunamadı');
      process.exit(1);
    }

    console.log('📋 Mevcut giderler siliniyor...');
    await Expense.deleteMany({});

    console.log('📝 Yeni giderler oluşturuluyor...');

    const now = new Date();
    const expenses = [];

    // Son 3 ay için giderler oluştur
    for (let monthOffset = 0; monthOffset < 3; monthOffset++) {
      const month = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);

      // Maaş giderleri (her ay, gizli)
      expenses.push({
        type: 'secret',
        category: 'salary',
        amount: 35000,
        description: 'Psikolog maaşları - ' + month.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 5),
        paymentMethod: 'bank_transfer',
        createdBy: manager._id,
        isApproved: true,
        approvedBy: manager._id,
        approvalDate: new Date(month.getFullYear(), month.getMonth(), 5),
        receiptNumber: `MAA-${month.getMonth() + 1}-${month.getFullYear()}`
      });

      expenses.push({
        type: 'secret',
        category: 'salary',
        amount: 12000,
        description: 'Sekreter maaşı - ' + month.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 5),
        paymentMethod: 'bank_transfer',
        createdBy: manager._id,
        isApproved: true,
        approvedBy: manager._id,
        approvalDate: new Date(month.getFullYear(), month.getMonth(), 5),
        receiptNumber: `SEK-${month.getMonth() + 1}-${month.getFullYear()}`
      });

      // Kira (her ay, genel)
      expenses.push({
        type: 'general',
        category: 'rent',
        amount: 25000,
        description: 'Klinik kira ödemesi - ' + month.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 1),
        paymentMethod: 'bank_transfer',
        createdBy: secretary._id,
        receiptNumber: `KIRA-${month.getMonth() + 1}-${month.getFullYear()}`
      });

      // Faturalar (her ay, genel)
      expenses.push({
        type: 'general',
        category: 'utilities',
        amount: 1200 + Math.floor(Math.random() * 500),
        description: 'Elektrik faturası',
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 10),
        paymentMethod: 'bank_transfer',
        createdBy: secretary._id
      });

      expenses.push({
        type: 'general',
        category: 'utilities',
        amount: 800 + Math.floor(Math.random() * 300),
        description: 'Su faturası',
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 12),
        paymentMethod: 'bank_transfer',
        createdBy: secretary._id
      });

      expenses.push({
        type: 'general',
        category: 'utilities',
        amount: 1500 + Math.floor(Math.random() * 400),
        description: 'İnternet ve telefon faturası',
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 8),
        paymentMethod: 'bank_transfer',
        createdBy: secretary._id
      });

      // Malzeme giderleri (genel)
      expenses.push({
        type: 'general',
        category: 'supplies',
        amount: 800 + Math.floor(Math.random() * 500),
        description: 'Ofis malzemeleri ve kırtasiye',
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 15),
        paymentMethod: 'credit_card',
        createdBy: secretary._id,
        receiptNumber: `MAL-${Math.floor(Math.random() * 1000)}`
      });

      expenses.push({
        type: 'general',
        category: 'supplies',
        amount: 600 + Math.floor(Math.random() * 400),
        description: 'Temizlik malzemeleri',
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 20),
        paymentMethod: 'cash',
        createdBy: secretary._id
      });

      // Bakım (genel)
      if (monthOffset === 1) {
        expenses.push({
          type: 'general',
          category: 'maintenance',
          amount: 3500,
          description: 'Klima bakım ve servisi (4 oda)',
          expenseDate: new Date(month.getFullYear(), month.getMonth(), 18),
          paymentMethod: 'bank_transfer',
          createdBy: secretary._id,
          receiptNumber: 'BAKIM-2024-001'
        });
      }

      // Pazarlama (genel)
      if (monthOffset === 0 || monthOffset === 2) {
        expenses.push({
          type: 'general',
          category: 'marketing',
          amount: 4000 + Math.floor(Math.random() * 2000),
          description: 'Google Ads ve sosyal medya reklamları',
          expenseDate: new Date(month.getFullYear(), month.getMonth(), 5),
          paymentMethod: 'credit_card',
          createdBy: manager._id,
          receiptNumber: `REKLAM-${month.getMonth() + 1}-${month.getFullYear()}`
        });
      }

      // Vergi (gizli)
      if (monthOffset === 2) {
        expenses.push({
          type: 'secret',
          category: 'tax',
          amount: 8500,
          description: 'Kurumlar vergisi ödeme',
          expenseDate: new Date(month.getFullYear(), month.getMonth(), 25),
          paymentMethod: 'bank_transfer',
          createdBy: manager._id,
          isApproved: true,
          approvedBy: manager._id,
          approvalDate: new Date(month.getFullYear(), month.getMonth(), 25),
          receiptNumber: 'VRG-2024-Q1'
        });
      }

      // Sigorta (genel)
      if (monthOffset === 2) {
        expenses.push({
          type: 'general',
          category: 'insurance',
          amount: 5000,
          description: 'Klinik işyeri sigortası yıllık prim',
          expenseDate: new Date(month.getFullYear(), month.getMonth(), 3),
          paymentMethod: 'bank_transfer',
          createdBy: manager._id,
          receiptNumber: 'SGR-2024-YILLIK'
        });
      }

      // Danışmanlık (gizli, bazı aylar)
      if (monthOffset === 1) {
        expenses.push({
          type: 'secret',
          category: 'consulting',
          amount: 12000,
          description: 'Mali danışmanlık hizmeti',
          expenseDate: new Date(month.getFullYear(), month.getMonth(), 22),
          paymentMethod: 'bank_transfer',
          createdBy: manager._id,
          isApproved: true,
          approvedBy: manager._id,
          approvalDate: new Date(month.getFullYear(), month.getMonth(), 22),
          receiptNumber: 'DNSM-2024-002'
        });
      }

      // Diğer giderler
      expenses.push({
        type: 'general',
        category: 'other',
        amount: 500 + Math.floor(Math.random() * 1000),
        description: 'Çay, kahve ve ikram malzemeleri',
        expenseDate: new Date(month.getFullYear(), month.getMonth(), 12),
        paymentMethod: 'cash',
        createdBy: secretary._id
      });
    }

    // Bu ay için onay bekleyen gizli gider
    expenses.push({
      type: 'secret',
      category: 'consulting',
      amount: 15000,
      description: 'Kurumsal danışmanlık hizmeti - Yeni organizasyon yapısı',
      expenseDate: new Date(),
      paymentMethod: 'bank_transfer',
      createdBy: manager._id,
      isApproved: false
    });

    expenses.push({
      type: 'secret',
      category: 'salary',
      amount: 8000,
      description: 'Ek ödeme - Performans primi',
      expenseDate: new Date(),
      paymentMethod: 'bank_transfer',
      createdBy: manager._id,
      isApproved: false
    });

    // Giderleri kaydet
    const createdExpenses = await Expense.insertMany(expenses);

    console.log(`✅ ${createdExpenses.length} gider başarıyla oluşturuldu`);

    // İstatistikler
    const totalGeneral = createdExpenses
      .filter(e => e.type === 'general')
      .reduce((sum, e) => sum + e.amount, 0);

    const totalSecret = createdExpenses
      .filter(e => e.type === 'secret')
      .reduce((sum, e) => sum + e.amount, 0);

    const pending = createdExpenses.filter(e => e.type === 'secret' && !e.isApproved).length;

    console.log('\n📊 İstatistikler:');
    console.log(`  - Toplam Genel Giderler: ${totalGeneral.toLocaleString('tr-TR')} TL`);
    console.log(`  - Toplam Gizli Giderler: ${totalSecret.toLocaleString('tr-TR')} TL`);
    console.log(`  - Genel Gider Sayısı: ${createdExpenses.filter(e => e.type === 'general').length}`);
    console.log(`  - Gizli Gider Sayısı: ${createdExpenses.filter(e => e.type === 'secret').length}`);
    console.log(`  - Onay Bekleyen Gider: ${pending}`);
    console.log(`  - Grand Total: ${(totalGeneral + totalSecret).toLocaleString('tr-TR')} TL`);

    console.log('\n✅ Seed işlemi tamamlandı!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed işlemi başarısız:', error);
    process.exit(1);
  }
};

seedExpenses();
