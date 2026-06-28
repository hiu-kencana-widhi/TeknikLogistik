import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function RiwayatSuratPage() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const navigate = useNavigate();

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const response = await api.get('/surat/my');
      setSubmissions(response.data.data);
    } catch (error) {
      console.error('Error fetching my submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handleDownloadPdf = async (id, nomorSurat) => {
    setDownloadingId(id);
    try {
      const response = await api.get(`/surat/${id}/download`, {
        responseType: 'blob',
      });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `surat-${nomorSurat ? nomorSurat.replace(/[\/\\*?%:|"]/g, '-') : id}.pdf`;
      link.click();
      window.URL.revokeObjectURL(link.href);
      playSuccessSound();
    } catch (error) {
      console.error('Error downloading PDF letter:', error);
      alert('Gagal mengunduh file PDF. Silakan coba beberapa saat lagi.');
    } finally {
      setDownloadingId(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-500 border border-gray-200';
      case 'menunggu':
        return 'bg-golden-yellow/20 text-[#A07B18] border border-golden-yellow/10';
      case 'disetujui':
        return 'bg-[#457B9D]/15 text-[#457B9D] border border-[#457B9D]/10';
      case 'siap_diambil':
        return 'bg-mint-green/20 text-forest-green border border-mint-green/10';
      case 'selesai':
        return 'bg-light-gray text-gray-600 border border-gray-200';
      case 'ditolak':
        return 'bg-soft-red/10 text-soft-red border border-soft-red/10';
      default:
        return 'bg-gray-100 text-gray-400';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'draft': return 'Draft';
      case 'menunggu': return 'Menunggu Persetujuan';
      case 'disetujui': return 'Disetujui';
      case 'siap_diambil': return 'Siap Diunduh / Diambil';
      case 'selesai': return 'Selesai';
      case 'ditolak': return 'Ditolak';
      default: return status;
    }
  };

  const compilePreview = (sub) => {
    if (!sub || !sub.jenis_surat || !sub.jenis_surat.template_html) return '';
    let compiled = sub.jenis_surat.template_html;

    const today = new Date(sub.updated_at || sub.created_at).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const nomor = sub.nomor_surat || '[Belum Diterbitkan]';
    compiled = compiled.replace(/{nomor_surat}/g, nomor);
    compiled = compiled.replace(/{{nomor_surat}}/g, nomor);
    compiled = compiled.replace(/{tanggal_surat}/g, today);
    compiled = compiled.replace(/{{tanggal_surat}}/g, today);

    if (sub.data_terisi) {
      Object.entries(sub.data_terisi).forEach(([key, val]) => {
        let formattedVal = val;
        if (key.includes('tanggal') && val) {
          try {
            formattedVal = new Date(String(val)).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            });
          } catch (e) {}
        }

        const valueToUse = formattedVal !== '' && formattedVal !== undefined && formattedVal !== null 
          ? formattedVal 
          : '';

        const regex1 = new RegExp(`{{${key}}}`, 'g');
        const regex2 = new RegExp(`{{ ${key} }}`, 'g');
        compiled = compiled.replace(regex1, valueToUse).replace(regex2, valueToUse);
      });
    }

    if (sub.jenis_surat.field_diperlukan) {
      sub.jenis_surat.field_diperlukan.forEach(field => {
        const key = field.name;
        const regex1 = new RegExp(`{{${key}}}`, 'g');
        const regex2 = new RegExp(`{{ ${key} }}`, 'g');
        compiled = compiled.replace(regex1, '').replace(regex2, '');
      });
    }

    return compiled;
  };

  const handleOpenDetailModal = (sub) => {
    setSelectedSubmission(sub);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="space-y-8 pt-2 font-poppins text-dark-text pb-10">
      
      {!isDetailModalOpen || !selectedSubmission ? (
        <>
          {/* Page Header */}
          <div className="bg-white p-6 rounded-2xl border-l-4 border-sage-green shadow-soft flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-montserrat font-bold text-forest-green">Permohonan Surat</h2>
              <p className="text-gray-400 mt-1 text-xs">
                Daftar pengajuan dokumen dan surat keterangan Anda ke Program Studi Teknik Logistik. Unduh PDF yang telah diterbitkan di bawah ini.
              </p>
            </div>
            <button
              onClick={() => navigate('/surat/pilih')}
              className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer self-start sm:self-center"
            >
              Buat Pengajuan Baru
            </button>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-soft overflow-hidden p-8 text-center text-xs text-gray-400 animate-pulse">
              Memuat data riwayat permohonan...
            </div>
          ) : submissions.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-gray-100 shadow-soft text-center text-gray-400 text-xs">
              Belum ada riwayat pengajuan surat. Mulai ajukan dengan tombol di atas.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-soft overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100 text-sm">
                  <thead className="bg-light-gray/40">
                    <tr>
                      <th className="px-6 py-3.5 text-left font-bold text-gray-500 uppercase tracking-wider text-xs">Jenis Surat</th>
                      <th className="px-6 py-3.5 text-left font-bold text-gray-500 uppercase tracking-wider text-xs">Nomor Surat</th>
                      <th className="px-6 py-3.5 text-left font-bold text-gray-500 uppercase tracking-wider text-xs">Tanggal Pengajuan</th>
                      <th className="px-6 py-3.5 text-left font-bold text-gray-500 uppercase tracking-wider text-xs">Status</th>
                      <th className="px-6 py-3.5 text-center font-bold text-gray-500 uppercase tracking-wider text-xs">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {submissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-light-gray/10 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-forest-green">{sub.jenis_surat?.nama_surat || 'Surat Terhapus'}</div>
                          <div className="text-[10px] text-gray-400 font-mono mt-0.5">{sub.jenis_surat?.kode_surat}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-gray-700">
                          {sub.nomor_surat || <span className="text-gray-400 italic">Belum diterbitkan</span>}
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-600">
                          {new Date(sub.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${getStatusBadge(sub.status)}`}>
                            {getStatusLabel(sub.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenDetailModal(sub)}
                              className="px-3 py-1.5 border border-sage-green text-sage-green hover:bg-mint-green/10 font-bold text-xs rounded-lg transition-colors cursor-pointer shadow-sm"
                            >
                              Detail
                            </button>
                            
                            {(sub.status === 'siap_diambil' || sub.status === 'selesai') && (
                              <button
                                onClick={() => handleDownloadPdf(sub.id, sub.nomor_surat)}
                                disabled={downloadingId === sub.id}
                                className="px-3 py-1.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-lg transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
                              >
                                {downloadingId === sub.id ? (
                                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : (
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                  </svg>
                                )}
                                <span>Unduh</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Header Banner for Details Page */}
          <div className="flex items-center gap-4 border-b border-gray-200 pb-5">
            <button 
              onClick={() => setIsDetailModalOpen(false)}
              className="px-4 py-2.5 bg-white hover:bg-gray-50 border border-gray-200 text-slate-700 font-bold text-xs rounded-xl shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
            >
              <i className="bi bi-arrow-left"></i> Kembali
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Detail Permohonan Surat</h1>
              <p className="text-xs text-gray-500 mt-1">
                Informasi detail pengajuan surat dan pratinjau dokumen surat resmi.
              </p>
            </div>
          </div>

          {/* Details Page Card */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-soft overflow-hidden w-full flex flex-col">
            {/* Sub-header */}
            <div className="bg-forest-green text-white p-6">
              <h3 className="font-montserrat font-bold text-base">{selectedSubmission.jenis_surat?.nama_surat}</h3>
              <p className="text-[10px] text-mint-green/80 font-bold mt-1 uppercase tracking-wider">Status: {getStatusLabel(selectedSubmission.status)}</p>
            </div>

            {/* Split Content */}
            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 text-sm">
              
              {/* Left Column: Metadata & Fields List */}
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 pb-5 border-b border-gray-150">
                  <div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kode Surat</span>
                    <span className="font-mono text-xs font-semibold">{selectedSubmission.jenis_surat?.kode_surat}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Nomor Surat</span>
                    <span className="font-mono text-xs font-semibold">{selectedSubmission.nomor_surat || '-'}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Tanggal Pengajuan</span>
                    <span className="text-xs font-medium">
                      {new Date(selectedSubmission.created_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Data fields filled */}
                <div className="space-y-3">
                  <h4 className="font-bold text-xs text-forest-green uppercase tracking-wider">Data yang Diisi:</h4>
                  <div className="bg-[#f8fafc] p-5 rounded-2xl space-y-3 border border-slate-100">
                    {selectedSubmission.data_terisi && Object.entries(selectedSubmission.data_terisi).map(([key, val]) => {
                      const label = selectedSubmission.jenis_surat?.field_diperlukan?.find(f => f.name === key)?.label || key;
                      return (
                        <div key={key} className="grid grid-cols-3 gap-2 text-xs">
                          <span className="text-gray-500 font-semibold">{label}</span>
                          <span className="col-span-2 text-gray-950 font-bold break-words">: {val ? val.toString() : '-'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Admin Note if Rejected */}
                {selectedSubmission.status === 'ditolak' && selectedSubmission.catatan_admin && (
                  <div className="p-5 bg-soft-red/10 border border-soft-red/20 rounded-2xl space-y-1">
                    <span className="text-[10px] font-bold text-soft-red uppercase tracking-wider">Catatan Penolakan Admin:</span>
                    <p className="text-xs text-soft-red italic leading-relaxed font-semibold">"{selectedSubmission.catatan_admin}"</p>
                  </div>
                )}

                {/* Ready for download info */}
                {selectedSubmission.status === 'siap_diambil' && (
                  <div className="p-5 bg-mint-green/20 border border-sage-green/20 rounded-2xl text-xs text-forest-green font-bold">
                    Surat Anda telah disetujui dan PDF resmi telah diterbitkan. Klik tombol unduh di bawah ini untuk menyimpan salinan PDF.
                  </div>
                )}
              </div>

              {/* Right Column: Visual A4 Document Preview */}
              <div className="flex flex-col space-y-3">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Pratinjau Dokumen (A4)</span>
                <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 flex-grow flex flex-col min-h-[450px]">
                  <iframe
                    srcDoc={compilePreview(selectedSubmission)}
                    title="Letter Detail HTML Preview"
                    className="w-full flex-grow bg-white border border-gray-200 rounded-xl shadow-soft min-h-[450px]"
                  />
                </div>
              </div>

            </div>

            {/* Footer buttons */}
            <div className="p-5 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-5 py-3 border border-slate-200 hover:border-slate-350 bg-white text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
              {(selectedSubmission.status === 'siap_diambil' || selectedSubmission.status === 'selesai') && (
                <button
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    handleDownloadPdf(selectedSubmission.id, selectedSubmission.nomor_surat);
                  }}
                  disabled={downloadingId === selectedSubmission.id}
                  className="px-5 py-3 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer flex items-center gap-1.5 border-0"
                >
                  {downloadingId === selectedSubmission.id ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  )}
                  <span>Unduh PDF</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
