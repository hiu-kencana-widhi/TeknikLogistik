import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import api from '../../api/axios';

export default function PilihSuratPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTemplates = async () => {
      setLoading(true);
      try {
        const response = await api.get('/jenis-surat/active');
        setTemplates(response.data.data);
      } catch (error) {
        console.error('Error fetching active letter templates:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTemplates();
  }, []);

  return (
    <div className="space-y-8 pt-2 font-poppins text-dark-text">
      {/* Page Header */}
      <div className="bg-white p-6 rounded-2xl border-l-4 border-sage-green shadow-soft flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-montserrat font-bold text-forest-green">Pilih Template Surat</h2>
          <p className="text-gray-400 mt-1 text-xs">
            Pilihlah salah satu jenis surat di bawah ini untuk memulai pengajuan dokumen ke pengurus Teknik Logistik.
          </p>
        </div>
        <button
          onClick={() => navigate('/surat/riwayat')}
          className="px-4 py-2 border border-gray-200 text-gray-500 hover:bg-light-gray/40 hover:text-forest-green font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer self-start sm:self-center"
        >
          Lihat Riwayat
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft animate-pulse space-y-4">
              <div className="h-6 bg-gray-200 rounded w-1/2"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              <div className="h-10 bg-gray-200 rounded pt-4"></div>
            </div>
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-gray-100 shadow-soft text-center text-gray-400 text-xs">
          Belum ada template surat aktif saat ini. Silakan hubungi pengurus.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {templates.map((template) => (
            <div
              key={template.id}
              className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft hover-lift transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-3">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-mint-green/20 text-forest-green">
                    {template.kode_surat}
                  </span>
                </div>
                <h3 className="font-montserrat font-bold text-forest-green text-lg mb-2">
                  {template.nama_surat}
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed mb-6">
                  {template.deskripsi || 'Tidak ada deskripsi untuk jenis surat ini.'}
                </p>
              </div>

              <div className="pt-4 border-t border-gray-50 flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-semibold font-mono">
                  {template.field_diperlukan ? `${template.field_diperlukan.length} input diperlukan` : ''}
                </span>
                <button
                  onClick={() => navigate(`/surat/form/${template.id}`)}
                  className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer"
                >
                  Buat Pengajuan
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
