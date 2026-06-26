import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

const CATEGORIES = [
  { value: 'akademik', label: 'Akademik' },
  { value: 'event', label: 'Kegiatan' },
  { value: 'industri', label: 'Industri' },
  { value: 'prestasi', label: 'Prestasi' },
  { value: 'pengumuman', label: 'Pengumuman' },
];

export default function ManageNewsPage() {
  const [newsList, setNewsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('list'); // 'list', 'create', 'edit'
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedNewsId, setSelectedNewsId] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'akademik',
    image_path: '',
    status: 'published',
  });

  const [formErrors, setFormErrors] = useState<any>({});
  const [formLoading, setFormLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran file maksimal 10MB.');
      return;
    }

    setUploadLoading(true);
    setUploadError(null);

    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const response = await api.post('/admin/upload', formDataUpload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setFormData(prev => ({
        ...prev,
        image_path: response.data.file_url,
      }));
      playSuccessSound();
    } catch (err) {
      console.error('Error uploading file:', err);
      setUploadError('Gagal mengunggah gambar. Pastikan file berupa gambar dan di bawah 10MB.');
    } finally {
      setUploadLoading(false);
    }
  };

  // Fetch news
  const fetchNews = async () => {
    setLoading(true);
    try {
      const response = await api.get('/news?limit=100'); // Fetch all/most news for management
      setNewsList(response.data.data);
    } catch (error) {
      console.error('Error fetching news list for admin:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const handleOpenCreateModal = () => {
    setIsEditMode(false);
    setSelectedNewsId(null);
    setFormData({
      title: '',
      content: '',
      category: 'akademik',
      image_path: '',
      status: 'published',
    });
    setFormErrors({});
    setView('create');
  };

  const handleOpenEditModal = (newsItem) => {
    setIsEditMode(true);
    setSelectedNewsId(newsItem.id);
    setFormData({
      title: newsItem.title,
      content: newsItem.content,
      category: newsItem.category,
      image_path: newsItem.image_path || '',
      status: newsItem.status || 'published',
    });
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

  const handleDeleteNews = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus berita ini secara permanen?')) return;

    try {
      const response = await api.delete(`/admin/news/${id}`);
      setNewsList(prev => prev.filter(item => item.id !== id));
      setAlertMsg({ type: 'success', text: response.data.message || 'Berita berhasil dihapus.' });
      playSuccessSound();
      setTimeout(() => setAlertMsg(null), 4000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menghapus berita.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormErrors({});

    try {
      let response;
      if (isEditMode) {
        response = await api.put(`/admin/news/${selectedNewsId}`, formData);
      } else {
        response = await api.post('/admin/news', formData);
      }

      setView('list');
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      fetchNews();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      if (error.response && error.response.status === 400) {
        const errs = error.response.data.errors || {};
        setFormErrors(errs);
      } else {
        setAlertMsg({ type: 'error', text: 'Terjadi kesalahan pada server saat menyimpan data.' });
      }
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      
      {/* Tampilan Daftar Berita */}
      {view === 'list' ? (
        <div className="space-y-6">
          {/* Sleek Typography Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Kelola Berita & Kabar</h1>
              <p className="text-xs text-gray-500 mt-1">
                Buat, perbarui, dan hapus artikel atau kabar berita yang dipublikasikan di halaman depan Teknik Logistik.
              </p>
            </div>
            <button
              onClick={handleOpenCreateModal}
              className="px-5 py-2.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-all duration-200 cursor-pointer border-0"
            >
              <i className="bi bi-plus-lg mr-1"></i> Buat Berita Baru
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

          {/* Table List of News */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-xs text-gray-400 animate-pulse">Memuat data berita...</div>
              ) : newsList.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-400">
                  Belum ada berita terbit. Buat berita baru dengan tombol di atas.
                </div>
              ) : (
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-50 text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                      <th className="px-6 py-4 text-left">Gambar & Judul</th>
                      <th className="px-6 py-4 text-left">Kategori</th>
                      <th className="px-6 py-4 text-left">Tanggal Terbit</th>
                      <th className="px-6 py-4 text-left">Status</th>
                      <th className="px-6 py-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {newsList.map((item) => (
                      <tr key={item.id} className="hover:bg-cream/10 transition-colors">
                        <td className="px-6 py-4 max-w-xs md:max-w-md">
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100 border border-gray-100 shadow-sm">
                              {item.image_path ? (
                                <img src={item.image_path} alt={item.title} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-tr from-forest-green to-sage-green flex items-center justify-center text-[10px] text-white font-bold font-mono">TL</div>
                              )}
                            </div>
                            <div className="truncate">
                              <div className="font-bold text-forest-green truncate text-xs" title={item.title}>{item.title}</div>
                              <div className="text-[10px] text-gray-400 font-semibold mt-0.5">Oleh: {item.author?.name || 'Humas'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-100">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-500 font-mono font-medium">
                          {new Date(item.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            item.status === 'published'
                              ? 'bg-mint-green text-forest-green border border-sage-green/10'
                              : 'bg-amber-50 text-amber-700 border border-amber-200/50'
                          }`}>
                            {item.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenEditModal(item)}
                              className="px-3 py-1.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-lg transition-all border-0 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteNews(item.id)}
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
                {view === 'create' ? 'Buat Berita Baru' : 'Edit Artikel Berita'}
              </h1>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Judul Berita */}
                <div className="md:col-span-12">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Judul Berita</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    placeholder="Masukkan judul artikel..."
                    className={`w-full px-3.5 py-2.5 bg-light-gray/20 border ${formErrors.title ? 'border-soft-red focus:border-soft-red' : 'border-gray-200 focus:border-forest-green'} focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all`}
                  />
                </div>

                {/* Kategori */}
                <div className="md:col-span-4">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Kategori</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-forest-green rounded-xl text-xs outline-none transition-all cursor-pointer"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                {/* Upload Gambar Sampul */}
                <div className="md:col-span-8">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Gambar Sampul Berita</label>
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    {formData.image_path && (
                      <div className="w-24 h-16 rounded-xl border border-gray-200 overflow-hidden bg-gray-50 flex-shrink-0 shadow-sm">
                        <img src={formData.image_path} alt="Cover Preview" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-grow w-full space-y-1">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-mint-green file:text-forest-green hover:file:bg-mint-green/80 cursor-pointer"
                      />
                      {uploadLoading && <p className="text-[10px] text-sage-green animate-pulse">Mengunggah file...</p>}
                      {uploadError && <p className="text-[10px] text-soft-red">{uploadError}</p>}
                    </div>
                  </div>
                </div>

                {/* Konten Berita */}
                <div className="md:col-span-12">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Konten / Isi Artikel</label>
                  <textarea
                    name="content"
                    value={formData.content}
                    onChange={handleInputChange}
                    required
                    rows={10}
                    placeholder="Tulis isi artikel lengkap di sini..."
                    className="w-full px-3.5 py-3 bg-light-gray/20 border border-gray-200 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-2xl text-xs outline-none transition-all resize-y font-sans leading-relaxed"
                  />
                </div>

                {/* Status Publikasi */}
                <div className="md:col-span-4">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Status Publikasi</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-forest-green rounded-xl text-xs outline-none transition-all cursor-pointer"
                  >
                    <option value="published">Langsung Terbitkan (Published)</option>
                    <option value="draft">Simpan Draf (Draft)</option>
                  </select>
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
                  <span>Simpan Berita</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
