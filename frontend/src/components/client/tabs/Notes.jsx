import React, { useState, useEffect } from 'react';
import { getClientNotes, createNote, updateNote, deleteNote } from '../../../services/clientNoteService';

const Notes = ({ clientId, userRole }) => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [formData, setFormData] = useState({
    content: '',
    type: 'general'
  });

  useEffect(() => {
    loadNotes();
  }, [clientId]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const data = await getClientNotes(clientId);
      setNotes(data.notes);
    } catch (error) {
      console.error('Not yükleme hatası:', error);
      alert('Notlar yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingNote) {
        await updateNote(editingNote._id, formData.content);
        alert('Not başarıyla güncellendi');
        setEditingNote(null);
      } else {
        await createNote({
          clientId,
          ...formData
        });
        alert('Not başarıyla eklendi');
        setShowAddForm(false);
      }
      setFormData({ content: '', type: 'general' });
      loadNotes();
    } catch (error) {
      console.error('Not kaydetme hatası:', error);
      alert(error.response?.data?.message || 'Not kaydedilemedi');
    }
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm('Bu notu silmek istediğinizden emin misiniz?')) {
      return;
    }
    try {
      await deleteNote(noteId);
      alert('Not başarıyla silindi');
      loadNotes();
    } catch (error) {
      console.error('Not silme hatası:', error);
      alert(error.response?.data?.message || 'Not silinemedi');
    }
  };

  const handleEdit = (note) => {
    setEditingNote(note);
    setFormData({ content: note.content, type: note.type });
    setShowAddForm(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const cancelEdit = () => {
    setEditingNote(null);
    setFormData({ content: '', type: 'general' });
  };

  if (loading) {
    return <div className="loading">Yükleniyor...</div>;
  }

  return (
    <div className="tab-content-wrapper">
      <div className="tab-header">
        <h2>Notlar</h2>
        {!showAddForm && !editingNote && (
          <button 
            onClick={() => setShowAddForm(true)} 
            className="btn-primary"
          >
            + Yeni Not
          </button>
        )}
      </div>

      {(showAddForm || editingNote) && (
        <div className="add-note-form">
          <h3>{editingNote ? 'Notu Düzenle' : 'Yeni Not'}</h3>
          <form onSubmit={handleSubmit}>
            {!editingNote && userRole === 'yonetici' && (
              <div className="form-group">
                <label>Not Tipi</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  required
                >
                  <option value="general">Genel Not (Herkes Görebilir)</option>
                  <option value="admin_only">Gizli Not (Sadece Yönetici)</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Not İçeriği *</label>
              <textarea
                name="content"
                value={formData.content}
                onChange={handleChange}
                required
                rows="6"
                placeholder="Not içeriğini buraya yazın..."
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary">
                {editingNote ? 'Güncelle' : 'Ekle'}
              </button>
              <button 
                type="button" 
                onClick={() => {
                  setShowAddForm(false);
                  cancelEdit();
                }} 
                className="btn-secondary"
              >
                İptal
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="notes-list">
        {notes.length === 0 ? (
          <div className="empty-state">Henüz not bulunmuyor</div>
        ) : (
          notes.map(note => (
            <div key={note._id} className={`note-card ${note.type}`}>
              <div className="note-header">
                <div className="note-author">
                  <span className="author-icon">
                    {note.type === 'admin_only' ? '🔒' : '📝'}
                  </span>
                  <div className="author-info">
                    <div className="author-name">
                      {note.createdBy?.firstName} {note.createdBy?.lastName}
                    </div>
                    <div className="author-role">
                      {getRoleLabel(note.createdBy?.role)}
                      {note.type === 'admin_only' && (
                        <span className="admin-only-badge">Gizli Not</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="note-date">
                  {new Date(note.createdAt).toLocaleString('tr-TR')}
                </div>
              </div>

              <div className="note-content">
                {note.content}
              </div>

              {note.updatedBy && (
                <div className="note-footer">
                  <span className="updated-info">
                    Son güncelleme: {note.updatedBy?.firstName} {note.updatedBy?.lastName} - {new Date(note.updatedAt).toLocaleString('tr-TR')}
                  </span>
                </div>
              )}

              <div className="note-actions">
                <button 
                  onClick={() => handleEdit(note)}
                  className="btn-icon"
                  title="Düzenle"
                >
                  ✏️
                </button>
                <button 
                  onClick={() => handleDelete(note._id)}
                  className="btn-icon"
                  title="Sil"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const getRoleLabel = (role) => {
  const labels = {
    yonetici: 'Yönetici',
    sekreter: 'Sekreter',
    psikolog: 'Psikolog'
  };
  return labels[role] || role;
};

export default Notes;
