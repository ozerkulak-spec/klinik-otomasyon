const ClientNote = require('../models/ClientNote');
const Client = require('../models/Client');
const ClientLog = require('../models/ClientLog');

// Not ekle
exports.createNote = async (req, res) => {
  try {
    const { clientId, content, type } = req.body;

    // Danışan kontrolü
    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Yetki kontrolü
    if (req.user.role === 'psikolog' && client.assignedPsychologist?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu danışana not ekleme yetkiniz yok' });
    }

    // admin_only notları sadece yönetici ekleyebilir
    if (type === 'admin_only' && req.user.role !== 'yonetici') {
      return res.status(403).json({ message: 'Gizli not ekleme yetkiniz yok' });
    }

    const note = new ClientNote({
      client: clientId,
      content,
      type: type || 'general',
      createdBy: req.user.id
    });

    await note.save();

    // Log kaydet
    await ClientLog.create({
      client: clientId,
      performedBy: req.user.id,
      action: 'note_added',
      details: {
        noteId: note._id,
        type: note.type
      },
      ipAddress: req.ip
    });

    res.status(201).json({
      message: 'Not başarıyla eklendi',
      note: await note.populate('createdBy', 'firstName lastName')
    });

  } catch (error) {
    console.error('Not ekleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Danışanın notlarını listele
exports.getClientNotes = async (req, res) => {
  try {
    const { clientId } = req.params;

    // Danışan kontrolü
    const client = await Client.findById(clientId);
    if (!client) {
      return res.status(404).json({ message: 'Danışan bulunamadı' });
    }

    // Yetki kontrolü
    if (req.user.role === 'psikolog' && client.assignedPsychologist?.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Bu danışanın notlarını görme yetkiniz yok' });
    }

    // Filtre: Psikolog admin_only göremez
    const filter = { client: clientId, isDeleted: false };
    if (req.user.role !== 'yonetici') {
      filter.type = 'general';
    }

    const notes = await ClientNote.find(filter)
      .populate('createdBy', 'firstName lastName role')
      .populate('updatedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json({ notes });

  } catch (error) {
    console.error('Not listeleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Not güncelle
exports.updateNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    const note = await ClientNote.findById(id);
    if (!note) {
      return res.status(404).json({ message: 'Not bulunamadı' });
    }

    if (note.isDeleted) {
      return res.status(400).json({ message: 'Silinmiş not düzenlenemez' });
    }

    // Yetki kontrolü: Sadece kendi notu veya yönetici düzenleyebilir
    if (note.createdBy.toString() !== req.user.id && req.user.role !== 'yonetici') {
      return res.status(403).json({ message: 'Bu notu düzenleme yetkiniz yok' });
    }

    note.content = content;
    note.updatedBy = req.user.id;
    await note.save();

    // Log kaydet
    await ClientLog.create({
      client: note.client,
      performedBy: req.user.id,
      action: 'note_updated',
      details: {
        noteId: note._id
      },
      ipAddress: req.ip
    });

    res.json({
      message: 'Not başarıyla güncellendi',
      note: await note.populate(['createdBy updatedBy', 'firstName lastName'])
    });

  } catch (error) {
    console.error('Not güncelleme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};

// Not sil (soft delete)
exports.deleteNote = async (req, res) => {
  try {
    const { id } = req.params;

    const note = await ClientNote.findById(id);
    if (!note) {
      return res.status(404).json({ message: 'Not bulunamadı' });
    }

    if (note.isDeleted) {
      return res.status(400).json({ message: 'Not zaten silinmiş' });
    }

    // Yetki kontrolü: Sadece kendi notu veya yönetici silebilir
    if (note.createdBy.toString() !== req.user.id && req.user.role !== 'yonetici') {
      return res.status(403).json({ message: 'Bu notu silme yetkiniz yok' });
    }

    note.isDeleted = true;
    note.deletedAt = Date.now();
    note.deletedBy = req.user.id;
    await note.save();

    // Log kaydet
    await ClientLog.create({
      client: note.client,
      performedBy: req.user.id,
      action: 'note_deleted',
      details: {
        noteId: note._id
      },
      ipAddress: req.ip
    });

    res.json({ message: 'Not başarıyla silindi' });

  } catch (error) {
    console.error('Not silme hatası:', error);
    res.status(500).json({ message: 'Sunucu hatası', error: error.message });
  }
};
