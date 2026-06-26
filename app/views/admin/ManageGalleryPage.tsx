import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function ManageGalleryPage() {
  const [galleries, setGalleries] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('list'); // 'list', 'create', 'edit'
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedGalleryId, setSelectedGalleryId] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    event_id: '',
  });
  const [galleryImages, setGalleryImages] = useState(Array.from({ length: 4 }, () => ({ image_path: '', caption: '' })));

  const [formErrors, setFormErrors] = useState<any>({});
  const [formLoading, setFormLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);
  const [uploadStates, setUploadStates] = useState<any>({});

  const handleGalleryImageUpload = async (index, file) => {
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUploadStates(prev => ({
        ...prev,
        [index]: { loading: false, error: 'File max 10MB.' }
      }));
      return;
    }

    setUploadStates(prev => ({
      ...prev,
      [index]: { loading: true, error: null }
    }));

    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const response = await api.post('/admin/upload', formDataUpload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      handleImageFieldChange(index, 'image_path', response.data.file_url);
      setUploadStates(prev => ({
        ...prev,
        [index]: { loading: false, error: null }
      }));
    } catch (err) {
      console.error('Error uploading gallery file:', err);
      setUploadStates(prev => ({
        ...prev,
        [index]: { loading: false, error: 'Gagal upload.' }
      }));
    }
  };

  // Fetch galleries & events
  const fetchData = async () => {
    setLoading(true);
    try {
      const galleriesRes = await api.get('/galleries');
      setGalleries(galleriesRes.data.data);

      const eventsRes = await api.get('/events');
      setEvents(eventsRes.data.data);
    } catch (error) {
      console.error('Error fetching admin gallery data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenCreateModal = () => {
    setIsEditMode(false);
    setSelectedGalleryId(null);
    setFormData({
      title: '',
      event_id: '',
    });
    setGalleryImages(Array.from({ length: 4 }, () => ({ image_path: '', caption: '' })));
    setFormErrors({});
    setView('create');
  };

  const handleOpenEditModal = (gallery) => {
    setIsEditMode(true);
    setSelectedGalleryId(gallery.id);
    setFormData({
      title: gallery.title,
      event_id: gallery.event_id || '',
    });
    // Load existing images if available
    const imgs = gallery.images && gallery.images.length > 0 
      ? gallery.images.map(img => ({ image_path: img.image_path, caption: img.caption || '' }))
      : [{ image_path: '', caption: '' }];
    
    setGalleryImages(imgs);
    setFormErrors({});
    setView('edit');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Dynamic gallery image field handlers
  const handleImageFieldChange = (index, field, value) => {
    setGalleryImages(prev => prev.map((img, i) => {
      if (i === index) {
        return { ...img, [field]: value };
      }
      return img;
    }));
  };

  const handleAddImageField = () => {
    setGalleryImages(prev => [...prev, { image_path: '', caption: '' }]);
  };

  const handleRemoveImageField = (index) => {
    if (galleryImages.length === 1) {
      // Just clear the first item instead of deleting it
      setGalleryImages([{ image_path: '', caption: '' }]);
      return;
    }
    setGalleryImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleDeleteGallery = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus seluruh galeri ini secara permanen?')) return;

    try {
      const response = await api.delete(`/admin/galleries/${id}`);
      setGalleries(prev => prev.filter(g => g.id !== id));
      setAlertMsg({ type: 'success', text: response.data.message || 'Galeri berhasil dihapus.' });
      playSuccessSound();
      setTimeout(() => setAlertMsg(null), 4000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menghapus galeri.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormErrors({});

    // Filter out images with empty paths
    const filteredImages = galleryImages.filter(img => img.image_path && img.image_path.trim() !== '');

    if (filteredImages.length < 4) {
      setFormErrors({ images: 'Galeri kegiatan wajib mengunggah minimal 4 gambar.' });
      setFormLoading(false);
      return;
    }

    const payload = {
      title: formData.title,
      event_id: formData.event_id ? parseInt(formData.event_id, 10) : null,
      images: filteredImages
    };

    try {
      let response;
      if (isEditMode) {
        response = await api.put(`/admin/galleries/${selectedGalleryId}`, payload);
      } else {
        response = await api.post('/admin/galleries', payload);
      }

      setView('list');
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      fetchData();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      if (error.response && error.response.status === 400) {
        setFormErrors(error.response.data.errors || {});
      } else {
        setAlertMsg({ type: 'error', text: 'Terjadi kesalahan pada server saat memproses data.' });
      }
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      
      {/* Tampilan Daftar Galeri */}
      {view === 'list' ? (
        <div className="space-y-6">
          {/* Sleek Typography Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Kelola Galeri Dokumentasi</h1>
              <p className="text-xs text-gray-500 mt-1">
                Kelola album foto dokumentasi kegiatan, seminar, kunjungan industri, dan perhelatan mahasiswa Teknik Logistik.
              </p>
            </div>
            <button
              onClick={handleOpenCreateModal}
              className="px-5 py-2.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-all duration-200 cursor-pointer border-0"
            >
              <i className="bi bi-plus-lg mr-1"></i> Buat Galeri Baru
            </button>
          </div>

          {alertMsg && (
            <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-3 animate-fade-in ${
              alertMsg.type === 'success' 
                ? 'bg-mint-green/20 text-forest-green border-sage-green/30' 
                : 'bg-soft-red/10 text-soft-red border-soft-red/20'
            }`}>
              <span>{alertMsg.text}</span>
            </div>
          )}

          {/* Table List of Galleries */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-xs text-gray-400 animate-pulse">Memuat data galeri...</div>
              ) : galleries.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-400">
                  Belum ada galeri terdaftar. Buat galeri baru dengan tombol di atas.
                </div>
              ) : (
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-50 text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                      <th className="px-6 py-4 text-left">Judul Album</th>
                      <th className="px-6 py-4 text-left">Agenda Event</th>
                      <th className="px-6 py-4 text-left">Jumlah Foto</th>
                      <th className="px-6 py-4 text-left">Tanggal Dibuat</th>
                      <th className="px-6 py-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {galleries.map((gal) => (
                      <tr key={gal.id} className="hover:bg-cream/10 transition-colors">
                        <td className="px-6 py-4 font-bold text-forest-green">
                          {gal.title}
                        </td>
                        <td className="px-6 py-4 text-xs">
                          {gal.event?.title ? (
                            <span className="font-semibold text-gray-700">{gal.event.title}</span>
                          ) : (
                            <span className="text-gray-400 italic">Umum (Tidak terikat agenda)</span>
                          )}
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-forest-green">
                          {gal.images ? gal.images.length : 0} foto
                        </td>
                        <td className="px-6 py-4 text-gray-400 font-medium">
                          {new Date(gal.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenEditModal(gal)}
                              className="px-3 py-1.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-lg transition-all border-0 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteGallery(gal.id)}
                              className="px-3 py-1.5 bg-transparent hover:bg-soft-red/10 text-slate-500 hover:text-soft-red font-bold text-xs rounded-lg transition-all border border-gray-200 hover:border-soft-red/20 cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Tampilan Form Add / Edit */
        <div className="space-y-6 animate-fade-in">
          
          {/* Form Header with Back Action */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
            <div>
              <button 
                onClick={() => setView('list')}
                className="text-xs font-bold text-gray-400 hover:text-sage-green flex items-center gap-1.5 transition-colors cursor-pointer border-0 bg-transparent p-0"
              >
                ← Kembali ke Daftar
              </button>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green mt-2">
                {view === 'create' ? 'Buat Galeri Baru' : 'Edit Galeri Dokumentasi'}
              </h1>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Judul Galeri */}
                <div className="md:col-span-8">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Judul Galeri / Album</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    placeholder="Masukkan nama album dokumentasi..."
                    className={`w-full px-3.5 py-2.5 bg-light-gray/20 border ${formErrors.title ? 'border-soft-red focus:border-soft-red' : 'border-gray-200 focus:border-forest-green'} focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all`}
                  />
                </div>

                {/* Event Asosiasi */}
                <div className="md:col-span-4">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Hubungkan ke Event</label>
                  <select
                    name="event_id"
                    value={formData.event_id}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-forest-green rounded-xl text-xs outline-none transition-all cursor-pointer text-gray-700"
                  >
                    <option value="">-- Tidak Terikat Agenda Event --</option>
                    {events.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </div>

                {/* Sub-Form Kelola Foto List */}
                <div className="md:col-span-12 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <label className="text-xs text-forest-green font-montserrat font-bold uppercase tracking-wider">Daftar Foto Dokumentasi (Min. 4 Foto)</label>
                    <button
                      type="button"
                      onClick={handleAddImageField}
                      className="px-3.5 py-1.5 bg-mint-green text-forest-green hover:bg-forest-green hover:text-white font-bold text-xs rounded-xl shadow-sm transition-all duration-200 cursor-pointer flex items-center gap-1 border-0"
                    >
                      <i className="bi bi-image-fill"></i> Tambah Foto
                    </button>
                  </div>

                  {formErrors.images && (
                    <div className="p-4 bg-soft-red/10 border-l-4 border-soft-red text-soft-red text-xs rounded-xl font-medium animate-fade-in">
                      {formErrors.images}
                    </div>
                  )}

                  <div className="space-y-4 max-h-[380px] overflow-y-auto pr-2">
                    {galleryImages.map((img, index) => (
                      <div key={index} className="flex flex-col sm:flex-row items-start gap-4 p-4 border border-gray-150 rounded-2xl bg-gray-50/50 relative group">
                        
                        {/* Preview Mini */}
                        <div className="w-20 h-20 rounded-xl border border-gray-200 overflow-hidden bg-gray-100 flex-shrink-0 flex items-center justify-center shadow-sm">
                          {img.image_path ? (
                            <img src={img.image_path} alt="Preview" className="w-full h-full object-cover" />
                          ) : (
                            <i className="bi bi-image text-gray-300 text-3xl"></i>
                          )}
                        </div>

                        {/* Input Path & Caption */}
                        <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-3 w-full text-xs">
                          <div>
                            <label className="text-[9.5px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Pilih File Gambar (Max 10MB)</label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleGalleryImageUpload(index, e.target.files[0])}
                              className="block w-full text-[11px] text-gray-500 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-mint-green file:text-forest-green hover:file:bg-mint-green/80 cursor-pointer"
                            />
                            {uploadStates[index]?.loading && <p className="text-[9px] text-sage-green animate-pulse">Mengunggah...</p>}
                            {uploadStates[index]?.error && <p className="text-[9px] text-soft-red">{uploadStates[index].error}</p>}
                          </div>
                          <div>
                            <label className="text-[9.5px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Keterangan Foto (Caption)</label>
                            <input
                              type="text"
                              value={img.caption}
                              onChange={(e) => handleImageFieldChange(index, 'caption', e.target.value)}
                              placeholder="Keterangan singkat momen..."
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-forest-green rounded-lg text-xs outline-none transition-all"
                            />
                          </div>
                        </div>

                        {/* Remove Image Button */}
                        <button
                          type="button"
                          onClick={() => handleRemoveImageField(index)}
                          className="p-2 bg-transparent hover:bg-soft-red/10 text-slate-400 hover:text-soft-red rounded-xl transition-all duration-200 cursor-pointer self-center border border-gray-200 hover:border-soft-red/20"
                          title="Hapus baris foto ini"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="px-5 py-2.5 border border-gray-250 text-gray-500 font-bold text-xs rounded-xl hover:bg-light-gray/40 transition-colors cursor-pointer bg-transparent"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-5 py-2.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1.5 border-0"
                >
                  {formLoading && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  )}
                  <span>Simpan Galeri</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
