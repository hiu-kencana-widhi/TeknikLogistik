import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

const STANDARD_FIELDS = [
  { id: 'nama_lengkap', label: 'Nama Lengkap', default_user_field: 'name', type: 'text' },
  { id: 'nim', label: 'NIM', default_user_field: 'nim', type: 'text' },
  { id: 'angkatan', label: 'Angkatan', default_user_field: 'angkatan', type: 'text' },
  { id: 'program_studi', label: 'Program Studi', default_user_field: 'program_studi', type: 'text' },
  { id: 'phone', label: 'Nomor HP', default_user_field: 'phone', type: 'text' },
  { id: 'alamat', label: 'Alamat', default_user_field: 'address', type: 'text' },
  { id: 'keperluan', label: 'Keperluan', type: 'text' },
  { id: 'nama_instansi', label: 'Nama Instansi/Tujuan', type: 'text' },
  { id: 'nama_perusahaan', label: 'Nama Perusahaan/Penerima', type: 'text' },
  { id: 'alamat_perusahaan', label: 'Alamat Perusahaan', type: 'text' },
  { id: 'posisi_magang', label: 'Posisi Magang', type: 'text' },
  { id: 'tanggal_mulai', label: 'Tanggal Mulai', type: 'date' },
  { id: 'tanggal_selesai', label: 'Tanggal Selesai', type: 'date' },
];

