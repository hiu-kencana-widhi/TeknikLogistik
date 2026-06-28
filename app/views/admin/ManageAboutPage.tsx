import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';

export default function ManageAboutPage() {
  const [activeTab, setActiveTab] = useState('sejarah'); // 'sejarah', 'visimisi', 'struktur', 'footer', 'banners'
  const [expandedMisiIdx, setExpandedMisiIdx] = useState(0);
  const [selectedStaffIdx, setSelectedStaffIdx] = useState(0);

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
  const [footerPartners, setFooterPartners] = useState<any[]>([]);
  const [footerContact, setFooterContact] = useState({ address: '', email: '' });
  const [footerSocials, setFooterSocials] = useState({ instagram: '', tiktok: '', facebook: '', whatsapp: '' });
  const [partnerUploadLoading, setPartnerUploadLoading] = useState<boolean[]>([]);

  // Page Banners State
  const [pageBanners, setPageBanners] = useState({ home: '', news: '', gallery: '', about: '', portfolio: '' });
  const [siteLogo, setLocalSiteLogo] = useState('');
  const [logoUploadLoading, setLogoUploadLoading] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState(null);

  const { setSiteLogo } = useSiteSettings();

  // UI States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [bannerUploadLoading, setBannerUploadLoading] = useState({ home: false, news: false, gallery: false, about: false, portfolio: false });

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
          setPartnerUploadLoading(new Array(data.footer_partners.length).fill(false));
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
        if (data.site_logo) {
          setLocalSiteLogo(data.site_logo);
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

    setPartnerUploadLoading(prev => {
      const copy = [...prev];
      copy[index] = true;
      return copy;
    });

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
    } finally {
      setPartnerUploadLoading(prev => {
        const copy = [...prev];
        copy[index] = false;
        return copy;
      });
    }
  };

  const handleRemovePartnerLogo = (index) => {
    const newList = [...footerPartners];
    newList[index] = { ...newList[index], logo_path: '' };
    setFooterPartners(newList);
    triggerAlert('success', 'Logo partner berhasil dihapus.');
  };

  const addPartner = () => {
    setFooterPartners(prev => [...prev, { name: '', logo_path: '', url: '' }]);
    setPartnerUploadLoading(prev => [...prev, false]);
  };

  const removePartner = (index) => {
    if (!window.confirm('Hapus partner ini dari daftar?')) return;
    setFooterPartners(prev => prev.filter((_, idx) => idx !== index));
    setPartnerUploadLoading(prev => prev.filter((_, idx) => idx !== index));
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
        page_banners: pageBanners,
        site_logo: siteLogo
      };
      const response = await api.put('/admin/about', payload);
      if (siteLogo) {
        setSiteLogo(siteLogo);
      } else {
        setSiteLogo('/image/logo.png');
      }
      triggerAlert('success', response.data.message || 'Konfigurasi halaman profil dan footer berhasil disimpan.');
    } catch (err) {
      console.error(err);
      triggerAlert('error', 'Terjadi kesalahan server saat menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  // Banner Image Upload Handler
  const handleLogoChange = (e) => {
    setLocalSiteLogo(e.target.value);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setLogoUploadError('Ukuran file maksimal 10MB.');
      return;
    }

    setLogoUploadError(null);
    setLogoUploadLoading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setLocalSiteLogo(response.data.file_url);
      triggerAlert('success', 'Logo situs berhasil diunggah!');
    } catch (err) {
      console.error(err);
      setLogoUploadError('Gagal mengunggah logo situs.');
    } finally {
      setLogoUploadLoading(false);
    }
  };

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
        <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-3 animate-fade-in ${alertMsg.type === 'success'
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
        <div className="space-y-0 w-full">
          {/* Filter Tabs like ManageReferencesPage */}
          <div
            className="bg-white p-4 rounded-2xl border shadow-soft flex flex-wrap gap-2 mb-6"
            style={{ borderColor: 'var(--theme-border)' }}
          >
            {[
              { id: 'sejarah', label: 'Profil & Sejarah', icon: 'bi-clock-history' },
              { id: 'visimisi', label: 'Visi & Misi', icon: 'bi-eye-fill' },
              { id: 'struktur', label: 'Struktur & Staf', icon: 'bi-people-fill' },
              { id: 'footer', label: 'Pengaturan Footer', icon: 'bi-window-sidebar' },
              { id: 'banners', label: 'Banner Halaman', icon: 'bi-image-fill' },
            ].map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.label}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border flex items-center gap-2 ${isActive
                      ? 'bg-forest-green text-white border-forest-green shadow-sm'
                      : 'bg-white text-slate-700 border-gray-200 hover:bg-gray-50'
                    }`}
                >
                  <i className={`bi ${tab.icon} text-sm`} />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Center Editor Content Panel */}
          <section
            className="rounded-3xl border shadow-soft p-6 md:p-8 space-y-8 relative"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)'
            }}
          >
            {/* TAB SEJARAH */}
            {activeTab === 'sejarah' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-200 pb-4">
                  <h3 className="text-lg font-bold font-montserrat text-forest-green">Pengaturan Profil & Sejarah</h3>
                  <p className="text-xs text-gray-500 mt-1">Sesuaikan judul, paragraf narasi, dan gambar sampul Profil Prodi.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 items-start">
                  {/* Left Column: Form Fields */}
                  <div className="space-y-5">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Judul Sejarah / Profil</label>
                      <input
                        type="text"
                        name="heading"
                        value={sejarah.heading}
                        onChange={handleSejarahChange}
                        required
                        placeholder="Contoh: Sejarah Program Studi..."
                        className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-4 py-3 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                      />
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 border-b pb-2" style={{ borderColor: 'var(--theme-border)' }}>
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Paragraf Narasi</label>
                          <p className="text-[10px] text-gray-400 mt-0.5">Kelola narasi utama yang tampil di halaman Profil Prodi.</p>
                        </div>
                        <button
                          type="button"
                          onClick={addParagraph}
                          className="rounded-xl bg-forest-green px-3 py-2 text-[10px] font-bold text-white transition hover:bg-sage-green"
                        >
                          + Tambah Paragraf
                        </button>
                      </div>

                      {/* Scrollable paragraph list */}
                      <div className="max-h-[380px] overflow-y-auto pr-1.5 space-y-4 scrollbar-thin">
                        {sejarah.paragraphs?.map((p, index) => (
                          <div key={index} className="rounded-2xl border p-4 grid gap-3 sm:grid-cols-[30px_1fr] items-start bg-white" style={{ borderColor: 'var(--theme-border)' }}>
                            <span className="flex-shrink-0 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-mint-green text-forest-green text-[10px] font-bold">
                              P{index + 1}
                            </span>
                            <div className="space-y-2">
                              <textarea
                                value={p}
                                onChange={(e) => handleParagraphChange(index, e.target.value)}
                                rows={3}
                                placeholder={`Tulis narasi paragraf ke-${index + 1}...`}
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-slate-50 dark:bg-[var(--theme-input)] px-3 py-2.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] resize-y transition-all"
                              />
                              <button
                                type="button"
                                onClick={() => removeParagraph(index)}
                                className="text-[10px] font-semibold text-soft-red hover:text-red-600 flex items-center gap-1"
                              >
                                <i className="bi bi-trash3-fill"></i> Hapus Paragraf
                              </button>
                            </div>
                          </div>
                        ))}
                        {(!sejarah.paragraphs || sejarah.paragraphs.length === 0) && (
                          <div className="rounded-2xl border border-dashed p-6 text-center text-xs text-gray-400 bg-white" style={{ borderColor: 'var(--theme-border)' }}>
                            Belum ada paragraf. Tambahkan paragraf baru untuk memulai.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Sejarah Image Upload & Preview */}
                  <div className="space-y-5 rounded-3xl border p-5 bg-white" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block border-b pb-2" style={{ borderColor: 'var(--theme-border)' }}>Gambar Sampul Sejarah</label>
                    <div className="rounded-2xl bg-slate-50 border border-gray-200 overflow-hidden relative shadow-inner aspect-[16/10] flex items-center justify-center bg-white">
                      {sejarah.image_path ? (
                        <img src={sejarah.image_path} alt="Preview Sejarah" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-gray-300 gap-1.5">
                          <i className="bi bi-image text-3xl" />
                          <span className="text-[10px] text-gray-400">Belum ada gambar</span>
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="sejarah-image-upload-tab"
                        className="w-full text-center inline-block rounded-xl bg-forest-green px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-sage-green transition cursor-pointer shadow-sm"
                      >
                        {uploadLoading ? 'Mengunggah...' : 'Pilih Gambar'}
                      </label>
                      <input
                        id="sejarah-image-upload-tab"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadLoading}
                        onChange={handleImageUpload}
                      />
                      {sejarah.image_path && (
                        <button
                          type="button"
                          onClick={() => setSejarah(prev => ({ ...prev, image_path: '' }))}
                          className="w-full rounded-xl border border-red-100 px-4 py-2 text-xs font-bold text-red-500 hover:bg-red-50 transition bg-white"
                        >
                          Hapus Gambar
                        </button>
                      )}
                    </div>
                    {uploadError && <p className="text-[11px] text-soft-red mt-1">{uploadError}</p>}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Keterangan Gambar (Caption)</label>
                      <input
                        type="text"
                        name="image_caption"
                        value={sejarah.image_caption}
                        onChange={handleSejarahChange}
                        placeholder="Masukkan teks caption gambar..."
                        className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                      />
                    </div>
                    <div className="rounded-2xl bg-mint-green/10 border p-3 text-xs text-forest-green border-sage-green/20">
                      Direkomendasikan gambar landscape (16:9) demi estetika terbaik di halaman profil publik.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB VISI & MISI */}
            {activeTab === 'visimisi' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-200 pb-4">
                  <h3 className="text-lg font-bold font-montserrat text-forest-green">Pengaturan Visi & Misi</h3>
                  <p className="text-xs text-gray-500 mt-1">Atur visi program studi dan detail butir misi agar pesan organisasi lebih jelas.</p>
                </div>

                <div className="space-y-6">
                  {/* Visi */}
                  <div className="rounded-3xl border p-5 space-y-3" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Visi Utama Program Studi</label>
                    <textarea
                      value={visiMisi.visi}
                      onChange={handleVisiChange}
                      rows={3}
                      required
                      placeholder="Tulis visi lengkap di sini..."
                      className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-4 py-3 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] resize-y transition-all font-medium"
                    />
                  </div>

                  {/* Misi Accordion */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3 border-b pb-3.5" style={{ borderColor: 'var(--theme-border)' }}>
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Butir-Butir Misi</label>
                        <p className="text-[10px] text-gray-400 mt-0.5">Tambah, edit, atau urutkan misi yang mewakili tujuan prodi.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addMisi();
                          setExpandedMisiIdx(visiMisi.misi ? visiMisi.misi.length : 0);
                        }}
                        className="rounded-xl bg-forest-green px-3 py-2 text-[10px] font-bold text-white hover:bg-sage-green transition flex items-center gap-1"
                      >
                        <i className="bi bi-plus-lg"></i> Tambah Misi
                      </button>
                    </div>

                    <div className="space-y-3">
                      {visiMisi.misi?.map((m, index) => {
                        const isExpanded = expandedMisiIdx === index;
                        return (
                          <div key={index} className="rounded-2xl border overflow-hidden transition-all duration-200 bg-white" style={{ borderColor: 'var(--theme-border)' }}>
                            {/* Accordion Header */}
                            <div
                              onClick={() => setExpandedMisiIdx(isExpanded ? null : index)}
                              className="flex items-center justify-between p-3.5 cursor-pointer select-none hover:bg-slate-50 transition"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="flex-shrink-0 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-mint-green text-forest-green text-[10px] font-bold">
                                  {m.num || String(index + 1).padStart(2, '0')}
                                </span>
                                <span className="text-xs font-bold text-slate-700 truncate">
                                  {m.title || <span className="text-gray-400 italic">Misi baru tanpa judul</span>}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeMisi(index);
                                    if (expandedMisiIdx === index) {
                                      setExpandedMisiIdx(null);
                                    }
                                  }}
                                  className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition"
                                >
                                  <i className="bi bi-trash-fill text-xs" />
                                </button>
                                <span className="text-slate-400 p-0.5">
                                  <i className={`bi ${isExpanded ? 'bi-chevron-up' : 'bi-chevron-down'} text-xs`} />
                                </span>
                              </div>
                            </div>

                            {/* Accordion Content */}
                            {isExpanded && (
                              <div className="p-4 space-y-4 border-t" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                                <div className="grid gap-4 sm:grid-cols-[80px_1fr]">
                                  <div>
                                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Nomor</label>
                                    <input
                                      type="text"
                                      value={m.num}
                                      onChange={(e) => handleMisiChange(index, 'num', e.target.value)}
                                      className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-1.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Judul Misi</label>
                                    <input
                                      type="text"
                                      value={m.title}
                                      onChange={(e) => handleMisiChange(index, 'title', e.target.value)}
                                      required
                                      placeholder="Contoh: Menyelenggarakan pendidikan kelas dunia..."
                                      className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-1.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Penjabaran Misi</label>
                                  <textarea
                                    value={m.desc}
                                    onChange={(e) => handleMisiChange(index, 'desc', e.target.value)}
                                    required
                                    rows={3}
                                    placeholder="Tuliskan penjabaran misi secara rinci..."
                                    className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-4 py-2.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] resize-y transition-all"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {(!visiMisi.misi || visiMisi.misi.length === 0) && (
                        <div className="rounded-2xl border border-dashed p-6 text-center text-xs text-gray-400 bg-white" style={{ borderColor: 'var(--theme-border)' }}>
                          Belum ada misi. Tambahkan butir misi untuk melengkapi visi.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB STRUKTUR & STAF (MASTER-DETAIL) */}
            {activeTab === 'struktur' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-200 pb-4">
                  <h3 className="text-lg font-bold font-montserrat text-forest-green">Pengaturan Struktur & Staf</h3>
                  <p className="text-xs text-gray-500 mt-1">Kelola daftar dosen dan staf pendukung yang tampil di halaman Profil Prodi.</p>
                </div>

                {staffList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-3xl bg-slate-50/50" style={{ borderColor: 'var(--theme-border)' }}>
                    <i className="bi bi-people text-4xl text-gray-300 mb-3" />
                    <p className="text-xs text-gray-500 mb-4">Belum ada personil terdaftar.</p>
                    <button
                      type="button"
                      onClick={addStaff}
                      className="rounded-xl bg-forest-green px-4 py-2 text-xs font-bold text-white transition hover:bg-sage-green"
                    >
                      + Tambah Personil Baru
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
                    {/* Left: Master List */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--theme-border)' }}>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Daftar Tim ({staffList.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            addStaff();
                            setSelectedStaffIdx(staffList.length);
                          }}
                          className="rounded-xl bg-forest-green/10 hover:bg-forest-green/20 px-2.5 py-1.5 text-[10px] font-bold text-forest-green transition flex items-center gap-1 border-0"
                        >
                          <i className="bi bi-plus-lg"></i> Tambah
                        </button>
                      </div>

                      <div className="max-h-[480px] overflow-y-auto pr-1 space-y-2 scrollbar-thin">
                        {staffList.map((r, idx) => {
                          const isSelected = selectedStaffIdx === idx;
                          return (
                            <div
                              key={idx}
                              onClick={() => setSelectedStaffIdx(idx)}
                              className={`flex items-center gap-3 p-3 rounded-2xl border transition-all duration-150 cursor-pointer select-none ${isSelected
                                  ? 'border-forest-green shadow-sm'
                                  : 'border-transparent hover:bg-slate-200/30'
                                }`}
                              style={{
                                backgroundColor: isSelected ? 'var(--theme-surface-raised)' : 'transparent'
                              }}
                            >
                              <div className="w-10 h-10 rounded-xl overflow-hidden border border-gray-200 bg-white flex-shrink-0 flex items-center justify-center">
                                {r.photo_path ? (
                                  <img src={r.photo_path} alt={r.name} className="w-full h-full object-cover" />
                                ) : (
                                  <i className="bi bi-person text-lg text-gray-300" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-slate-800 truncate">{r.name || 'Tanpa Nama'}</p>
                                <p className="text-[9px] text-slate-500 truncate">{r.title || 'Jabatan belum diatur'}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right: Details Form */}
                    {selectedStaffIdx !== null && staffList[selectedStaffIdx] && (
                      <div className="rounded-3xl border p-5 space-y-5 shadow-sm" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                        <div className="flex justify-between items-center border-b pb-3" style={{ borderColor: 'var(--theme-border)' }}>
                          <div>
                            <h4 className="text-xs font-bold text-forest-green">Edit Detail Personil</h4>
                            <p className="text-[9px] text-gray-500 mt-0.5">Ubah informasi biodata, pendidikan, dan foto.</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              removeStaff(selectedStaffIdx);
                              if (selectedStaffIdx >= staffList.length - 1) {
                                setSelectedStaffIdx(Math.max(0, staffList.length - 2));
                              }
                            }}
                            className="rounded-xl border border-red-100 bg-white hover:bg-red-50 px-3 py-1.5 text-[10px] font-bold text-red-500 transition cursor-pointer"
                          >
                            <i className="bi bi-trash-fill mr-1"></i> Hapus
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-[110px_1fr] gap-5 items-start">
                          {/* Staff Avatar Upload */}
                          <div className="flex flex-col items-center gap-3">
                            <div className="w-24 h-24 rounded-2xl border border-gray-200 bg-white overflow-hidden flex items-center justify-center shadow-inner relative group">
                              {staffList[selectedStaffIdx].photo_path ? (
                                <img src={staffList[selectedStaffIdx].photo_path} alt="Foto Profil" className="w-full h-full object-cover" />
                              ) : (
                                <i className="bi bi-person-fill text-4xl text-gray-300" />
                              )}
                            </div>

                            <label
                              htmlFor={`staff-photo-${selectedStaffIdx}`}
                              className="rounded-xl bg-forest-green px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white hover:bg-sage-green transition cursor-pointer text-center"
                            >
                              Upload Foto
                            </label>
                            <input
                              id={`staff-photo-${selectedStaffIdx}`}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleStaffPhotoUpload(selectedStaffIdx, e)}
                            />
                          </div>

                          {/* Staff Basic Form fields */}
                          <div className="grid gap-4 sm:grid-cols-2 w-full">
                            <div>
                              <label className="text-[9px] text-gray-400 uppercase tracking-wider mb-1 block">Nama Lengkap</label>
                              <input
                                type="text"
                                value={staffList[selectedStaffIdx].name || ''}
                                onChange={(e) => handleStaffChange(selectedStaffIdx, 'name', e.target.value)}
                                placeholder="Nama beserta gelar akademik..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] text-gray-400 uppercase tracking-wider mb-1 block">Jabatan / Fungsional</label>
                              <input
                                type="text"
                                value={staffList[selectedStaffIdx].title || ''}
                                onChange={(e) => handleStaffChange(selectedStaffIdx, 'title', e.target.value)}
                                placeholder="Contoh: Sekretaris Program Studi..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] text-gray-400 uppercase tracking-wider mb-1 block">Kategori</label>
                              <select
                                value={staffList[selectedStaffIdx].category || 'Dosen'}
                                onChange={(e) => handleStaffChange(selectedStaffIdx, 'category', e.target.value)}
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              >
                                <option value="Dosen">Dosen</option>
                                <option value="Staf">Staf Pendukung</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[9px] text-gray-400 uppercase tracking-wider mb-1 block">Pekerjaan Utama</label>
                              <input
                                type="text"
                                value={staffList[selectedStaffIdx].pekerjaan || ''}
                                onChange={(e) => handleStaffChange(selectedStaffIdx, 'pekerjaan', e.target.value)}
                                placeholder="Contoh: Dosen & Peneliti Rantai Pasok..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Education Fields Grid */}
                        <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--theme-border)' }}>
                          <label className="text-[9px] text-gray-400 uppercase tracking-wider block">Riwayat Pendidikan Tinggi</label>
                          <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                              <label className="text-[9px] text-gray-500 mb-1 block">Sarjana (S1)</label>
                              <input
                                type="text"
                                value={staffList[selectedStaffIdx].s1 || ''}
                                onChange={(e) => handleStaffChange(selectedStaffIdx, 's1', e.target.value)}
                                placeholder="S1 Teknik Industri, ITB..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] text-gray-500 mb-1 block">Magister (S2)</label>
                              <input
                                type="text"
                                value={staffList[selectedStaffIdx].s2 || ''}
                                onChange={(e) => handleStaffChange(selectedStaffIdx, 's2', e.target.value)}
                                placeholder="S2 Logistik, Tokyo Tech..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] text-gray-500 mb-1 block">Doktor (S3)</label>
                              <input
                                type="text"
                                value={staffList[selectedStaffIdx].s3 || ''}
                                onChange={(e) => handleStaffChange(selectedStaffIdx, 's3', e.target.value)}
                                placeholder="S3 Supply Chain, MIT..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Biography/Focus TextArea */}
                        <div>
                          <label className="text-[9px] text-gray-400 uppercase tracking-wider mb-1.5 block">Deskripsi Singkat / Fokus Riset</label>
                          <textarea
                            value={staffList[selectedStaffIdx].deskripsi || ''}
                            onChange={(e) => handleStaffChange(selectedStaffIdx, 'deskripsi', e.target.value)}
                            rows={3}
                            placeholder="Tuliskan spesifikasi bidang keahlian atau deskripsi riset singkat..."
                            className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-4 py-2.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] resize-y transition-all"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB PENGATURAN FOOTER & KONTAK */}
            {activeTab === 'footer' && (
              <div className="space-y-8 animate-fade-in">
                <div className="border-b border-gray-200 pb-4">
                  <h3 className="text-lg font-bold font-montserrat text-forest-green">Pengaturan Footer & Kontak</h3>
                  <p className="text-xs text-gray-500 mt-1">Atur logo, kontak, partner kerja sama, dan tautan sosial media footer publik.</p>
                </div>

                {/* 2-Column layout for contact details & socials */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Column 1: Logo & Kontak */}
                  <div className="rounded-3xl border p-5 space-y-5 bg-white dark:bg-[var(--theme-surface-raised)]" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                    <div className="flex items-center gap-3 text-xs font-bold text-forest-green dark:text-[var(--theme-accent-strong)] border-b pb-3" style={{ borderColor: 'var(--theme-border)' }}>
                      <i className="bi bi-building"></i>
                      <span>Logo & Informasi Kontak</span>
                    </div>

                    {/* Logo Section */}
                    <div className="grid grid-cols-[72px_1fr] gap-4 items-center">
                      <div className="h-16 w-16 rounded-2xl border bg-white dark:bg-[var(--theme-input)] flex items-center justify-center overflow-hidden p-1 shadow-inner" style={{ borderColor: 'var(--theme-border)' }}>
                        {siteLogo ? (
                          <img src={siteLogo} alt="Logo" className="max-h-full max-w-full object-contain" />
                        ) : (
                          <i className="bi bi-image text-2xl text-gray-300"></i>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex gap-2">
                          <label
                            htmlFor="site-logo-upload-footer"
                            className={`px-3 py-1.5 text-[9px] font-bold rounded-xl uppercase tracking-wider cursor-pointer ${logoUploadLoading ? 'bg-gray-200 text-gray-400' : 'bg-forest-green text-white hover:bg-sage-green'}`}
                          >
                            {logoUploadLoading ? '...' : 'Upload Logo'}
                          </label>
                          <input
                            id="site-logo-upload-footer"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleLogoUpload}
                            disabled={logoUploadLoading}
                          />
                          {siteLogo && (
                            <button
                              type="button"
                              onClick={() => setLocalSiteLogo('')}
                              className="px-3 py-1.5 text-[9px] font-bold rounded-xl border border-red-150 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 bg-white dark:bg-transparent"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                        <p className="text-[9px] text-[var(--theme-text-soft)]">Rasio 1:1 direkomendasikan.</p>
                      </div>
                    </div>

                    {/* Contact Fields */}
                    <div className="space-y-4">
                      <div>
                        <label className="text-[9px] text-[var(--theme-text-soft)] uppercase tracking-wider mb-1 block">Alamat Sekretariat</label>
                        <textarea
                          name="address"
                          value={footerContact.address || ''}
                          onChange={handleContactChange}
                          rows={3}
                          placeholder="Alamat lengkap gedung dan ruangan sekretariat prodi..."
                          className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] resize-y transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-[var(--theme-text-soft)] uppercase tracking-wider mb-1 block">Email Resmi</label>
                        <input
                          type="email"
                          name="email"
                          value={footerContact.email || ''}
                          onChange={handleContactChange}
                          placeholder="contoh@universitas.ac.id"
                          className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Social Media */}
                  <div className="rounded-3xl border p-5 space-y-5 bg-white dark:bg-[var(--theme-surface-raised)]" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                    <div className="flex items-center gap-3 text-xs font-bold text-forest-green dark:text-[var(--theme-accent-strong)] border-b pb-3" style={{ borderColor: 'var(--theme-border)' }}>
                      <i className="bi bi-share-fill"></i>
                      <span>Tautan Sosial Media</span>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="text-[9px] text-[var(--theme-text-soft)] uppercase tracking-wider mb-1 block flex items-center gap-1.5">
                          <i className="bi bi-instagram text-pink-500 text-sm" /> Instagram
                        </label>
                        <input
                          type="text"
                          name="instagram"
                          value={footerSocials.instagram || ''}
                          onChange={handleSocialChange}
                          placeholder="https://instagram.com/akun-prodi"
                          className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-[var(--theme-text-soft)] uppercase tracking-wider mb-1 block flex items-center gap-1.5">
                          <i className="bi bi-tiktok text-black dark:text-white text-sm" /> TikTok
                        </label>
                        <input
                          type="text"
                          name="tiktok"
                          value={footerSocials.tiktok || ''}
                          onChange={handleSocialChange}
                          placeholder="https://tiktok.com/@akun-prodi"
                          className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-[var(--theme-text-soft)] uppercase tracking-wider mb-1 block flex items-center gap-1.5">
                          <i className="bi bi-facebook text-blue-600 text-sm" /> Facebook
                        </label>
                        <input
                          type="text"
                          name="facebook"
                          value={footerSocials.facebook || ''}
                          onChange={handleSocialChange}
                          placeholder="https://facebook.com/halaman-prodi"
                          className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-[var(--theme-text-soft)] uppercase tracking-wider mb-1 block flex items-center gap-1.5">
                          <i className="bi bi-whatsapp text-emerald-500 text-sm" /> WhatsApp (Nomor/Link Chat)
                        </label>
                        <input
                          type="text"
                          name="whatsapp"
                          value={footerSocials.whatsapp || ''}
                          onChange={handleSocialChange}
                          placeholder="https://wa.me/628123456789"
                          className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-2 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Partners Section in a Grid */}
                <div className="rounded-3xl border p-5 space-y-5" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--theme-border)' }}>
                    <div className="flex items-center gap-3 text-xs font-bold text-forest-green dark:text-[var(--theme-accent-strong)]">
                      <i className="bi bi-handshake-fill"></i>
                      <span>Partner Kerja Sama</span>
                    </div>
                    <button
                      type="button"
                      onClick={addPartner}
                      className="rounded-xl bg-forest-green hover:bg-sage-green px-4 py-2 text-xs font-bold text-white transition flex items-center gap-1 border-0 cursor-pointer"
                    >
                      <i className="bi bi-plus-lg"></i> Tambah Partner
                    </button>
                  </div>

                  {footerPartners.length === 0 ? (
                    <p className="text-xs text-[var(--theme-text-soft)] py-6 text-center">Belum ada partner terdaftar. Tambahkan partner untuk menampilkan logo kerja sama.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {footerPartners.map((partner, idx) => (
                        <div key={idx} className="rounded-2xl border bg-white dark:bg-[var(--theme-surface)] p-4 space-y-3 relative group" style={{ borderColor: 'var(--theme-border)' }}>
                          <button
                            type="button"
                            onClick={() => removePartner(idx)}
                            className="absolute top-2.5 right-2.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 p-1.5 rounded-xl transition border-0 cursor-pointer bg-transparent"
                            title="Hapus Partner"
                          >
                            <i className="bi bi-trash-fill text-xs"></i>
                          </button>

                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-[var(--theme-border)] bg-gray-50 dark:bg-[var(--theme-input)] flex items-center justify-center flex-shrink-0">
                              {partner.logo_path ? (
                                <img src={partner.logo_path} alt={partner.name} className="w-full h-full object-contain p-1" />
                              ) : (
                                <i className="bi bi-image text-gray-300 text-lg" />
                              )}
                            </div>

                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex flex-wrap gap-1.5">
                                <label
                                  htmlFor={`partner-logo-footer-${idx}`}
                                  className={`inline-flex items-center gap-1 rounded-xl bg-forest-green hover:bg-sage-green text-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer shadow-sm ${partnerUploadLoading[idx] ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                  {partnerUploadLoading[idx] ? (
                                    <div className="w-2.5 h-2.5 border border-white border-t-transparent rounded-full animate-spin"></div>
                                  ) : (
                                    <i className="bi bi-cloud-arrow-up-fill" />
                                  )}
                                  <span>{partnerUploadLoading[idx] ? 'Uploading...' : 'Pilih Logo'}</span>
                                </label>
                                <input
                                  id={`partner-logo-footer-${idx}`}
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => handlePartnerLogoUpload(idx, e)}
                                  disabled={partnerUploadLoading[idx]}
                                />
                                {partner.logo_path && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePartnerLogo(idx)}
                                    className="rounded-xl border border-red-150 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 px-3 py-1.5 text-[10px] font-bold transition flex items-center gap-1 cursor-pointer bg-white dark:bg-transparent"
                                  >
                                    Hapus Logo
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div>
                              <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Nama Instansi</label>
                              <input
                                type="text"
                                value={partner.name || ''}
                                onChange={(e) => handlePartnerChange(idx, 'name', e.target.value)}
                                placeholder="Nama partner..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-1.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Link Tautan</label>
                              <input
                                type="text"
                                value={partner.url || ''}
                                onChange={(e) => handlePartnerChange(idx, 'url', e.target.value)}
                                placeholder="https://..."
                                className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-1.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB BANNER HALAMAN */}
            {activeTab === 'banners' && (
              <div className="space-y-6 animate-fade-in">
                <div className="border-b border-gray-200 pb-4">
                  <h3 className="text-lg font-bold font-montserrat text-forest-green">Banner Halaman Utama</h3>
                  <p className="text-xs text-gray-500 mt-1">Upload gambar hero banner untuk menghiasi halaman utama publik.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {[
                    { key: 'home', label: 'Beranda Utama', icon: 'bi-house-fill', desc: 'Hero pada halaman Beranda' },
                    { key: 'news', label: 'Berita & Info', icon: 'bi-newspaper', desc: 'Banner hero halaman Berita' },
                    { key: 'gallery', label: 'Galeri Publik', icon: 'bi-images', desc: 'Banner hero halaman Galeri' },
                    { key: 'about', label: 'Profil Prodi', icon: 'bi-building', desc: 'Banner hero halaman Profil' },
                    { key: 'portfolio', label: 'Portfolio', icon: 'bi-collection-fill', desc: 'Banner hero halaman Portfolio' },
                  ].map(({ key, label, icon, desc }) => (
                    <div key={key} className="rounded-2xl border p-4 flex flex-col justify-between bg-white" style={{ backgroundColor: 'var(--theme-surface-raised)', borderColor: 'var(--theme-border)' }}>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 border-b pb-2.5" style={{ borderColor: 'var(--theme-border)' }}>
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-forest-green/10 text-forest-green text-sm flex-shrink-0">
                            <i className={`bi ${icon}`} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">{label}</p>
                            <p className="text-[9px] text-gray-400 truncate">{desc}</p>
                          </div>
                        </div>

                        {/* Image preview box */}
                        <div className="w-full aspect-[16/7] rounded-xl overflow-hidden border border-gray-200 bg-slate-50 relative flex items-center justify-center shadow-inner group">
                          {pageBanners[key] ? (
                            <img src={pageBanners[key]} alt={`Preview ${label}`} className="w-full h-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-gray-300 gap-1">
                              <i className="bi bi-image text-xl" />
                              <span className="text-[9px] text-gray-400">Belum ada banner</span>
                            </div>
                          )}
                        </div>

                        {/* URL input */}
                        <div>
                          <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-1">URL Gambar (Opsional)</label>
                          <input
                            type="text"
                            value={pageBanners[key] || ''}
                            onChange={(e) => setPageBanners(prev => ({ ...prev, [key]: e.target.value }))}
                            placeholder="https://..."
                            className="w-full rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-white dark:bg-[var(--theme-input)] px-3 py-1.5 text-xs text-[var(--theme-text)] outline-none focus:border-forest-green dark:focus:border-[var(--theme-accent)] transition-all"
                          />
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex gap-2 mt-4 pt-3 border-t" style={{ borderColor: 'var(--theme-border)' }}>
                        <label
                          htmlFor={`banner-upload-grid-${key}`}
                          className={`flex-1 text-center rounded-lg px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide transition cursor-pointer flex items-center justify-center gap-1 ${bannerUploadLoading[key]
                              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                              : 'bg-forest-green hover:bg-sage-green text-white'
                            }`}
                        >
                          {bannerUploadLoading[key] ? (
                            <div className="w-2.5 h-2.5 border border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <i className="bi bi-cloud-arrow-up-fill" />
                          )}
                          <span>Upload</span>
                        </label>
                        <input
                          id={`banner-upload-grid-${key}`}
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
                            className="px-2.5 py-1.5 text-[10px] font-bold rounded-lg border border-red-100 text-red-500 hover:bg-red-50 bg-white"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

    </div>
  );
}
