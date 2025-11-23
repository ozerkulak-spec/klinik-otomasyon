import React, { useState, useEffect } from 'react';
import { addSessionNote, getMyNotes, updateSessionNote, deleteSessionNote } from '../../../services/psychologistService';

const NotesTab = () => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [typeFilter, setTypeFilter] = useState('all');
  const [formData, setFormData] = useState({
    content: '',
    type: 'session_note',
    clientId: '',
    appointmentId: ''
  });

  useEffect(() => {
    loadNotes();
  }, [typeFilter]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const params = typeFilter !== 'all' ? { type: typeFilter } : {};
      const data = await getMyNotes(params);
      setNotes(data.notes);
    } catch (error) {
      console.error('Not yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingNote) {
        await updateSessionNote(editingNote._id, { content: formData.content });
      } else {
        await addSessionNote(formData);
      }
      
      setFormData({ content: '', type: 'session_note', clientId: '', appointmentId: '' });
      setShowAddForm(false);
      setEditingNote(null);
      loadNotes();
    } catch (error) {
      console.error('Not kaydetme hatası:', error);
      alert('Not kaydedilemedi: ' + error.message);
    }
  };

  const handleEdit = (note) => {
    setEditingNote(note);
    setFormData({ content: note.content, type: note.type });
    setShowAddForm(true);
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm('Bu notu silmek istediğinizden emin misiniz?')) return;
    
    try {
      await deleteSessionNote(noteId);
      loadNotes();
    } catch (error) {
      console.error('Not silme hatası:', error);
      alert('Not silinemedi: ' + error.message);
    }
  };

  const cancelForm = () => {
    setShowAddForm(false);
    setEditingNote(null);
    setFormData({ content: '', type: 'session_note', clientId: '', appointmentId: '' });
  };

  const getNoteTypeLabel = (type) => {
    const labels = {
      session_note: '📝 Seans Notu',
      planning_note: '📋 Planlama Notu',
      private_note: '🔒 Özel Not'
    };
    return labels[type] || type;
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="notes-tab">
      <div className="tab-header">
        <h2>Notlarım</h2>
        <div className="header-actions">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tüm Notlar</option>
            <option value="session_note">Seans Notları</option>
            <option value="planning_note">Planlama Notları</option>
            <option value="private_note">Özel Notlar</option>
          </select>
          
          <button
            className="add-note-btn"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            {showAddForm ? '❌ İptal' : '➕ Yeni Not'}
          </button>
        </div>
      </div>

      {/* Not Ekleme/Düzenleme Formu */}
      {showAddForm && (
        <div className="note-form-card">
          <h3>{editingNote ? 'Notu Düzenle' : 'Yeni Not Ekle'}</h3>
          <form onSubmit={handleSubmit}>
            {!editingNote && (
              <div className="form-group">
                <label>Not Tipi</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  required
                >
                  <option value="session_note">Seans Notu</option>
                  <option value="planning_note">Planlama Notu</option>
                  <option value="private_note">Özel Not</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Not İçeriği</label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows="6"
                placeholder="Notunuzu buraya yazın..."
                required
              />
            </div>

            <div className="form-actions">
              <button type="button" className="btn-cancel" onClick={cancelForm}>
                İptal
              </button>
              <button type="submit" className="btn-save">
                {editingNote ? 'Güncelle' : 'Kaydet'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Notlar Listesi */}
      <div className="notes-list">
        {notes.length === 0 ? (
          <div className="empty-state">
            {typeFilter !== 'all' 
              ? 'Bu tipte not bulunamadı' 
              : 'Henüz not eklemediniz'}
          </div>
        ) : (
          notes.map(note => (
            <div key={note._id} className="note-card">
              <div className="note-header">
                <div className="note-type-badge">
                  {getNoteTypeLabel(note.type)}
                </div>
                <div className="note-date">
                  📅 {new Date(note.createdAt).toLocaleDateString('tr-TR')} 
                  {' '}
                  {new Date(note.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              {(note.client || note.appointment) && (
                <div className="note-context">
                  {note.client && (
                    <span className="context-item">
                      👤 {note.client.firstName} {note.client.lastName}
                    </span>
                  )}
                  {note.sessionDate && (
                    <span className="context-item">
                      📅 {new Date(note.sessionDate).toLocaleDateString('tr-TR')}
                    </span>
                  )}
                </div>
              )}

              <div className="note-content">
                {note.content}
              </div>

              <div className="note-actions">
                <button className="btn-edit" onClick={() => handleEdit(note)}>
                  ✏️ Düzenle
                </button>
                <button className="btn-delete" onClick={() => handleDelete(note._id)}>
                  🗑️ Sil
                </button>
              </div>

              {note.updatedAt !== note.createdAt && (
                <div className="note-footer">
                  <small>
                    Son güncelleme: {new Date(note.updatedAt).toLocaleDateString('tr-TR')} 
                    {' '}
                    {new Date(note.updatedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </small>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotesTab;
