import React, { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

const emptyImage = { image_path: '', caption: '' };

const typeLabels: any = {
  project: 'Project',
  research: 'Penelitian',
};

export default function ManagePortfolioPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('list');
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [isManualAuthor, setIsManualAuthor] = useState(false);
  const [formData, setFormData] = useState({
    type: 'project',
    title: '',
    description: '',
    author: '',
    year: '',
    status: 'published',
  });
  const [images, setImages] = useState<any[]>([{ ...emptyImage }]);
  const [formErrors, setFormErrors] = useState<any>({});
  const [formLoading, setFormLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState<any>(null);
  const [uploadStates, setUploadStates] = useState<any>({});

  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/portfolio');
      setItems(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching portfolio:', error);
      setAlertMsg({ type: 'error', text: 'Gagal memuat data portfolio.' });
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/members/search?limit=1000');
      if (response.data && response.data.data) {
        setUsersList(response.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch users list:', err);
    }
  };

  useEffect(() => {
    fetchItems();
    fetchUsers();
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.type === filter);
  }, [filter, items]);

  const resetForm = () => {
    setSelectedId(null);
    setFormData({
      type: 'project',
      title: '',
      description: '',
      author: '',
      year: '',
      status: 'published',
    });
    setImages([{ ...emptyImage }]);
    setFormErrors({});
    setUploadStates({});
  };

  const openCreate = () => {
    resetForm();
    setIsManualAuthor(false);
    setView('create');
  };

  const openEdit = (item) => {
    setSelectedId(item.id);
    const authorName = (item.author && typeof item.author === 'object') ? (item.author.name || '') : (item.author || '');
    setFormData({
      type: item.type || 'project',
      title: item.title || '',
      description: item.description || '',
      author: authorName,
      year: item.year ? String(item.year) : '',
      status: item.status || 'published',
    });
    setImages(item.images?.length ? item.images.map((img) => ({
      image_path: img.image_path,
      caption: img.caption || '',
    })) : [{ ...emptyImage }]);
    setFormErrors({});
    setUploadStates({});
    
    // Auto-detect if author matches any registered user
    const isRegistered = usersList.some((usr) => usr.name === authorName);
    setIsManualAuthor(authorName !== '' && !isRegistered);
    setView('edit');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (index, field, value) => {
    setImages((prev) => prev.map((img, i) => (i === index ? { ...img, [field]: value } : img)));
  };

  const addImage = () => {
    setImages((prev) => [...prev, { ...emptyImage }]);
  };

  const removeImage = (index) => {
    setImages((prev) => {
      if (prev.length === 1) return [{ ...emptyImage }];
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleUpload = async (index, file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setUploadStates((prev) => ({ ...prev, [index]: { loading: false, error: 'File max 10MB.' } }));
      return;
    }

    setUploadStates((prev) => ({ ...prev, [index]: { loading: true, error: null, fileName: file.name } }));
    const uploadData = new FormData();
    uploadData.append('file', file);

    try {
      const response = await api.post('/admin/upload', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      handleImageChange(index, 'image_path', response.data.file_url);
      setUploadStates((prev) => ({ ...prev, [index]: { loading: false, error: null, fileName: file.name } }));
      playSuccessSound();
    } catch (error) {
      console.error('Error uploading portfolio image:', error);
      setUploadStates((prev) => ({ ...prev, [index]: { loading: false, error: 'Gagal upload.' } }));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus portfolio ini secara permanen?')) return;
    try {
      const response = await api.delete(`/admin/portfolio/${id}`);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setAlertMsg({ type: 'success', text: response.data.message || 'Portfolio berhasil dihapus.' });
      playSuccessSound();
      setTimeout(() => setAlertMsg(null), 4000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menghapus portfolio.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormErrors({});

    const validImages = images.filter((img) => img.image_path && img.image_path.trim() !== '');
    const yearValue = formData.year ? parseInt(formData.year, 10) : null;

    if (validImages.length < 1) {
      setFormErrors({ images: 'Minimal satu gambar wajib diunggah.' });
      setFormLoading(false);
      return;
    }

    if (formData.year && (Number.isNaN(yearValue) || yearValue < 1900)) {
      setFormErrors({ year: 'Tahun tidak valid.' });
      setFormLoading(false);
      return;
    }

    const payload = {
      ...formData,
      year: yearValue,
      images: validImages,
    };

    try {
      const response = selectedId
        ? await api.put(`/admin/portfolio/${selectedId}`, payload)
        : await api.post('/admin/portfolio', payload);

      setAlertMsg({ type: 'success', text: response.data.message || 'Portfolio berhasil disimpan.' });
      setView('list');
      playSuccessSound();
      fetchItems();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      if (error.response?.data?.errors) {
        setFormErrors(error.response.data.errors);
      } else {
        setAlertMsg({ type: 'error', text: 'Gagal menyimpan portfolio.' });
      }
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      {view === 'list' ? (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Kelola Portfolio</h1>
              <p className="text-xs text-gray-500 mt-1">Kelola project mahasiswa dan penelitian yang tampil di halaman publik.</p>
            </div>
            <button
              onClick={openCreate}
              className="px-5 py-2.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer border-0 flex items-center gap-1.5"
            >
              <i className="bi bi-plus-lg"></i>
              <span>Tambah Portfolio</span>
            </button>
          </div>

          {alertMsg && (
            <div className={`p-4 rounded-xl border text-sm font-semibold animate-fade-in ${
              alertMsg.type === 'success'
                ? 'bg-mint-green/20 text-forest-green border-sage-green/30'
                : 'bg-soft-red/10 text-soft-red border-soft-red/20'
            }`}>
              {alertMsg.text}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {[
              { value: 'all', label: 'Semua' },
              { value: 'project', label: 'Project' },
              { value: 'research', label: 'Penelitian' },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setFilter(tab.value)}
                className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  filter === tab.value
                    ? 'bg-forest-green text-white border-forest-green'
                    : 'bg-white text-slate-500 border-gray-200 hover:text-forest-green'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-soft overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-xs text-gray-400 animate-pulse">Memuat portfolio...</div>
              ) : filteredItems.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-400">Belum ada item pada kategori ini.</div>
              ) : (
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-50 text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                      <th className="px-6 py-4 text-left">Item</th>
                      <th className="px-6 py-4 text-left">Jenis</th>
                      <th className="px-6 py-4 text-left">Tim/Penulis</th>
                      <th className="px-6 py-4 text-left">Gambar</th>
                      <th className="px-6 py-4 text-left">Status</th>
                      <th className="px-6 py-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredItems.map((item) => (
                      <tr key={item.id} className="hover:bg-cream/10 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3 min-w-[280px]">
                            <div className="w-16 h-12 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                              {item.images?.[0]?.image_path ? (
                                <img src={item.images[0].image_path} alt={item.title} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-300">
                                  <i className="bi bi-image"></i>
                                </div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold text-forest-green leading-snug">{item.title}</p>
                              <p className="text-[10px] text-gray-400 line-clamp-1">{item.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-lg bg-mint-green/15 text-forest-green font-bold">
                            {typeLabels[item.type] || item.type}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-gray-500">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full overflow-hidden bg-gradient-to-tr from-forest-green to-sage-green flex items-center justify-center text-white text-[9px] font-bold shadow-sm border border-white shrink-0">
                              {typeof item.author === 'object' && item.author !== null && item.author.photo_path ? (
                                <img src={item.author.photo_path} alt={item.author.name} className="w-full h-full object-cover" />
                              ) : (
                                ((typeof item.author === 'object' && item.author !== null ? item.author.name : item.author) || 'A').substring(0, 2).toUpperCase()
                              )}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-semibold text-slate-700">{(typeof item.author === 'object' && item.author !== null ? item.author.name : item.author) || '-'}</span>
                              {item.year && <span className="block text-[10px] text-gray-400 mt-0.5 font-mono">{item.year}</span>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-forest-green">{item.images?.length || 0} foto</td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded-lg font-bold text-[10px] ${
                            item.status === 'published'
                              ? 'bg-mint-green/15 text-forest-green'
                              : 'bg-golden-yellow/20 text-amber-600'
                          }`}>
                            {item.status === 'published' ? 'Terbit' : 'Draft'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openEdit(item)}
                              className="px-3 py-1.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-lg transition-all border-0 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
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
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
            <div>
              <button
                onClick={() => setView('list')}
                className="text-xs font-bold text-gray-400 hover:text-sage-green flex items-center gap-1.5 transition-colors cursor-pointer border-0 bg-transparent p-0"
              >
                <i className="bi bi-arrow-left"></i>
                <span>Kembali ke Daftar</span>
              </button>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green mt-2">
                {view === 'create' ? 'Tambah Portfolio' : 'Edit Portfolio'}
              </h1>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-soft p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-3">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Jenis</label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-forest-green rounded-xl text-xs outline-none transition-all cursor-pointer"
                  >
                    <option value="project">Project Mahasiswa</option>
                    <option value="research">Penelitian</option>
                  </select>
                  {formErrors.type && <p className="text-[10px] text-soft-red mt-1">{formErrors.type}</p>}
                </div>

                <div className="md:col-span-9">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Judul</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    placeholder="Judul project atau penelitian"
                    className={`w-full px-3.5 py-2.5 bg-light-gray/20 border ${formErrors.title ? 'border-soft-red' : 'border-gray-200'} focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all`}
                  />
                  {formErrors.title && <p className="text-[10px] text-soft-red mt-1">{formErrors.title}</p>}
                </div>

                <div className="md:col-span-8 space-y-2">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">
                    {formData.type === 'project' ? 'Tim/Pembuat Project' : 'Penulis/Peneliti'}
                  </label>
                  <select
                    value={isManualAuthor ? '__manual__' : formData.author}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__manual__') {
                        setIsManualAuthor(true);
                        setFormData(prev => ({ ...prev, author: '' }));
                      } else {
                        setIsManualAuthor(false);
                        setFormData(prev => ({ ...prev, author: val }));
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-forest-green rounded-xl text-xs outline-none transition-all cursor-pointer"
                  >
                    <option value="">-- Pilih Anggota Terdaftar --</option>
                    {usersList.map((usr: any) => (
                      <option key={usr.id} value={usr.name}>
                        {usr.name} (NIM: {usr.nim} - Angkatan: {usr.angkatan})
                      </option>
                    ))}
                    <option value="__manual__">Tulis Manual (Untuk Tim, Grup, atau Orang Luar)...</option>
                  </select>

                  {isManualAuthor && (
                    <input
                      type="text"
                      name="author"
                      value={formData.author}
                      onChange={handleInputChange}
                      required
                      placeholder={formData.type === 'project' ? 'Contoh: Kelompok Sistem Logistik Digital' : 'Contoh: Laboratorium Sistem Logistik'}
                      className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all animate-fade-in"
                    />
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Tahun</label>
                  <input
                    type="number"
                    name="year"
                    value={formData.year}
                    onChange={handleInputChange}
                    min="1900"
                    max="2100"
                    placeholder="2026"
                    className={`w-full px-3.5 py-2.5 bg-light-gray/20 border ${formErrors.year ? 'border-soft-red' : 'border-gray-200'} focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all`}
                  />
                  {formErrors.year && <p className="text-[10px] text-soft-red mt-1">{formErrors.year}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-forest-green rounded-xl text-xs outline-none transition-all cursor-pointer"
                  >
                    <option value="published">Terbit</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                <div className="md:col-span-12">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Deskripsi</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    rows={5}
                    placeholder="Deskripsi singkat yang akan tampil pada card portfolio"
                    className={`w-full px-3.5 py-3 bg-light-gray/20 border ${formErrors.description ? 'border-soft-red' : 'border-gray-200'} focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-2xl text-xs outline-none transition-all resize-y leading-relaxed`}
                  />
                  {formErrors.description && <p className="text-[10px] text-soft-red mt-1">{formErrors.description}</p>}
                </div>

                <div className="md:col-span-12 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <label className="text-xs text-forest-green font-montserrat font-bold uppercase tracking-wider">Gambar Portfolio</label>
                    <button
                      type="button"
                      onClick={addImage}
                      className="px-3.5 py-1.5 bg-mint-green text-forest-green hover:bg-forest-green hover:text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1 border-0"
                    >
                      <i className="bi bi-image-fill"></i>
                      <span>Tambah Gambar</span>
                    </button>
                  </div>

                  {formErrors.images && (
                    <div className="p-4 bg-soft-red/10 border-l-4 border-soft-red text-soft-red text-xs rounded-xl font-medium animate-fade-in">
                      {formErrors.images}
                    </div>
                  )}

                  <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
                    {images.map((img, index) => (
                      <div
                        key={index}
                        className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4 p-4 rounded-2xl border shadow-sm"
                        style={{ backgroundColor: 'var(--theme-surface-muted)', borderColor: 'var(--theme-border)' }}
                      >
                        <div className="w-full lg:w-28 h-28 lg:h-20 rounded-xl border overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                          {img.image_path ? (
                            <img src={img.image_path} alt="Preview portfolio" className="w-full h-full object-cover" />
                          ) : (
                            <i className="bi bi-image text-gray-300 text-3xl"></i>
                          )}
                        </div>

                        <div className="flex-grow grid grid-cols-1 xl:grid-cols-12 gap-3 w-full text-xs">
                          <div className="xl:col-span-5">
                            <label className="text-[9.5px] text-gray-400 font-bold uppercase tracking-wider block mb-1">File Gambar</label>
                            <input
                              id={`portfolio-image-upload-${index}`}
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleUpload(index, e.target.files?.[0])}
                              className="sr-only"
                            />
                            <div className="flex flex-col sm:flex-row gap-2">
                              <label
                                htmlFor={`portfolio-image-upload-${index}`}
                                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-mint-green text-forest-green hover:bg-forest-green hover:text-white font-bold text-[11px] rounded-xl cursor-pointer transition-colors"
                              >
                                <i className="bi bi-cloud-arrow-up-fill"></i>
                                <span>{img.image_path ? 'Ganti Gambar' : 'Pilih Gambar'}</span>
                              </label>
                              <div className="min-w-0 flex-1 px-3 py-2 rounded-xl border text-[11px] font-medium truncate" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}>
                                {uploadStates[index]?.loading
                                  ? 'Mengunggah...'
                                  : uploadStates[index]?.fileName || (img.image_path ? 'Gambar tersimpan' : 'Belum ada gambar')}
                              </div>
                            </div>
                            {uploadStates[index]?.error && <p className="text-[9px] text-soft-red mt-1">{uploadStates[index].error}</p>}
                          </div>
                          <div className="xl:col-span-7">
                            <label className="text-[9.5px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Caption</label>
                            <input
                              type="text"
                              value={img.caption}
                              onChange={(e) => handleImageChange(index, 'caption', e.target.value)}
                              placeholder="Keterangan gambar"
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-forest-green rounded-lg text-xs outline-none transition-all"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="w-10 h-10 p-0 bg-transparent hover:bg-soft-red/10 text-slate-400 hover:text-soft-red rounded-xl transition-all cursor-pointer self-end lg:self-center border border-gray-200 hover:border-soft-red/20 flex items-center justify-center shrink-0"
                          title="Hapus gambar"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="px-5 py-2.5 border border-gray-200 text-gray-500 font-bold text-xs rounded-xl hover:bg-light-gray/40 transition-colors cursor-pointer bg-transparent"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-5 py-2.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1.5 border-0"
                >
                  {formLoading && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                  <span>Simpan Portfolio</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