export default function ManageJenisSuratPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('list'); // 'list', 'create', 'edit'
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [selectedFields, setSelectedFields] = useState([]);

  // Form states
  const [formData, setFormData] = useState({
    kode_surat: '',
    nama_surat: '',
    deskripsi: '',
    template_html: '',
    is_aktif: true,
  });

  const [formErrors, setFormErrors] = useState<any>({});
  const [formLoading, setFormLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);

  const compilePreview = (html, fieldsStr) => {
    if (!html) return '';
    let compiled = html;

    const today = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    
    // Replace general variables
    compiled = compiled.replace(/{nomor_surat}/g, 'S-KET-AKTIF/045/062026');
    compiled = compiled.replace(/{{nomor_surat}}/g, 'S-KET-AKTIF/045/062026');
    compiled = compiled.replace(/{tanggal_surat}/g, today);
    compiled = compiled.replace(/{{tanggal_surat}}/g, today);

    // Try parsing fields schema to replace custom fields with placeholders
    try {
      const fields = JSON.parse(fieldsStr);
      if (Array.isArray(fields)) {
        fields.forEach(field => {
          const key = field.name;
          const label = field.label || key;
          
          let dummyVal = `[${label}]`;
          if (field.type === 'date') {
            dummyVal = today;
          }
          
          const regex1 = new RegExp(`{{${key}}}`, 'g');
          const regex2 = new RegExp(`{{ ${key} }}`, 'g');
          compiled = compiled.replace(regex1, dummyVal).replace(regex2, dummyVal);
        });
      }
    } catch (e) {
      // If parsing fails, we just render as is
    }

    return compiled;
  };

  // Fetch templates
  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/jenis-surat');
      setTemplates(response.data.data);
    } catch (error) {
      console.error('Error fetching letter templates:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleOpenCreateModal = () => {
    setIsEditMode(false);
    setSelectedTemplateId(null);
    setFormData({
      kode_surat: '',
      nama_surat: '',
      deskripsi: '',
      template_html: getDefaultHtmlTemplate(),
      is_aktif: true,
    });
    setSelectedFields(['nama_lengkap', 'nim', 'program_studi', 'keperluan']);
    setFormErrors({});
    setView('create');
  };

  const handleOpenEditModal = (template) => {
    setIsEditMode(true);
    setSelectedTemplateId(template.id);
    setFormData({
      kode_surat: template.kode_surat,
      nama_surat: template.nama_surat,
      deskripsi: template.deskripsi || '',
      template_html: template.template_html,
      is_aktif: template.is_aktif === 1 || template.is_aktif === true,
    });
    
    // Map required fields to checkbox state
    let initialFields = [];
    if (Array.isArray(template.field_diperlukan)) {
      initialFields = template.field_diperlukan.map(f => typeof f === 'object' ? f.name : f);
    } else {
      try {
        const parsed = JSON.parse(template.field_diperlukan);
        if (Array.isArray(parsed)) {
          initialFields = parsed.map(f => typeof f === 'object' ? f.name : f);
        }
      } catch (e) {}
    }
    setSelectedFields(initialFields);
    setFormErrors({});
    setView('edit');
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleToggleStatus = async (id) => {
    try {
      const response = await api.patch(`/admin/jenis-surat/${id}/status`);
      setTemplates(prev => prev.map(t => t.id === id ? response.data.data : t));
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      setTimeout(() => setAlertMsg(null), 4000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal mengubah status keaktifan.' });
    }
  };

  const handleDeleteTemplate = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus template surat ini secara permanen?')) return;

    try {
      const response = await api.delete(`/admin/jenis-surat/${id}`);
      setTemplates(prev => prev.filter(t => t.id !== id));
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      setTimeout(() => setAlertMsg(null), 4000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menghapus template. Kemungkinan masih ada permohonan yang mereferensikannya.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormErrors({});

    // Map checkboxes array of strings to full JSON field schema objects array
    const fieldDiperlukan = selectedFields.map(fieldId => {
      const matched = STANDARD_FIELDS.find(f => f.id === fieldId);
      if (matched) {
        return {
          name: matched.id,
          label: matched.label,
          type: matched.type || 'text',
          required: true,
          ...(matched.default_user_field ? { default_user_field: matched.default_user_field } : {})
        };
      }
      return { name: fieldId, label: fieldId.replace('_', ' '), type: 'text', required: true };
    });

    const payload = {
      kode_surat: formData.kode_surat,
      nama_surat: formData.nama_surat,
      deskripsi: formData.deskripsi,
      template_html: formData.template_html,
      field_diperlukan: fieldDiperlukan,
      is_aktif: formData.is_aktif ? 1 : 0,
    };

    try {
      let response;
      if (isEditMode) {
        response = await api.put(`/admin/jenis-surat/${selectedTemplateId}`, payload);
      } else {
        response = await api.post('/admin/jenis-surat', payload);
      }

      setView('list');
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      fetchTemplates();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      if (error.response && error.response.status === 422) {
        setFormErrors(error.response.data.errors || {});
      } else {
        setAlertMsg({ type: 'error', text: 'Terjadi kesalahan pada server saat memproses data.' });
      }
    } finally {
      setFormLoading(false);
    }
  };

  const getDefaultHtmlTemplate = () => {
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Surat Keterangan</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            font-size: 12pt;
            line-height: 1.6;
            margin: 2cm 2cm 2cm 2cm;
            color: #000;
        }
        .kop-surat {
            text-align: center;
            border-bottom: 3px double #123326;
            padding-bottom: 10px;
            margin-bottom: 25px;
        }
        .kop-logo {
            font-size: 20pt;
            font-weight: bold;
            color: #123326;
            margin: 0;
        }
        .kop-sub {
            font-size: 10pt;
            color: #2D6A4F;
            margin: 5px 0 0 0;
            font-style: italic;
        }
        .judul-surat {
            text-align: center;
            font-weight: bold;
            font-size: 14pt;
            text-decoration: underline;
            margin-bottom: 5px;
        }
        .nomor-surat {
            text-align: center;
            font-size: 11pt;
            margin-bottom: 35px;
        }
        .paragraf {
            text-align: justify;
            text-indent: 1cm;
            margin-bottom: 20px;
        }
        .tanda-tangan {
            float: right;
            width: 50%;
            text-align: center;
            margin-top: 40px;
        }
    </style>
</head>
<body>
    <div class="kop-surat">
        <div class="kop-logo">PROGRAM STUDI TEKNIK LOGISTIK</div>
        <div class="kop-sub">Gedung Teknik Logistik Lt.2, Kampus Politeknik</div>
    </div>

    <div class="judul-surat">SURAT KETERANGAN BEBAS MASALAH</div>
    <div class="nomor-surat">Nomor: {nomor_surat}</div>

    <div class="paragraf">
        Dengan ini diterangkan bahwa mahasiswa bernama <strong>{{nama_lengkap}}</strong> NIM <strong>{{nim}}</strong>, angkatan dari program studi <strong>{{program_studi}}</strong> terdaftar aktif and tidak memiliki masalah akademik.
    </div>

    <div class="paragraf">
        Surat keterangan ini diberikan untuk keperluan: {{keperluan}}.
    </div>

    <div class="tanda-tangan">
        Semarang, {tanggal_surat}<br>
        Ketua Program Studi,<br><br><br><br>
        <strong>Dr. Ir. Aldi Pratama, M.T.</strong>
    </div>
</body>
</html>`;
  };

  const getPreviewFieldsStr = () => {
    const fields = selectedFields.map(fieldId => {
      const matched = STANDARD_FIELDS.find(f => f.id === fieldId);
      return matched ? { name: matched.id, label: matched.label, type: matched.type } : { name: fieldId, label: fieldId };
    });
    return JSON.stringify(fields);
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text">
      
      {/* Tampilan Daftar Template */}
      {view === 'list' ? (
        <div className="space-y-6 animate-fade-in">
          {/* Page Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
            <div>
              <h1 className="text-2xl font-montserrat font-bold text-forest-green tracking-tight">Kelola Template Surat</h1>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Kelola draft template dokumen resmi (kop, layout HTML, CSS) dan susun skema input form dinamis untuk warga.
              </p>
            </div>
            <button
              onClick={handleOpenCreateModal}
              className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm hover:scale-[1.02] transition-all duration-205 cursor-pointer self-start sm:self-center"
            >
              <i className="bi bi-plus-lg mr-1.5"></i> Tambah Jenis Surat
            </button>
          </div>

          {alertMsg && (
            <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-3 animate-fade-in ${
              alertMsg.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-250/55' 
                : 'bg-rose-50 text-rose-800 border-rose-250/55'
            }`}>
              <span>{alertMsg.text}</span>
            </div>
          )}

          {/* Grid List templates */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-pulse">
              {[1, 2, 3].map(n => (
                <div key={n} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-40"></div>
              ))}
            </div>
          ) : templates.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-150 shadow-sm text-center text-slate-400 text-xs">
              Belum ada template surat yang terdaftar. Buat baru dengan tombol di atas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {templates.map(template => (
                <div
                  key={template.id}
                  className="bg-white p-6 rounded-2xl border border-slate-150 shadow-sm hover:shadow-md transition-all duration-205 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-slate-50 text-slate-650 border border-slate-200/50">
                        {template.kode_surat}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        template.is_aktif
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {template.is_aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <h3 className="font-montserrat font-bold text-forest-green text-lg mb-2 leading-snug">
                      {template.nama_surat}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed mb-4 font-medium">
                      {template.deskripsi || 'Tidak ada deskripsi.'}
                    </p>

                    <div className="mb-4">
                      <small className="text-slate-400 block mb-1.5 font-bold uppercase tracking-wider text-[9px]">Field Diperlukan:</small>
                      <div className="flex flex-wrap gap-1">
                        {template.field_diperlukan && (
                          Array.isArray(template.field_diperlukan) ? template.field_diperlukan : []
                        ).map(field => {
                          const label = typeof field === 'object' ? field.label : field.replace('_', ' ');
                          const name = typeof field === 'object' ? field.name : field;
                          return (
                            <span key={name} className="px-2 py-0.5 rounded text-[9.5px] bg-slate-50 text-slate-600 border border-slate-200/50 font-medium">
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleToggleStatus(template.id)}
                        className="px-3 py-1.5 border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                      >
                        {template.is_aktif ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button
                        onClick={() => handleOpenEditModal(template)}
                        className="px-3 py-1.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <button
                      onClick={() => handleDeleteTemplate(template.id)}
                      className="px-3 py-1.5 border border-red-200 text-red-650 hover:bg-red-50 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Tampilan Form Baru (Tambah / Edit Template) */
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col gap-1.5 border-b border-slate-200/80 pb-5">
            <button 
              onClick={() => setView('list')}
              className="text-xs font-bold text-slate-400 hover:text-sage-green flex items-center gap-1 transition-colors cursor-pointer w-fit"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Kembali ke Daftar</span>
            </button>
            <h1 className="text-2xl font-montserrat font-bold text-forest-green mt-2 tracking-tight">
              {view === 'create' ? 'Buat Jenis Surat Baru' : `Edit Jenis Surat: ${formData.nama_surat}`}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Konfigurasi kode, nama, deskripsi, variabel input, dan markup HTML dokumen resmi.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Kode Surat */}
                <div className="md:col-span-4">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Kode Surat</label>
                  <input
                    type="text"
                    name="kode_surat"
                    value={formData.kode_surat}
                    onChange={handleInputChange}
                    required
                    placeholder="MISAL: SKU, SKTM, SKD"
                    className={`w-full px-3.5 py-2.5 bg-slate-50 border ${formErrors.kode_surat ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20'} rounded-xl text-sm font-medium outline-none transition-all`}
                  />
                  {formErrors.kode_surat && (
                    <span className="text-[10px] text-red-500 font-semibold mt-1.5 block">{formErrors.kode_surat[0]}</span>
                  )}
                </div>

                {/* Nama Surat */}
                <div className="md:col-span-8">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Nama Surat</label>
                  <input
                    type="text"
                    name="nama_surat"
                    value={formData.nama_surat}
                    onChange={handleInputChange}
                    required
                    placeholder="Contoh: Surat Keterangan Usaha"
                    className={`w-full px-3.5 py-2.5 bg-slate-50 border ${formErrors.nama_surat ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20'} rounded-xl text-sm font-medium outline-none transition-all`}
                  />
                  {formErrors.nama_surat && (
                    <span className="text-[10px] text-red-500 font-semibold mt-1.5 block">{formErrors.nama_surat[0]}</span>
                  )}
                </div>

                {/* Deskripsi Singkat */}
                <div className="md:col-span-12">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Deskripsi Singkat</label>
                  <textarea
                    name="deskripsi"
                    value={formData.deskripsi}
                    onChange={handleInputChange}
                    rows={2}
                    placeholder="Menerangkan kegunaan surat ini..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm font-medium outline-none transition-all resize-none"
                  />
                </div>

                {/* Pilih Field yang Diperlukan Checklist */}
                <div className="md:col-span-12">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Pilih Field yang Diperlukan</label>
                  <div className="p-5 border border-slate-200 rounded-xl bg-slate-50/50">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {STANDARD_FIELDS.map(field => (
                        <label key={field.id} className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none hover:text-forest-green transition-colors">
                          <input
                            type="checkbox"
                            checked={selectedFields.includes(field.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedFields(prev => [...prev, field.id]);
                              } else {
                                setSelectedFields(prev => prev.filter(id => id !== field.id));
                              }
                            }}
                            className="w-4 h-4 text-sage-green focus:ring-sage-green border-slate-350 rounded cursor-pointer"
                          />
                          <span>{field.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <small className="text-slate-400 text-[10.5px] mt-2 block font-medium">* Field yang dipilih akan otomatis muncul di form pengajuan warga.</small>
                </div>

                {/* Template HTML (Textarea & Live Preview) */}
                <div className="md:col-span-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Textarea Editor */}
                  <div className="lg:col-span-6 flex flex-col space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                      Template HTML (Gunakan placeholder {`{field}`} atau double braces {`{{field}}`})
                    </label>
                    <textarea
                      name="template_html"
                      value={formData.template_html}
                      onChange={handleInputChange}
                      required
                      rows={16}
                      className={`w-full p-4 bg-slate-50 border ${formErrors.template_html ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20'} rounded-2xl text-xs font-mono outline-none transition-all resize-y h-[420px]`}
                      placeholder="<html>... {nama_lengkap} ...</html>"
                    />
                    {formErrors.template_html && (
                      <span className="text-[10px] text-red-500 font-semibold mt-1.5 block">{formErrors.template_html[0]}</span>
                    )}
                  </div>

                  {/* Live HTML Preview */}
                  <div className="lg:col-span-6 flex flex-col space-y-1">
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Pratinjau Surat (Live)</label>
                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex-grow min-h-[350px] lg:h-[420px] overflow-hidden flex flex-col">
                      <iframe
                        srcDoc={compilePreview(formData.template_html, getPreviewFieldsStr())}
                        title="Letter Template HTML Preview"
                        className="w-full flex-grow bg-white border border-slate-200 rounded-xl shadow-sm min-h-[300px]"
                      />
                    </div>
                  </div>
                </div>

                {/* Status Dropdown */}
                <div className="md:col-span-4">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Status</label>
                  <select
                    name="is_aktif"
                    value={formData.is_aktif ? '1' : '0'}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_aktif: e.target.value === '1' }))}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-sage-green rounded-xl text-sm font-semibold text-slate-700 outline-none transition-all cursor-pointer"
                  >
                    <option value="1">Aktif</option>
                    <option value="0">Nonaktif</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-5 border-t border-slate-100 flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="px-5 py-2.5 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  {formLoading && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  )}
                  <span>{isEditMode ? 'Perbarui Template' : 'Simpan Template'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
