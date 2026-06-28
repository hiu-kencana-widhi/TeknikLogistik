import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import useAuth from '../../hooks/useAuth';
import { playSuccessSound } from '../../utils/sound';

export default function ReferencePage() {
  const { user } = useAuth();
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' or 'my-uploads'
  
  // State for Catalog
  const [catalog, setCatalog] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState(''); // '' (all), 'jurnal', 'buku'
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  // State for My Uploads
  const [myDocs, setMyDocs] = useState([]);
  const [myLoading, setMyLoading] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  type UploadFormData = {
    title: string;
    author: string;
    year: string;
    type: string;
  };

  const [uploadData, setUploadData] = useState<UploadFormData>({
    title: '',
    author: '',
    year: new Date().getFullYear().toString(),
    type: 'jurnal',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: string; text: string } | null>(null);

  // Fetch Catalog
  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/documents?keyword=${search}&type=${filterType}&page=${page}&limit=8`);
      setCatalog(response.data.data);
      setMeta(response.data.meta);
    } catch (e) {
      console.error('Error fetching reference catalog:', e);
    } finally {
      setLoading(false);
    }
  };

  // Fetch My Uploads
  const fetchMyUploads = async () => {
    setMyLoading(true);
    try {
      const response = await api.get('/documents/my');
      setMyDocs(response.data.data);
    } catch (e) {
      console.error('Error fetching my documents:', e);
    } finally {
      setMyLoading(false);
    }
  };

  // Trigger catalog fetch when filters change
  useEffect(() => {
    if (activeTab === 'catalog') {
      fetchCatalog();
    }
  }, [search, filterType, page, activeTab]);

  // Trigger self-upload fetch when tab changes
  useEffect(() => {
    if (activeTab === 'my-uploads') {
      fetchMyUploads();
    }
  }, [activeTab]);

  // Handle modal submit
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});
    setAlertMsg(null);

    const tempErrors: Record<string, string> = {};
    if (!uploadData.title.trim()) tempErrors.title = 'Judul wajib diisi.';
    if (!uploadData.author.trim()) tempErrors.author = 'Penulis wajib diisi.';
    if (!uploadData.year.trim()) tempErrors.year = 'Tahun terbit wajib diisi.';
    if (!selectedFile) tempErrors.file = 'File dokumen PDF wajib diunggah.';

    if (Object.keys(tempErrors).length > 0) {
      setFormErrors(tempErrors);
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('title', uploadData.title);
    formData.append('author', uploadData.author);
    formData.append('year', uploadData.year);
    formData.append('type', uploadData.type);
    formData.append('file', selectedFile);

    try {
      const response = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      playSuccessSound();
      setAlertMsg({ type: 'success', text: response.data.message });
      
      // Reset Form
      setUploadData({
        title: '',
        author: '',
        year: new Date().getFullYear().toString(),
        type: 'jurnal',
      });
      setSelectedFile(null);
      setIsModalOpen(false);

      // Refresh data
      if (activeTab === 'my-uploads') {
        fetchMyUploads();
      } else {
        setActiveTab('my-uploads');
      }
    } catch (err) {
      console.error(err);
      if (err.response && err.response.status === 422) {
        setFormErrors(err.response.data.errors || {});
      } else {
        setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Gagal mengunggah dokumen referensi.' });
      }
    } finally {
      setUploading(false);
    }
  };

  // Handle delete document
  const handleDeleteDoc = async (id, title) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus referensi "${title}"?`)) return;

    try {
      await api.delete(`/documents/${id}`);
      playSuccessSound();
      setAlertMsg({ type: 'success', text: 'Referensi berhasil dihapus.' });
      fetchMyUploads();
    } catch (e) {
      console.error(e);
      setAlertMsg({ type: 'error', text: 'Gagal menghapus referensi.' });
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'disetujui':
        return 'bg-mint-green/20 text-forest-green border border-mint-green/10';
      case 'pending':
        return 'bg-golden-yellow/20 text-dark-text border border-golden-yellow/10';
      case 'ditolak':
        return 'bg-soft-red/10 text-soft-red border border-soft-red/10';
      default:
        return 'bg-gray-100 text-gray-500';
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in pb-10">
      
      {!isModalOpen ? (
        <>
          {/* Header Banner */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Referensi Digital</h1>
              <p className="text-xs text-gray-500 mt-1">
                Unduh jurnal, materi kuliah, dan buku akademik pendukung pembelajaran Teknik Logistik.
              </p>
            </div>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-5 py-3 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer border-0"
            >
              <i className="bi bi-cloud-arrow-up-fill text-sm"></i> Unggah Referensi Baru
            </button>
          </div>

          {/* Alerts */}
          {alertMsg && (
            <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center justify-between gap-3 animate-fade-in ${
              alertMsg.type === 'success' 
                ? 'bg-mint-green/20 text-forest-green border-sage-green/30' 
                : 'bg-soft-red/10 text-soft-red border-soft-red/20'
            }`}>
              <span>{alertMsg.text}</span>
              <button onClick={() => setAlertMsg(null)} className="text-xs opacity-50 hover:opacity-100 bg-transparent border-0 cursor-pointer text-current">
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
          )}

          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => { setActiveTab('catalog'); setPage(1); }}
              className={`px-6 py-3 font-semibold text-xs transition-all cursor-pointer border-b-2 bg-transparent -mb-[2px] ${
                activeTab === 'catalog'
                  ? 'border-forest-green text-forest-green font-bold'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              <i className="bi bi-journal-text mr-2"></i> Katalog Umum
            </button>
            <button
              onClick={() => setActiveTab('my-uploads')}
              className={`px-6 py-3 font-semibold text-xs transition-all cursor-pointer border-b-2 bg-transparent -mb-[2px] ${
                activeTab === 'my-uploads'
                  ? 'border-forest-green text-forest-green font-bold'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              <i className="bi bi-folder-symlink-fill mr-2"></i> Unggahan Saya
            </button>
          </div>

          {/* Catalog View */}
          {activeTab === 'catalog' && (
            <div className="space-y-6">
              {/* Search & Filters */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-soft flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="relative w-full sm:max-w-md">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <i className="bi bi-search"></i>
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    placeholder="Cari judul, penulis, kata kunci..."
                    className="w-full pl-9 pr-4 py-2.5 bg-[#f8fafc] border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-forest-green focus:ring-4 focus:ring-forest-green/10 transition-all font-medium"
                  />
                </div>

                <div className="flex gap-2 w-full sm:w-auto self-stretch sm:self-center">
                  <select
                    value={filterType}
                    onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
                    className="w-full sm:w-44 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 outline-none focus:border-forest-green transition-all"
                  >
                    <option value="">Semua Format</option>
                    <option value="jurnal">Jurnal ilmiah</option>
                    <option value="buku">Buku akademik</option>
                  </select>
                </div>
              </div>

              {/* Loader */}
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-gray-100 shadow-soft">
                  <div className="w-10 h-10 border-4 border-mint-green border-t-sage-green rounded-full animate-spin"></div>
                  <p className="mt-3 text-xs font-medium text-forest-green animate-pulse">Memuat katalog...</p>
                </div>
              ) : catalog.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-soft space-y-3">
                  <i className="bi bi-journal-x text-5xl text-gray-300"></i>
                  <h3 className="text-sm font-bold text-forest-green">Tidak Ada Referensi Ditemukan</h3>
                  <p className="text-xs text-gray-400 max-w-xs mx-auto">Kami tidak dapat menemukan referensi dengan kriteria pencarian tersebut.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Grid Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {catalog.map((doc) => (
                      <div key={doc.id} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-soft hover:shadow-md transition-all flex gap-4 relative overflow-hidden group">
                        {/* Format Icon Cover */}
                        <div className={`w-16 h-20 rounded-2xl shrink-0 flex flex-col items-center justify-center text-white ${
                          doc.type === 'jurnal' ? 'bg-gradient-to-br from-forest-green to-sage-green' : 'bg-gradient-to-br from-indigo-900 to-indigo-600'
                        }`}>
                          <i className={`text-2xl ${doc.type === 'jurnal' ? 'bi bi-file-earmark-medical' : 'bi bi-book'}`}></i>
                          <span className="text-[7px] font-bold uppercase tracking-widest mt-1.5">{doc.type}</span>
                        </div>

                        {/* Details */}
                        <div className="flex flex-col justify-between min-w-0 flex-grow">
                          <div>
                            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                              TERBITAN {doc.year}
                            </span>
                            <h3 className="font-bold text-xs text-slate-800 line-clamp-2 mt-1 leading-snug">
                              {doc.title}
                            </h3>
                            <p className="text-[10px] text-slate-500 font-medium truncate mt-1">
                              Penulis: {doc.author}
                            </p>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-50 pt-3 mt-3">
                            <span className="text-[8px] text-gray-400 font-mono">
                              Oleh: {doc.u_name || 'Humas'}
                            </span>
                            <a
                              href={doc.file_path}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-1.5 bg-mint-green hover:bg-[#40916c]/20 text-forest-green text-[9px] font-bold uppercase rounded-lg transition-colors flex items-center gap-1 shrink-0"
                            >
                              <i className="bi bi-download"></i> Unduh
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination */}
                  {meta && meta.last_page > 1 && (
                    <div className="flex justify-center items-center gap-2 pt-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3 py-1.5 rounded-lg border border-gray-250 bg-white text-xs font-semibold text-slate-600 disabled:opacity-50 hover:bg-slate-50"
                      >
                        <i className="bi bi-chevron-left"></i>
                      </button>
                      <span className="text-xs font-bold text-slate-700">Halaman {page} dari {meta.last_page}</span>
                      <button
                        onClick={() => setPage(p => Math.min(meta.last_page, p + 1))}
                        disabled={page === meta.last_page}
                        className="px-3 py-1.5 rounded-lg border border-gray-250 bg-white text-xs font-semibold text-slate-600 disabled:opacity-50 hover:bg-slate-50"
                      >
                        <i className="bi bi-chevron-right"></i>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* My Uploads View */}
          {activeTab === 'my-uploads' && (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-soft overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-montserrat font-bold text-xs uppercase tracking-wider text-slate-400">
                  Daftar Unggahan Dokumen Anda
                </h3>
              </div>

              {myLoading ? (
                <div className="text-center py-10 text-xs text-gray-400 animate-pulse font-medium">Memuat unggahan saya...</div>
              ) : myDocs.length === 0 ? (
                <div className="text-center py-16 text-gray-400 space-y-2">
                  <i className="bi bi-folder-x text-4xl text-gray-300"></i>
                  <p className="text-xs font-medium">Anda belum pernah mengunggah referensi apa pun.</p>
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-4 py-2 bg-mint-green hover:bg-mint-green/30 text-forest-green font-bold text-xs rounded-lg transition-colors border-0 cursor-pointer"
                  >
                    Mulai Unggah Sekarang
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#f8fafc] text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                        <th className="px-5 py-4">Judul / Detail</th>
                        <th className="px-5 py-4">Tipe</th>
                        <th className="px-5 py-4">Tahun</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {myDocs.map((doc) => (
                        <tr key={doc.id} className="hover:bg-slate-50/50">
                          <td className="px-5 py-4">
                            <div className="font-bold text-slate-800 line-clamp-1">{doc.title}</div>
                            <div className="text-[10px] text-gray-400 mt-0.5">Penulis: {doc.author}</div>
                          </td>
                          <td className="px-5 py-4 capitalize font-semibold">{doc.type}</td>
                          <td className="px-5 py-4 font-mono">{doc.year}</td>
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[8px] font-bold uppercase tracking-wider ${getStatusStyle(doc.status)}`}>
                              {doc.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              <a
                                href={doc.file_path}
                                target="_blank"
                                rel="noreferrer"
                                className="w-7 h-7 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg flex items-center justify-center transition-colors"
                                title="Lihat Berkas"
                              >
                                <i className="bi bi-eye-fill"></i>
                              </a>
                              <button
                                onClick={() => handleDeleteDoc(doc.id, doc.title)}
                                className="w-7 h-7 bg-soft-red/10 hover:bg-soft-red text-soft-red hover:text-white rounded-lg flex items-center justify-center transition-colors border-0 cursor-pointer"
                                title="Hapus Referensi"
                              >
                                <i className="bi bi-trash3-fill"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Header Banner for Upload Page */}
          <div className="flex items-center gap-4 border-b border-gray-200 pb-5">
            <button 
              onClick={() => { setIsModalOpen(false); setSelectedFile(null); setFormErrors({}); }}
              className="px-4 py-2.5 bg-white hover:bg-gray-50 border border-gray-200 text-slate-700 font-bold text-xs rounded-xl shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
            >
              <i className="bi bi-arrow-left"></i> Kembali
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Unggah Referensi Baru</h1>
              <p className="text-xs text-gray-500 mt-1">
                Kirim dokumen pembelajaran baru untuk ditinjau oleh pengurus sebelum masuk katalog utama.
              </p>
            </div>
          </div>

          {/* Alerts */}
          {alertMsg && (
            <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center justify-between gap-3 animate-fade-in ${
              alertMsg.type === 'success' 
                ? 'bg-mint-green/20 text-forest-green border-sage-green/30' 
                : 'bg-soft-red/10 text-soft-red border-soft-red/20'
            }`}>
              <span>{alertMsg.text}</span>
              <button onClick={() => setAlertMsg(null)} className="text-xs opacity-50 hover:opacity-100 bg-transparent border-0 cursor-pointer text-current">
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
          )}

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">

            {/* Left: Info Panel */}
            <div className="lg:col-span-2 space-y-6 pt-2">
              <div>
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-forest-green/10 text-forest-green mb-4">
                  <i className="bi bi-cloud-arrow-up text-2xl"></i>
                </div>
                <h2 className="text-base font-montserrat font-bold text-slate-800 leading-snug">Kontribusikan Referensi Akademik</h2>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Dokumen yang Anda unggah akan ditinjau oleh admin sebelum ditampilkan di katalog publik.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                    <i className="bi bi-check text-forest-green text-xs"></i>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">Format PDF wajib</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Pastikan dokumen sudah dalam format .pdf, maksimal 15 MB.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                    <i className="bi bi-check text-forest-green text-xs"></i>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">Data harus akurat</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Isi judul, penulis, dan tahun terbit sesuai dokumen asli.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                    <i className="bi bi-check text-forest-green text-xs"></i>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700">Proses review 1–2 hari</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Admin akan meninjau dan menyetujui unggahan Anda.</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Butuh bantuan? Hubungi admin melalui kontak resmi himpunan Teknik Logistik.
                </p>
              </div>
            </div>

            {/* Right: Form */}
            <div className="lg:col-span-3">
              <form onSubmit={handleUploadSubmit} className="space-y-6">

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-600">
                    Judul Referensi <span className="text-soft-red">*</span>
                  </label>
                  <input
                    type="text"
                    value={uploadData.title}
                    onChange={(e) => setUploadData({ ...uploadData, title: e.target.value })}
                    className={`w-full px-4 py-3 bg-slate-50 border ${formErrors.title ? 'border-soft-red bg-soft-red/5' : 'border-slate-200'} rounded-xl text-xs font-medium outline-none focus:border-forest-green focus:bg-white focus:ring-4 focus:ring-forest-green/10 transition-all placeholder:text-slate-300`}
                    placeholder="Contoh: Optimasi Distribusi Rantai Pasok"
                  />
                  {formErrors.title && <p className="text-[11px] text-soft-red">{formErrors.title}</p>}
                </div>

                {/* Author & Year */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600">
                      Penulis / Pengarang <span className="text-soft-red">*</span>
                    </label>
                    <input
                      type="text"
                      value={uploadData.author}
                      onChange={(e) => setUploadData({ ...uploadData, author: e.target.value })}
                      className={`w-full px-4 py-3 bg-slate-50 border ${formErrors.author ? 'border-soft-red bg-soft-red/5' : 'border-slate-200'} rounded-xl text-xs font-medium outline-none focus:border-forest-green focus:bg-white focus:ring-4 focus:ring-forest-green/10 transition-all placeholder:text-slate-300`}
                      placeholder="Nama Penulis"
                    />
                    {formErrors.author && <p className="text-[11px] text-soft-red">{formErrors.author}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600">
                      Tahun Terbit <span className="text-soft-red">*</span>
                    </label>
                    <input
                      type="number"
                      min={1950}
                      max={new Date().getFullYear() + 1}
                      value={uploadData.year}
                      onChange={(e) => setUploadData({ ...uploadData, year: e.target.value })}
                      className={`w-full px-4 py-3 bg-slate-50 border ${formErrors.year ? 'border-soft-red bg-soft-red/5' : 'border-slate-200'} rounded-xl text-xs font-medium outline-none focus:border-forest-green focus:bg-white focus:ring-4 focus:ring-forest-green/10 transition-all`}
                    />
                    {formErrors.year && <p className="text-[11px] text-soft-red">{formErrors.year}</p>}
                  </div>
                </div>

                {/* Type */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-600">Jenis Referensi</label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                      uploadData.type === 'jurnal' 
                        ? 'border-forest-green bg-forest-green/5 text-forest-green' 
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}>
                      <input
                        type="radio"
                        name="type"
                        checked={uploadData.type === 'jurnal'}
                        onChange={() => setUploadData({ ...uploadData, type: 'jurnal' })}
                        className="accent-forest-green"
                      />
                      <span className="text-xs font-semibold">Jurnal / E-Journal</span>
                    </label>
                    <label className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                      uploadData.type === 'buku' 
                        ? 'border-forest-green bg-forest-green/5 text-forest-green' 
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}>
                      <input
                        type="radio"
                        name="type"
                        checked={uploadData.type === 'buku'}
                        onChange={() => setUploadData({ ...uploadData, type: 'buku' })}
                        className="accent-forest-green"
                      />
                      <span className="text-xs font-semibold">Buku / E-Book</span>
                    </label>
                  </div>
                </div>

                {/* File Upload */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-600">
                    Berkas PDF <span className="text-soft-red">*</span>
                    <span className="text-slate-400 font-normal ml-1">(Maks. 15 MB)</span>
                  </label>
                  <div className={`relative border-2 border-dashed rounded-xl transition-all ${
                    formErrors.file 
                      ? 'border-soft-red bg-soft-red/5' 
                      : selectedFile 
                        ? 'border-forest-green bg-forest-green/5' 
                        : 'border-slate-200 bg-slate-50 hover:border-forest-green hover:bg-forest-green/5'
                  }`}>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => setSelectedFile(e.target.files[0])}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                    />
                    <div className="p-8 text-center pointer-events-none">
                      <div className={`mx-auto w-12 h-12 rounded-xl flex items-center justify-center text-xl mb-3 ${
                        selectedFile ? 'bg-forest-green/10 text-forest-green' : 'bg-slate-100 text-slate-300'
                      }`}>
                        <i className={selectedFile ? 'bi bi-file-earmark-check-fill' : 'bi bi-file-earmark-arrow-up'}></i>
                      </div>
                      {selectedFile ? (
                        <>
                          <p className="text-xs font-bold text-forest-green truncate max-w-[280px] mx-auto">{selectedFile.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono mt-1">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-semibold text-slate-600">Klik untuk memilih file PDF</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">atau seret & lepas file ke sini</p>
                        </>
                      )}
                    </div>
                  </div>
                  {formErrors.file && <p className="text-[11px] text-soft-red">{formErrors.file}</p>}
                </div>

                {/* Divider */}
                <div className="border-t border-slate-100"></div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => { setIsModalOpen(false); setSelectedFile(null); setFormErrors({}); }}
                    className="px-6 py-3 border border-slate-200 bg-white text-slate-600 font-bold text-xs rounded-xl cursor-pointer transition-colors hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex-1 py-3 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl cursor-pointer transition-all shadow-sm border-0 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Mengunggah...</span>
                      </>
                    ) : (
                      <>
                        <i className="bi bi-cloud-arrow-up-fill"></i>
                        <span>Unggah Referensi</span>
                      </>
                    )}
                  </button>
                </div>

              </form>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
