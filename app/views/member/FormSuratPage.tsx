import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import api from '../../api/axios';
import useAuth from '../../hooks/useAuth';
import { playSuccessSound } from '../../utils/sound';

export default function FormSuratPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<any>({});
  const [formLoading, setFormLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [dosenId, setDosenId] = useState('');
  const [lecturers, setLecturers] = useState([]);

  // Fetch specific template
  useEffect(() => {
    const fetchTemplate = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/jenis-surat/${id}`);
        const temp = response.data.data;
        setTemplate(temp);

        // Pre-populate fields based on template field schema and user profile
        const initialData = {};
        if (temp.field_diperlukan && Array.isArray(temp.field_diperlukan)) {
          temp.field_diperlukan.forEach(field => {
            if (field.default_user_field && user && user[field.default_user_field]) {
              initialData[field.name] = user[field.default_user_field];
            } else if (field.default_user_field === 'name' && user?.name) {
              initialData[field.name] = user.name;
            } else {
              initialData[field.name] = '';
            }
          });
        }
        setFormData(initialData);
      } catch (error) {
        console.error('Error fetching letter template details:', error);
        setErrorMsg('Gagal memuat template surat.');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchTemplate();
  }, [id, user]);

  useEffect(() => {
    const fetchLecturers = async () => {
      try {
        const response = await api.get('/lecturers');
        setLecturers(response.data.data || []);
      } catch (error) {
        console.error('Error fetching lecturers list:', error);
      }
    };
    fetchLecturers();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (actionType) => {
    setFormLoading(true);
    setErrorMsg(null);

    // Validate client side required fields if submitting
    if (actionType === 'submit') {
      let missingFields = [];
      template.field_diperlukan.forEach(field => {
        if (field.required && (!formData[field.name] || formData[field.name].toString().trim() === '')) {
          missingFields.push(field.label);
        }
      });

      if (missingFields.length > 0) {
        setErrorMsg(`Harap isi semua field yang diperlukan: ${missingFields.join(', ')}`);
        setFormLoading(false);
        return;
      }
    }

    try {
      const response = await api.post('/surat', {
        jenis_surat_id: template.id,
        data: formData,
        action: actionType,
        dosen_id: dosenId || null
      });

      playSuccessSound();
      navigate('/surat/riwayat');
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Terjadi kesalahan saat menyimpan permohonan surat.';
      setErrorMsg(text);
    } finally {
      setFormLoading(false);
    }
  };

  const compilePreview = () => {
    if (!template || !template.template_html) return '';
    let compiled = template.template_html;

    const today = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    compiled = compiled.replace(/{nomor_surat}/g, '[Draft Nomor Surat]');
    compiled = compiled.replace(/{{nomor_surat}}/g, '[Draft Nomor Surat]');
    compiled = compiled.replace(/{tanggal_surat}/g, today);
    compiled = compiled.replace(/{{tanggal_surat}}/g, today);

    if (template.field_diperlukan) {
      template.field_diperlukan.forEach(field => {
        const key = field.name;
        const label = field.label || key;
        const val = formData[key];

        let formattedVal = val;
        if (key.includes('tanggal') && val) {
          try {
            formattedVal = new Date(val).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            });
          } catch (e) {}
        }

        const valueToUse = formattedVal !== '' && formattedVal !== undefined && formattedVal !== null 
          ? formattedVal 
          : `[${label}]`;

        const regex1 = new RegExp(`{{${key}}}`, 'g');
        const regex2 = new RegExp(`{{ ${key} }}`, 'g');
        compiled = compiled.replace(regex1, valueToUse).replace(regex2, valueToUse);
      });
    }

    return compiled;
  };

  if (loading) {
    return (
      <div className="space-y-6 pt-2 font-poppins text-dark-text animate-pulse">
        <div className="bg-white p-6 rounded-2xl border-l-4 border-sage-green shadow-soft h-24"></div>
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-soft h-64"></div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="p-8 text-center text-gray-500 font-poppins">
        {errorMsg || 'Template tidak ditemukan.'}
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="bg-white p-6 rounded-2xl border-l-4 border-sage-green shadow-soft flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-montserrat font-bold text-forest-green">{template.nama_surat}</h2>
          <p className="text-gray-400 mt-1 text-xs">
            Isi formulir berikut dengan benar untuk mengajukan permohonan surat ini.
          </p>
        </div>
        <button
          onClick={() => navigate('/surat/pilih')}
          className="px-4 py-2 border border-gray-200 text-gray-500 hover:bg-light-gray/40 hover:text-forest-green font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer self-start sm:self-center"
        >
          Kembali
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl border bg-soft-red/10 text-soft-red border-soft-red/20 text-sm font-semibold flex items-center gap-3 animate-fade-in">
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Grid split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: Dynamic Form Card */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-100 shadow-soft space-y-6">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="font-montserrat font-bold text-forest-green text-base">Detail Data Permohonan</h3>
            <p className="text-[11px] text-gray-400">Field tertentu telah diisi otomatis berdasarkan profil akun Anda.</p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {template.field_diperlukan && template.field_diperlukan.map((field) => (
              <div key={field.name} className="space-y-1">
                <label className="text-xs text-forest-green font-bold block">
                  {field.label} {field.required && <span className="text-soft-red">*</span>}
                </label>
                
                {field.type === 'textarea' ? (
                  <textarea
                    name={field.name}
                    value={formData[field.name] || ''}
                    onChange={handleInputChange}
                    placeholder={field.placeholder || ''}
                    rows={3}
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all resize-none"
                  />
                ) : (
                  <input
                    type={field.type || 'text'}
                    name={field.name}
                    value={formData[field.name] || ''}
                    onChange={handleInputChange}
                    placeholder={field.placeholder || ''}
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                  />
                )}
              </div>
            ))}

            {/* Dosen Penyetuju Dropdown */}
            <div className="space-y-1 mt-4 pt-4 border-t border-gray-100">
              <label className="text-xs text-forest-green font-bold block">
                Ditujukan Kepada Dosen <span className="text-gray-400 font-normal">(Opsional - Jika Butuh Tanda Tangan Dosen)</span>
              </label>
              <select
                name="dosen_id"
                value={dosenId}
                onChange={(e) => setDosenId(e.target.value)}
                className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all cursor-pointer font-medium"
              >
                <option value="">-- Pilih Dosen (Konfirmasi Langsung Admin) --</option>
                {lecturers.map((lec) => (
                  <option key={lec.id} value={lec.id}>
                    {lec.name} ({lec.nim || 'NIDN/NIP'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Buttons / Actions */}
          <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row justify-between gap-4">
            <span className="text-[10px] text-gray-400 font-semibold self-center italic">
              * Menunjukkan field wajib diisi sebelum dikirim.
            </span>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={formLoading}
                onClick={() => handleSubmit('draft')}
                className="px-5 py-2.5 border border-sage-green text-sage-green font-bold text-xs rounded-xl hover:bg-mint-green/10 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                Simpan Draf
              </button>
              <button
                type="button"
                disabled={formLoading}
                onClick={() => handleSubmit('submit')}
                className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {formLoading && (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                )}
                <span>Kirim Permohonan</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live A4 Preview Card */}
        <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-100 shadow-soft flex flex-col space-y-4">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="font-montserrat font-bold text-forest-green text-base">Pratinjau Surat (Live)</h3>
            <p className="text-[11px] text-gray-400 font-medium">Perubahan data yang Anda ketik akan langsung terlihat di sini.</p>
          </div>
          
          <div className="bg-gray-100 p-3 rounded-xl border border-gray-200 flex-grow flex flex-col min-h-[450px]">
            <iframe
              srcDoc={compilePreview()}
              title="Letter Live Preview"
              className="w-full flex-grow bg-white border border-gray-300 rounded shadow-md min-h-[400px]"
            />
          </div>
          <p className="text-[10px] text-gray-400 text-center italic">Pratinjau dokumen di atas di-update secara waktu nyata.</p>
        </div>

      </div>
    </div>
  );
}
