import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function ManageAboutPage() {
  const [activeTab, setActiveTab] = useState('sejarah'); // 'sejarah', 'visimisi', 'struktur', 'footer', 'banners'
  
  // Data States
  const [sejarah, setSejarah] = useState({
    heading: '',
    paragraphs: [],
    image_path: '',
    image_caption: ''
  });

  const [visiMisi, setVisiMisi] = useState({
    visi: '',
    misi: []
  });

  const [staffList, setStaffList] = useState([]);

  // Footer Config States
  const [footerPartners, setFooterPartners] = useState([]);
  const [footerContact, setFooterContact] = useState({ address: '', email: '' });
  const [footerSocials, setFooterSocials] = useState({ instagram: '', tiktok: '', facebook: '', whatsapp: '' });

  // Page Banners State
  const [pageBanners, setPageBanners] = useState({ news: '', gallery: '', about: '', portfolio: '' });

  // UI States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [bannerUploadLoading, setBannerUploadLoading] = useState({ news: false, gallery: false, about: false, portfolio: false });

  // Load profile data from API
  useEffect(() => {
    const fetchAboutData = async () => {
      setLoading(true);
      try {
        const response = await api.get('/about');
        const data = response.data?.data || {};
        
        if (data.about_sejarah) {
          setSejarah(data.about_sejarah);
        }
        if (data.about_visimisi) {
          setVisiMisi(data.about_visimisi);
        }
        
        if (data.about_divisions) {
          const rawDiv = data.about_divisions;
          let parsedStaff = [];
          if (Array.isArray(rawDiv)) {
            if (rawDiv.length > 0 && 'roles' in rawDiv[0]) {
              // Old nested division structure, flatten it automatically
              rawDiv.forEach(div => {
                if (Array.isArray(div.roles)) {
                  div.roles.forEach(role => {
                    parsedStaff.push({
                      name: role.name || '',
                      title: role.title || '',
                      category: div.id === 'kaprodi' || div.id === 'dosen' ? 'Dosen' : 'Staf',
                      s1: role.lulusan || '',
                      s2: '',
                      s3: '',
                      pekerjaan: role.bekerja || '',
                      deskripsi: role.deskripsi || '',
                      photo_path: role.photo_path || ''
                    });
                  });
                }
              });
            } else {
              // Already flat structure
              parsedStaff = rawDiv;
            }
          }
          setStaffList(parsedStaff);
        }

        if (data.footer_partners) {
          setFooterPartners(data.footer_partners);
        }
        if (data.footer_contact) {
          setFooterContact(data.footer_contact);
        }
        if (data.footer_socials) {
          setFooterSocials(data.footer_socials);
        }
        if (data.page_banners) {
          setPageBanners(prev => ({ ...prev, ...data.page_banners }));
        }
      } catch (error) {
        console.error('Failed to load profile data:', error);
        setAlertMsg({ type: 'error', text: 'Gagal memuat profil prodi dari server.' });
      } finally {
        setLoading(false);
      }
    };
    fetchAboutData();
  }, []);

  const triggerAlert = (type, text) => {
    setAlertMsg({ type, text });
    if (type === 'success') {
      playSuccessSound();
    }
    setTimeout(() => {
      setAlertMsg(null);
    }, 4000);
  };

  // Sejarah Handlers
  const handleSejarahChange = (e) => {
    const { name, value } = e.target;
    setSejarah(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleParagraphChange = (index, value) => {
    const newParagraphs = [...sejarah.paragraphs];
    newParagraphs[index] = value;
    setSejarah(prev => ({ ...prev, paragraphs: newParagraphs }));
  };

  const addParagraph = () => {
    setSejarah(prev => ({
      ...prev,
      paragraphs: [...(prev.paragraphs || []), '']
    }));
  };

  const removeParagraph = (index) => {
    const newParagraphs = sejarah.paragraphs.filter((_, idx) => idx !== index);
    setSejarah(prev => ({ ...prev, paragraphs: newParagraphs }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran file maksimal 10MB.');
      return;
    }

    setUploadLoading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSejarah(prev => ({
        ...prev,
        image_path: response.data.file_url
      }));
      playSuccessSound();
    } catch (err) {
      console.error(err);
      setUploadError('Gagal mengunggah gambar. Pastikan format berkas didukung.');
    } finally {
      setUploadLoading(false);
    }
  };

  // Visi & Misi Handlers
  const handleVisiChange = (e) => {
    const { value } = e.target;
    setVisiMisi(prev => ({
      ...prev,
      visi: value
    }));
  };

  const handleMisiChange = (index, field, value) => {
    const newMisi = [...visiMisi.misi];
    newMisi[index] = { ...newMisi[index], [field]: value };
    setVisiMisi(prev => ({ ...prev, misi: newMisi }));
  };

  const addMisi = () => {
    const newNum = String((visiMisi.misi.length + 1)).padStart(2, '0');
    setVisiMisi(prev => ({
      ...prev,
      misi: [...prev.misi, { num: newNum, title: '', desc: '' }]
    }));
  };

  const removeMisi = (index) => {
    const newMisi = visiMisi.misi.filter((_, idx) => idx !== index).map((m, i) => ({
      ...m,
      num: String(i + 1).padStart(2, '0')
    }));
    setVisiMisi(prev => ({ ...prev, misi: newMisi }));
  };

  // Staff Handlers
  const handleStaffChange = (index, field, value) => {
    const newList = [...staffList];
    newList[index] = { ...newList[index], [field]: value };
    setStaffList(newList);
  };

  const handleStaffPhotoUpload = async (index, e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      triggerAlert('error', 'Ukuran file maksimal 10MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const newList = [...staffList];
      newList[index] = { ...newList[index], photo_path: response.data.file_url };
      setStaffList(newList);

      triggerAlert('success', 'Foto staf berhasil diunggah!');
    } catch (err) {
      console.error(err);
      triggerAlert('error', 'Gagal mengunggah foto staf.');
    }
  };

  const addStaff = () => {
    setStaffList(prev => [
      ...prev,
      {
        name: '',
        title: '',
        category: 'Dosen',
        s1: '',
        s2: '',
        s3: '',
        pekerjaan: '',
        deskripsi: '',
        photo_path: ''
      }
    ]);
  };

  const removeStaff = (index) => {
    if (!window.confirm('Hapus personil ini dari daftar?')) return;
    setStaffList(prev => prev.filter((_, idx) => idx !== index));
  };

  // Footer Handlers
  const handlePartnerChange = (index, field, value) => {
    const newList = [...footerPartners];
    newList[index] = { ...newList[index], [field]: value };
    setFooterPartners(newList);
  };

  const handlePartnerLogoUpload = async (index, e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      triggerAlert('error', 'Ukuran file maksimal 10MB.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const newList = [...footerPartners];
      newList[index] = { ...newList[index], logo_path: response.data.file_url };
      setFooterPartners(newList);
      triggerAlert('success', 'Logo partner berhasil diunggah!');
    } catch (err) {
      console.error(err);
      triggerAlert('error', 'Gagal mengunggah logo partner.');
    }
  };

  const addPartner = () => {
    setFooterPartners(prev => [...prev, { name: '', logo_path: '', url: '' }]);
  };

  const removePartner = (index) => {
    setFooterPartners(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setFooterContact(prev => ({ ...prev, [name]: value }));
  };

  const handleSocialChange = (e) => {
    const { name, value } = e.target;
    setFooterSocials(prev => ({ ...prev, [name]: value }));
  };

  // Save Settings Handler
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        about_sejarah: sejarah,
        about_visimisi: visiMisi,
        about_divisions: staffList,
        footer_partners: footerPartners,
        footer_contact: footerContact,
        footer_socials: footerSocials,
        page_banners: pageBanners
      };
      const response = await api.put('/admin/about', payload);
      triggerAlert('success', response.data.message || 'Konfigurasi halaman profil dan footer berhasil disimpan.');
    } catch (err) {
      console.error(err);
      triggerAlert('error', 'Terjadi kesalahan server saat menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  // Banner Image Upload Handler
  const handleBannerUpload = async (pageKey, e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      triggerAlert('error', 'Ukuran file banner maksimal 10MB.');
      return;
    }

    setBannerUploadLoading(prev => ({ ...prev, [pageKey]: true }));
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setPageBanners(prev => ({ ...prev, [pageKey]: response.data.file_url }));
      triggerAlert('success', 'Gambar banner berhasil diunggah!');
    } catch (err) {
      console.error(err);
      triggerAlert('error', 'Gagal mengunggah gambar banner.');
    } finally {
      setBannerUploadLoading(prev => ({ ...prev, [pageKey]: false }));
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Kelola Profil Prodi</h1>
          <p className="text-xs text-gray-500 mt-1">
            Sesuaikan konten visual dan tekstual pada halaman publik Profil Program Studi Teknik Logistik.
          </p>
        </div>
        <button
          onClick={handleSaveSettings}
          disabled={saving || loading}
          className="px-5 py-2.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-all duration-200 cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1.5 border-0"
        >
          {saving ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <i className="bi bi-cloud-arrow-up-fill text-sm"></i>
          )}
          <span>Simpan Seluruh Pengaturan</span>
        </button>
      </div>

      {/* Alert Banner */}
      {alertMsg && (
        <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-3 animate-fade-in ${
          alertMsg.type === 'success' 
            ? 'bg-mint-green/20 text-forest-green border-sage-green/30' 
            : 'bg-soft-red/10 text-soft-red border-soft-red/20'
        }`}>
          <span>{alertMsg.text}</span>
        </div>
      )}

      {/* Main Tabs Editor Layout */}
      {loading ? (
        <div className="p-12 text-center text-xs text-gray-400 animate-pulse bg-white rounded-3xl border border-gray-100 shadow-soft">
          Memuat konfigurasi profil prodi...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Tab Navigation Menu (Left) */}
          <div className="lg:col-span-3 bg-white p-5 rounded-3xl border border-gray-100 shadow-soft space-y-2">
            <h4 className="font-montserrat font-bold text-[10px] text-gray-400 uppercase tracking-widest px-3 mb-3">MENU EDITOR</h4>
            {[
              { id: 'sejarah', label: 'Profil & Sejarah', icon: 'bi-clock-history text-lg' },
              { id: 'visimisi', label: 'Visi & Misi', icon: 'bi-eye-fill text-lg' },
              { id: 'struktur', label: 'Struktur & Staf', icon: 'bi-people-fill text-lg' },
              { id: 'footer', label: 'Pengaturan Footer', icon: 'bi-window-sidebar text-lg' },
              { id: 'banners', label: 'Banner Halaman', icon: 'bi-image-fill text-lg' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full px-4 py-3 rounded-xl flex items-center gap-3 text-left transition-all border-0 cursor-pointer text-xs font-semibold ${
                  activeTab === tab.id 
                    ? 'bg-forest-green text-white shadow-md' 
                    : 'bg-transparent text-gray-600 hover:bg-gray-50'
                }`}
              >
                <i className={tab.icon}></i>
                <span>{tab.label}</span>
              </button>
            ))}
            
            <div className="pt-4 border-t border-gray-100 mt-4 text-[10px] text-gray-400 font-light px-3">
              *Catatan: Pastikan klik tombol <strong>Simpan</strong> di kanan atas setelah melakukan perubahan.
            </div>
          </div>

          {/* Form Editors Container (Right) */}
          <div className="lg:col-span-9 bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-soft">
            
            {/* 1. SEJARAH EDITOR */}
            {activeTab === 'sejarah' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-100 pb-4">
                  <h3 className="text-sm font-montserrat font-bold text-forest-green uppercase tracking-wide">Pengaturan Sejarah & Profil</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">Ubah judul sejarah, paragraf narasi, dan gambar visual utama.</p>
                </div>

                <div className="space-y-5">
                  {/* Judul Sejarah */}
                  <div>
                    <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Judul Seksi Sejarah</label>
                    <input
                      type="text"
                      name="heading"
                      value={sejarah.heading}
                      onChange={handleSejarahChange}
                      required
                      placeholder="Contoh: Sejarah Program Studi"
                      className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-250 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all"
                    />
                  </div>

                  {/* Paragraf List */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Paragraf Narasi</label>
                      <button
                        type="button"
                        onClick={addParagraph}
                        className="px-3 py-1 bg-mint-green hover:bg-sage-green/20 text-forest-green font-bold text-[10px] rounded-lg transition-colors border-0 cursor-pointer"
                      >
                        + Tambah Paragraf
                      </button>
                    </div>

                    {sejarah.paragraphs && sejarah.paragraphs.map((p, index) => (
                      <div key={index} className="flex gap-3 items-start group">
                        <span className="text-[10px] font-mono text-gray-400 mt-3.5 font-bold">P{index + 1}</span>
                        <textarea
                          value={p}
                          onChange={(e) => handleParagraphChange(index, e.target.value)}
                          rows="3"
                          placeholder={`Tulis paragraf ke-${index + 1} di sini...`}
                          className="flex-grow w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-250 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all resize-y"
                        />
                        <button
                          type="button"
                          onClick={() => removeParagraph(index)}
                          className="px-2.5 py-2 bg-transparent text-gray-400 hover:text-soft-red hover:bg-soft-red/10 border border-gray-200 hover:border-soft-red/20 rounded-lg text-xs transition-colors cursor-pointer mt-1"
                          title="Hapus Paragraf"
                        >
                          <i className="bi bi-trash3-fill"></i>
                        </button>
                      </div>
                    ))}
                    {(!sejarah.paragraphs || sejarah.paragraphs.length === 0) && (
                      <p className="text-xs text-gray-400 italic text-center py-4 bg-gray-50 rounded-xl">Belum ada paragraf. Tambahkan paragraf baru.</p>
                    )}
                  </div>

                  {/* Media Visual */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-gray-100">
                    <div>
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Gambar Sampul Sejarah</label>
                      <div className="space-y-3">
                        {sejarah.image_path && (
                          <div className="w-full aspect-video rounded-xl overflow-hidden border border-gray-200 shadow-sm bg-gray-50 relative group">
                            <img src={sejarah.image_path} alt="Sejarah Preview" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="block w-full text-[10px] text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[10px] file:font-bold file:bg-mint-green file:text-forest-green hover:file:bg-mint-green/80 cursor-pointer"
                        />
                        {uploadLoading && <p className="text-[10px] text-sage-green animate-pulse">Mengunggah file...</p>}
                        {uploadError && <p className="text-[10px] text-soft-red">{uploadError}</p>}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Keterangan Gambar (Caption)</label>
                        <input
                          type="text"
                          name="image_caption"
                          value={sejarah.image_caption}
                          onChange={handleSejarahChange}
                          placeholder="Masukkan teks caption gambar..."
                          className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-250 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all"
                        />
                      </div>
                      
                      <div className="p-4 bg-mint-green/10 border border-mint-green/20 rounded-xl text-[11px] text-forest-green leading-relaxed">
                        <i className="bi bi-info-circle-fill mr-1 text-xs"></i> 
                        Direkomendasikan menggunakan gambar rasio 16:9 atau landscape dengan resolusi minimal 800px demi tampilan terbaik pada halaman depan publik.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. VISI & MISI EDITOR */}
            {activeTab === 'visimisi' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-100 pb-4">
                  <h3 className="text-sm font-montserrat font-bold text-forest-green uppercase tracking-wide">Pengaturan Visi & Misi</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">Ubah visi institusional serta butir-butir misi pencapaian target prodi.</p>
                </div>

                <div className="space-y-5">
                  {/* Visi */}
                  <div>
                    <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">Visi Utama Program Studi</label>
                    <textarea
                      value={visiMisi.visi}
                      onChange={handleVisiChange}
                      rows="4"
                      required
                      placeholder="Tulis visi lengkap di sini..."
                      className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-250 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all resize-y font-medium text-forest-green"
                    />
                  </div>

                  {/* Misi List */}
                  <div className="space-y-3 pt-3 border-t border-gray-100">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Butir-Butir Misi (List)</label>
                      <button
                        type="button"
                        onClick={addMisi}
                        className="px-3 py-1 bg-mint-green hover:bg-sage-green/20 text-forest-green font-bold text-[10px] rounded-lg transition-colors border-0 cursor-pointer"
                      >
                        + Tambah Butir Misi
                      </button>
                    </div>

                    {visiMisi.misi && visiMisi.misi.map((m, index) => (
                      <div key={index} className="p-4 bg-gray-50 border border-gray-100 rounded-2xl space-y-3 relative group">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-forest-green text-white text-[9px] font-bold font-mono rounded">
                              MISI {m.num}
                            </span>
                            <span className="text-[10px] text-gray-400 font-light">Urutan Butir</span>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => removeMisi(index)}
                            className="px-2.5 py-1 bg-transparent text-gray-400 hover:text-soft-red hover:bg-soft-red/10 border border-gray-200 hover:border-soft-red/20 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
                          >
                            Hapus Misi
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                          <div className="md:col-span-3">
                            <label className="text-[9px] text-gray-400 font-bold uppercase block mb-1">Nomor Tampilan</label>
                            <input
                              type="text"
                              value={m.num}
                              onChange={(e) => handleMisiChange(index, 'num', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          <div className="md:col-span-9">
                            <label className="text-[9px] text-gray-400 font-bold uppercase block mb-1">Judul Misi</label>
                            <input
                              type="text"
                              value={m.title}
                              onChange={(e) => handleMisiChange(index, 'title', e.target.value)}
                              required
                              placeholder="Masukkan pokok atau judul ringkas misi..."
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          <div className="md:col-span-12">
                            <label className="text-[9px] text-gray-400 font-bold uppercase block mb-1">Penjabaran Misi</label>
                            <textarea
                              value={m.desc}
                              onChange={(e) => handleMisiChange(index, 'desc', e.target.value)}
                              required
                              rows="2"
                              placeholder="Masukkan teks penjabaran misi secara rinci..."
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all resize-y"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!visiMisi.misi || visiMisi.misi.length === 0) && (
                      <p className="text-xs text-gray-400 italic text-center py-4 bg-gray-50 rounded-xl">Belum ada misi. Tambahkan misi baru.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 3. STRUKTUR & STAF ORGANISASI */}
            {activeTab === 'struktur' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-100 pb-4 flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-montserrat font-bold text-forest-green uppercase tracking-wide">Pengaturan Struktur & Staf</h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">Kelola data seluruh dosen pengajar serta staf pendukung akademik Teknik Logistik.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addStaff}
                    className="px-3.5 py-2 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl transition-all shadow-sm border-0 cursor-pointer"
                  >
                    + Tambah Personil Baru
                  </button>
                </div>

                {staffList.length === 0 ? (
                  <div className="p-8 text-center text-xs text-gray-400 italic bg-gray-50 rounded-2xl">
                    Belum ada dosen atau staf terdaftar. Silakan tambah personil baru.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {staffList.map((r, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row gap-4 items-start bg-gray-50/50 p-5 rounded-2xl border border-gray-150 relative group">
                        
                        {/* Lecturer Photo Preview & Upload */}
                        <div className="flex flex-col items-center gap-2 flex-shrink-0 w-24 mx-auto sm:mx-0">
                          <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-250 bg-gray-50 flex items-center justify-center relative shadow-sm">
                            {r.photo_path ? (
                              <img src={r.photo_path} alt={r.name || 'Foto'} className="w-full h-full object-cover" />
                            ) : (
                              <div className="text-forest-green font-bold text-lg select-none font-mono">
                                {r.name ? r.name.charAt(0).toUpperCase() : '?'}
                              </div>
                            )}
                          </div>
                          <label className="cursor-pointer bg-mint-green hover:bg-sage-green/20 text-forest-green text-[9px] font-bold px-2 py-1 rounded transition-colors text-center w-full block">
                            Unggah Foto
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleStaffPhotoUpload(idx, e)}
                            />
                          </label>
                        </div>

                        {/* Lecturer details form fields */}
                        <div className="flex-grow w-full grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                          {/* Nama Lengkap */}
                          <div className="md:col-span-6">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Nama Lengkap & Gelar</label>
                            <input
                              type="text"
                              value={r.name || ''}
                              onChange={(e) => handleStaffChange(idx, 'name', e.target.value)}
                              required
                              placeholder="Contoh: Dr. Ir. Aldi Pratama, M.T."
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          {/* Jabatan di Kampus */}
                          <div className="md:col-span-3">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Jabatan di Kampus</label>
                            <input
                              type="text"
                              value={r.title || ''}
                              onChange={(e) => handleStaffChange(idx, 'title', e.target.value)}
                              required
                              placeholder="Contoh: Ketua Program Studi"
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          {/* Kategori */}
                          <div className="md:col-span-3">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Kategori</label>
                            <select
                              value={r.category || 'Dosen'}
                              onChange={(e) => handleStaffChange(idx, 'category', e.target.value)}
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                            >
                              <option value="Dosen">Dosen</option>
                              <option value="Staf">Staf Akademik / Pendukung</option>
                            </select>
                          </div>

                          {/* Pendidikan S1 */}
                          <div className="md:col-span-4">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Riwayat S1 (Jurusan, Kampus)</label>
                            <input
                              type="text"
                              value={r.s1 || ''}
                              onChange={(e) => handleStaffChange(idx, 's1', e.target.value)}
                              placeholder="Contoh: Teknik Industri, ITB"
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          {/* Pendidikan S2 */}
                          <div className="md:col-span-4">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Riwayat S2 (Jurusan, Kampus)</label>
                            <input
                              type="text"
                              value={r.s2 || ''}
                              onChange={(e) => handleStaffChange(idx, 's2', e.target.value)}
                              placeholder="Contoh: Teknik Logistik, ITB"
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          {/* Pendidikan S3 */}
                          <div className="md:col-span-4">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Riwayat S3 (Jurusan, Kampus)</label>
                            <input
                              type="text"
                              value={r.s3 || ''}
                              onChange={(e) => handleStaffChange(idx, 's3', e.target.value)}
                              placeholder="Contoh: Rekayasa Rantai Pasok, Tokyo Tech"
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          {/* Pekerjaan Utama */}
                          <div className="md:col-span-12">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Pekerjaan Utama / Bidang Kepakaran</label>
                            <input
                              type="text"
                              value={r.pekerjaan || ''}
                              onChange={(e) => handleStaffChange(idx, 'pekerjaan', e.target.value)}
                              placeholder="Contoh: Dosen & Konsultan Supply Chain Management"
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          {/* Deskripsi */}
                          <div className="md:col-span-12">
                            <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Deskripsi Singkat Profil</label>
                            <textarea
                              value={r.deskripsi || ''}
                              onChange={(e) => handleStaffChange(idx, 'deskripsi', e.target.value)}
                              rows="2"
                              placeholder="Tuliskan kepakaran, fokus riset, atau info deskriptif singkat lainnya..."
                              className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all resize-y"
                            />
                          </div>
                        </div>

                        {/* Hapus Button */}
                        <button
                          type="button"
                          onClick={() => removeStaff(idx)}
                          className="absolute top-2 right-2 sm:relative sm:top-auto sm:right-auto w-8 h-8 bg-transparent text-gray-400 hover:text-soft-red hover:bg-soft-red/10 border border-gray-100 hover:border-soft-red/20 rounded-lg text-xs flex items-center justify-center cursor-pointer transition-colors"
                          title="Hapus Personil"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. FOOTER EDITOR */}
            {activeTab === 'footer' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-100 pb-4">
                  <h3 className="text-sm font-montserrat font-bold text-forest-green uppercase tracking-wide">Pengaturan Footer</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">Kelola partner kerja sama, detail kontak, dan link ikon media sosial.</p>
                </div>

                <div className="space-y-6">
                  
                  {/* Seksi Partner Kami */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                      <h4 className="text-xs font-bold text-forest-green uppercase tracking-wide">Partner Kami</h4>
                      <button
                        type="button"
                        onClick={addPartner}
                        className="px-3 py-1 bg-mint-green hover:bg-sage-green/20 text-forest-green font-bold text-[10px] rounded-lg transition-colors border-0 cursor-pointer"
                      >
                        + Tambah Partner
                      </button>
                    </div>

                    <div className="space-y-4">
                      {footerPartners.map((partner, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row gap-4 items-center bg-gray-50/50 p-4 rounded-xl border border-gray-150 relative">
                          {/* Logo partner upload */}
                          <div className="flex flex-col items-center gap-1.5 flex-shrink-0 w-20">
                            <div className="w-12 h-12 rounded-lg overflow-hidden border border-gray-250 bg-white flex items-center justify-center relative shadow-sm">
                              {partner.logo_path ? (
                                <img src={partner.logo_path} alt="Logo" className="max-w-full max-h-full object-contain p-1" />
                              ) : (
                                <i className="bi bi-image text-gray-300 text-lg"></i>
                              )}
                            </div>
                            <label className="cursor-pointer bg-mint-green hover:bg-sage-green/20 text-forest-green text-[8px] font-bold px-1.5 py-0.5 rounded transition-colors text-center w-full block">
                              Pilih Logo
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handlePartnerLogoUpload(idx, e)}
                              />
                            </label>
                          </div>

                          {/* Nama & Link partner */}
                          <div className="flex-grow w-full space-y-2">
                            <div>
                              <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Nama Partner</label>
                              <input
                                type="text"
                                value={partner.name || ''}
                                onChange={(e) => handlePartnerChange(idx, 'name', e.target.value)}
                                placeholder="Masukkan nama partner kerja sama..."
                                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-[8px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Link Website Partner</label>
                              <input
                                type="text"
                                value={partner.url || ''}
                                onChange={(e) => handlePartnerChange(idx, 'url', e.target.value)}
                                placeholder="Masukkan URL website partner (contoh: https://partner.com)..."
                                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-forest-green transition-all"
                              />
                            </div>
                          </div>

                          {/* Tombol hapus */}
                          <button
                            type="button"
                            onClick={() => removePartner(idx)}
                            className="px-2.5 py-2 bg-transparent text-gray-400 hover:text-soft-red hover:bg-soft-red/10 border border-gray-200 hover:border-soft-red/20 rounded-lg text-xs transition-colors cursor-pointer"
                            title="Hapus Partner"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      ))}
                      {footerPartners.length === 0 && (
                        <p className="text-xs text-gray-400 italic text-center py-4 bg-gray-50 rounded-xl">Belum ada partner terdaftar. Klik "+ Tambah Partner" untuk menambahkan.</p>
                      )}
                    </div>
                  </div>

                  {/* Seksi Hubungi Kami */}
                  <div className="space-y-4 pt-4 border-t border-gray-100">
                    <h4 className="text-xs font-bold text-forest-green uppercase tracking-wide">Hubungi Kami (Kontak)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      {/* Alamat */}
                      <div className="md:col-span-8">
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Alamat Institusi</label>
                        <input
                          type="text"
                          name="address"
                          value={footerContact.address || ''}
                          onChange={handleContactChange}
                          placeholder="Masukkan alamat lengkap gedung/kampus..."
                          className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-250 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all"
                        />
                      </div>
                      {/* Email */}
                      <div className="md:col-span-4">
                        <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Email Resmi</label>
                        <input
                          type="email"
                          name="email"
                          value={footerContact.email || ''}
                          onChange={handleContactChange}
                          placeholder="Contoh: info@tekniklogistik.org"
                          className="w-full px-3.5 py-2.5 bg-light-gray/20 border border-gray-250 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Seksi Media Sosial */}
                  <div className="space-y-4 pt-4 border-t border-gray-100">
                    <h4 className="text-xs font-bold text-forest-green uppercase tracking-wide">Tautan Media Sosial</h4>
                    <p className="text-[10px] text-gray-400 mt-0.5">Kosongkan kolom input jika ingin menyembunyikan ikon sosial media tersebut dari footer publik.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Instagram */}
                      <div>
                        <label className="text-[9px] text-gray-400 font-bold uppercase block mb-1">Link Instagram</label>
                        <input
                          type="text"
                          name="instagram"
                          value={footerSocials.instagram || ''}
                          onChange={handleSocialChange}
                          placeholder="Contoh: https://instagram.com/username"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all"
                        />
                      </div>
                      {/* TikTok */}
                      <div>
                        <label className="text-[9px] text-gray-400 font-bold uppercase block mb-1">Link TikTok</label>
                        <input
                          type="text"
                          name="tiktok"
                          value={footerSocials.tiktok || ''}
                          onChange={handleSocialChange}
                          placeholder="Contoh: https://tiktok.com/@username"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all"
                        />
                      </div>
                      {/* Facebook */}
                      <div>
                        <label className="text-[9px] text-gray-400 font-bold uppercase block mb-1">Link Facebook</label>
                        <input
                          type="text"
                          name="facebook"
                          value={footerSocials.facebook || ''}
                          onChange={handleSocialChange}
                          placeholder="Contoh: https://facebook.com/page"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all"
                        />
                      </div>
                      {/* WhatsApp */}
                      <div>
                        <label className="text-[9px] text-gray-400 font-bold uppercase block mb-1">Link WhatsApp (Nomor WA)</label>
                        <input
                          type="text"
                          name="whatsapp"
                          value={footerSocials.whatsapp || ''}
                          onChange={handleSocialChange}
                          placeholder="Contoh: https://wa.me/628123456789"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all"
                        />
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* 5. BANNER HALAMAN EDITOR */}
            {activeTab === 'banners' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-100 pb-4">
                  <h3 className="text-sm font-montserrat font-bold text-forest-green uppercase tracking-wide">Banner Lekukan Halaman</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">Upload gambar latar belakang yang tampil di bagian hero (lekukan atas) pada halaman Berita, Galeri, dan Profil Prodi. Gambar akan dioverlay dengan gradasi warna hijau.</p>
                </div>

                <div className="space-y-8">
                  {[
                    { key: 'news', label: 'Halaman Berita', icon: 'bi-newspaper', desc: 'Banner hero pada halaman Berita & Informasi' },
                    { key: 'gallery', label: 'Halaman Galeri', icon: 'bi-images', desc: 'Banner hero pada halaman Galeri Teknik Logistik' },
                    { key: 'about', label: 'Halaman Profil Prodi', icon: 'bi-building', desc: 'Banner hero pada halaman Profil Program Studi' },
                    { key: 'portfolio', label: 'Halaman Portfolio', icon: 'bi-collection-fill', desc: 'Banner hero pada halaman Portfolio Teknik Logistik' },
                  ].map(({ key, label, icon, desc }) => (
                    <div key={key} className="bg-gray-50/60 border border-gray-100 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-forest-green/10 rounded-xl flex items-center justify-center">
                          <i className={`bi ${icon} text-forest-green text-sm`}></i>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-forest-green">{label}</p>
                          <p className="text-[10px] text-gray-400">{desc}</p>
                        </div>
                      </div>

                      {/* Preview + Upload */}
                      <div className="flex flex-col sm:flex-row gap-4 items-start">
                        {/* Image Preview */}
                        <div className="relative w-full sm:w-48 h-28 rounded-xl overflow-hidden border border-gray-200 bg-gray-100 flex-shrink-0">
                          {pageBanners[key] ? (
                            <>
                              <img
                                src={pageBanners[key]}
                                alt={`Preview ${label}`}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-forest-green/60 to-transparent flex items-end p-2">
                                <span className="text-[9px] text-white font-bold uppercase tracking-wider">Preview</span>
                              </div>
                            </>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-gray-300">
                              <i className="bi bi-image text-2xl"></i>
                              <span className="text-[9px] font-medium">Belum ada gambar</span>
                            </div>
                          )}
                        </div>

                        {/* Upload Controls */}
                        <div className="flex-grow space-y-3">
                          <div>
                            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1.5">URL Gambar (Opsional)</label>
                            <input
                              type="text"
                              value={pageBanners[key] || ''}
                              onChange={(e) => setPageBanners(prev => ({ ...prev, [key]: e.target.value }))}
                              placeholder="https://... atau kosongkan untuk tanpa gambar"
                              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs outline-none focus:border-forest-green transition-all"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`banner-upload-${key}`}
                              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all border-0 ${
                                bannerUploadLoading[key]
                                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                  : 'bg-forest-green hover:bg-sage-green text-white shadow-sm'
                              }`}
                            >
                              {bannerUploadLoading[key] ? (
                                <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                              ) : (
                                <i className="bi bi-cloud-arrow-up-fill"></i>
                              )}
                              <span>{bannerUploadLoading[key] ? 'Mengunggah...' : 'Upload Gambar'}</span>
                            </label>
                            <input
                              id={`banner-upload-${key}`}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={bannerUploadLoading[key]}
                              onChange={(e) => handleBannerUpload(key, e)}
                            />
                            {pageBanners[key] && (
                              <button
                                type="button"
                                onClick={() => setPageBanners(prev => ({ ...prev, [key]: '' }))}
                                className="px-3 py-2 rounded-xl text-[10px] font-bold text-red-500 hover:bg-red-50 transition-colors border border-red-100 cursor-pointer"
                              >
                                <i className="bi bi-trash3"></i> Hapus
                              </button>
                            )}
                          </div>
                          <p className="text-[9px] text-gray-400">Format: JPG, PNG, WEBP. Maks. 10MB. Rekomendasi: 1920×400px (landscape).</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-mint-green/10 border border-mint-green/20 rounded-xl p-4 text-[10px] text-forest-green flex items-start gap-2">
                  <i className="bi bi-info-circle-fill mt-0.5 shrink-0"></i>
                  <span>Gambar akan ditampilkan sebagai latar belakang di area <strong>lekukan hero</strong> setiap halaman, dengan overlay gradasi warna hijau di atasnya agar teks tetap terbaca. Klik <strong>Simpan Seluruh Pengaturan</strong> di atas untuk menyimpan perubahan.</span>
                </div>
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
