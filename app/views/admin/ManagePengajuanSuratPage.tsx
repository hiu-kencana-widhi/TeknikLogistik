import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import useAuth from '../../hooks/useAuth';
import { playSuccessSound } from '../../utils/sound';

export default function ManagePengajuanSuratPage() {
  const { user } = useAuth();
  const isDosen = user?.role === 'dosen';

  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('menunggu');

  useEffect(() => {
    if (isDosen) {
      setStatusFilter('menunggu_dosen');
    }
  }, [isDosen]);
  
  // Modals & Details
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  
  // Loading flags per item/action
  const [actionLoading, setActionLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [alertMsg, setAlertMsg] = useState(null);

  const fetchSubmissions = async () => {
    setLoading(true);
    setAlertMsg(null);
    try {
      const response = await api.get('/admin/surat', {
        params: { status: statusFilter }
      });
      setSubmissions(response.data.data);
    } catch (error) {
      console.error('Error fetching admin letter submissions:', error);
      setAlertMsg({ type: 'error', text: 'Gagal memuat daftar permohonan surat.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, [statusFilter]);

  const handleAction = async (actionType, id) => {
    setActionLoading(true);
    setAlertMsg(null);
    try {
      let response;
      if (actionType === 'confirm') {
        response = await api.patch(`/admin/surat/${id}/confirm`);
      } else if (actionType === 'issue-number') {
        response = await api.patch(`/admin/surat/${id}/issue-number`);
      } else if (actionType === 'ready') {
        response = await api.patch(`/admin/surat/${id}/ready`);
      } else if (actionType === 'complete') {
        response = await api.patch(`/admin/surat/${id}/complete`);
      }

      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      
      // If modal detail open, update the object
      if (selectedSubmission && selectedSubmission.id === id) {
        setSelectedSubmission(response.data.data);
      }

      // Refresh list
      fetchSubmissions();
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Gagal memproses permohonan.';
      setAlertMsg({ type: 'error', text });
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenRejectModal = (sub) => {
    setSelectedSubmission(sub);
    setRejectReason('');
    setIsRejectModalOpen(true);
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;

    setActionLoading(true);
    try {
      const response = await api.patch(`/admin/surat/${selectedSubmission.id}/reject`, {
        catatan_admin: rejectReason
      });

      setIsRejectModalOpen(false);
      setSelectedSubmission(null);
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      fetchSubmissions();
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Gagal menolak permohonan.';
      setAlertMsg({ type: 'error', text });
    } finally {
      setActionLoading(false);
    }
  };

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
      console.error('Error downloading PDF:', error);
      alert('Gagal mengunduh file PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'draft':
        return 'bg-slate-50 text-slate-505 border border-slate-200/60';
      case 'menunggu':
        return 'bg-amber-50 text-amber-700 border border-amber-100';
      case 'menunggu_dosen':
        return 'bg-indigo-50 text-indigo-700 border border-indigo-150';
      case 'disetujui':
        return 'bg-blue-50 text-blue-700 border border-blue-100';
      case 'siap_diambil':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-100';
      case 'selesai':
        return 'bg-slate-100 text-slate-600 border border-slate-200/50';
      case 'ditolak':
        return 'bg-rose-50 text-rose-700 border border-rose-100';
      default:
        return 'bg-slate-50 text-slate-400 border border-slate-200/30';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'draft': return 'Draft';
      case 'menunggu': return 'Menunggu Persetujuan Admin';
      case 'menunggu_dosen': return 'Menunggu Persetujuan Dosen';
      case 'disetujui': return 'Disetujui';
      case 'siap_diambil': return 'Siap Diunduh / Diambil';
      case 'selesai': return 'Selesai';
      case 'ditolak': return 'Ditolak';
      default: return status;
    }
  };

  const handleOpenDetailModal = (sub) => {
    setSelectedSubmission(sub);
  };

  const getPreviewHtml = (sub) => {
    if (!sub || !sub.jenis_surat?.template_html) return '';
    let html = sub.jenis_surat.template_html;
    const data = sub.data_terisi || {};
    
    // Replace custom fields
    Object.entries(data).forEach(([key, val]) => {
      let displayVal = val ? val.toString() : '';
      if (key.toLowerCase().includes('tanggal') && val) {
        try {
          const d = new Date(String(val));
          if (!isNaN(d.getTime())) {
            displayVal = d.toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            });
          }
        } catch (e) {}
      }
      
      html = html.replaceAll(`{{${key}}}`, displayVal);
      html = html.replaceAll(`{{ ${key} }}`, displayVal);
      html = html.replaceAll(`{${key}}`, displayVal);
    });
    
    // Replace general fields
    const num = sub.nomor_surat || '[NOMOR SURAT]';
    let currentDate = '[TANGGAL SURAT]';
    if (sub.updated_at) {
      try {
        const d = new Date(sub.updated_at);
        if (!isNaN(d.getTime())) {
          currentDate = d.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });
        }
      } catch (e) {}
    }
    
    html = html.replaceAll('{nomor_surat}', num);
    html = html.replaceAll('{{nomor_surat}}', num);
    html = html.replaceAll('{tanggal_surat}', currentDate);
    html = html.replaceAll('{{tanggal_surat}}', currentDate);
    
    return html;
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text">
      {selectedSubmission ? (
        /* Halaman Detail - Dua Kolom Persis Jatiroyom Online */
        <div className="space-y-6 animate-fade-in">
          <div className="flex flex-col gap-1.5 border-b border-slate-200/80 pb-5">
            <button 
              onClick={() => setSelectedSubmission(null)}
              className="text-xs font-bold text-slate-400 hover:text-sage-green flex items-center gap-1 transition-colors cursor-pointer w-fit"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Kembali ke Daftar</span>
            </button>
            <h1 className="text-2xl font-montserrat font-bold text-forest-green mt-2 tracking-tight">
              Detail Permohonan: {selectedSubmission.jenis_surat?.nama_surat}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Tinjau isi data pengajuan, terbitkan nomor surat, cetak pratinjau dokumen, dan kelola status permohonan.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Kolom 1 (Kiri) - Informasi Pemohon & Tindakan Admin */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Card Informasi Pemohon */}
              <div className="bg-white rounded-2xl border border-slate-150 shadow-sm overflow-hidden">
                <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-4">
                  <h6 className="font-montserrat font-bold text-sm text-forest-green mb-0">Informasi Pemohon</h6>
                </div>
                <div className="p-5 space-y-4 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-1 font-semibold">Nama Lengkap</span>
                    <span className="font-bold text-slate-800 text-sm">{selectedSubmission.user?.name || 'User Terhapus'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-1 font-semibold">NIM</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">{selectedSubmission.user?.nim}</span>
                  </div>
                  {selectedSubmission.dosen && (
                    <div>
                      <span className="text-slate-400 block mb-1 font-semibold">Dosen Penyetuju</span>
                      <span className="font-bold text-slate-800 text-sm">{selectedSubmission.dosen?.name} ({selectedSubmission.dosen?.nim})</span>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 block mb-1 font-semibold">Status Permohonan</span>
                    <div className="mt-1.5">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getStatusBadge(selectedSubmission.status)}`}>
                        {getStatusLabel(selectedSubmission.status)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Tindakan Admin / Dosen / Rejection */}
              {isRejectModalOpen ? (
                <div className="bg-white rounded-2xl border border-red-150 shadow-sm overflow-hidden">
                  <div className="bg-rose-50 border-b border-rose-100 p-5 text-rose-800">
                    <h3 className="font-montserrat font-bold text-sm mb-0">Tolak Permohonan Surat</h3>
                    <p className="text-[10px] text-rose-600 font-medium mt-0.5">Beri alasan penolakan atau catatan perbaikan dokumen</p>
                  </div>
                  <form onSubmit={handleRejectSubmit} className="p-5 space-y-4">
                    <div>
                      <label className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5 font-poppins">
                        Alasan Penolakan / Catatan Perbaikan
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Contoh: NIM yang dimasukkan tidak sesuai data anggota. Harap ajukan ulang."
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 rounded-xl text-xs font-semibold outline-none transition-all resize-none font-poppins"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 font-poppins">
                      <button
                        type="button"
                        onClick={() => setIsRejectModalOpen(false)}
                        className="px-3.5 py-2 border border-slate-200 text-slate-500 font-bold text-xs rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50 border-0"
                      >
                        Ya, Tolak Pengajuan
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  {selectedSubmission.status === 'menunggu' && !isDosen && (
                    <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-5 space-y-4">
                      <h6 className="font-montserrat font-bold text-sm text-forest-green border-b border-slate-100 pb-2">Tindakan Admin</h6>
                      <button
                        onClick={() => handleAction('confirm', selectedSubmission.id)}
                        disabled={actionLoading}
                        className="w-full py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                        </svg>
                        <span>Konfirmasi Permohonan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRejectModal(selectedSubmission)}
                        disabled={actionLoading}
                        className="w-full py-2.5 border border-red-200 text-red-650 hover:bg-red-50 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        <span>Tolak Permohonan</span>
                      </button>
                    </div>
                  )}

                  {selectedSubmission.status === 'menunggu_dosen' && isDosen && (
                    <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-5 space-y-4">
                      <h6 className="font-montserrat font-bold text-sm text-forest-green border-b border-slate-100 pb-2">Tindakan Dosen</h6>
                      <button
                        onClick={() => handleAction('confirm', selectedSubmission.id)}
                        disabled={actionLoading}
                        className="w-full py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                        </svg>
                        <span>Setujui Permohonan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRejectModal(selectedSubmission)}
                        disabled={actionLoading}
                        className="w-full py-2.5 border border-red-200 text-red-650 hover:bg-red-50 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        <span>Tolak Permohonan</span>
                      </button>
                    </div>
                  )}

                  {selectedSubmission.status === 'menunggu_dosen' && !isDosen && (
                    <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-5 text-center">
                      <div className="mx-auto w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 mb-2">
                        <i className="bi bi-person-clock text-lg"></i>
                      </div>
                      <h6 className="font-montserrat font-bold text-xs text-slate-800">Menunggu Persetujuan Dosen</h6>
                      <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                        Permohonan ini sedang menunggu konfirmasi tanda tangan dari <strong>{selectedSubmission.dosen?.name}</strong>.
                      </p>
                    </div>
                  )}

                  {selectedSubmission.status === 'disetujui' && (
                    <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-5 space-y-4">
                      <h6 className="font-montserrat font-bold text-sm text-blue-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Proses Penerbitan</span>
                      </h6>

                      {!selectedSubmission.nomor_surat ? (
                        <>
                          <p className="text-xs text-slate-500 leading-relaxed mb-3 font-medium">
                            Permohonan telah dikonfirmasi. Klik tombol di bawah untuk menerbitkan nomor surat.
                          </p>
                          <button
                            onClick={() => handleAction('issue-number', selectedSubmission.id)}
                            disabled={actionLoading}
                            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 20l4-16m2 16l4-16" />
                            </svg>
                            <span>Terbitkan Nomor Surat</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="text-xs text-slate-500 leading-relaxed mb-3 font-medium">
                            Nomor surat: <strong className="text-slate-800 font-bold">{selectedSubmission.nomor_surat}</strong>. Silakan cetak dan mintakan tanda tangan Ketua Program Studi.
                          </p>
                          <div className="space-y-2">
                            <button
                              onClick={() => handleDownloadPdf(selectedSubmission.id, selectedSubmission.nomor_surat)}
                              disabled={downloadingId === selectedSubmission.id}
                              className="w-full py-2.5 border border-blue-200 text-blue-650 hover:bg-blue-50 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              <span>{downloadingId === selectedSubmission.id ? 'Mengunduh...' : 'Download & Cetak PDF'}</span>
                            </button>
                            <div className="border-t border-slate-100 my-2 pt-2"></div>
                            <button
                              onClick={() => handleAction('ready', selectedSubmission.id)}
                              disabled={actionLoading}
                              className="w-full py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                              </svg>
                              <span>Sudah TTD: Siap Diambil</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {(selectedSubmission.status === 'siap_diambil' || selectedSubmission.status === 'selesai') && (
                    <div className="bg-white rounded-2xl border border-slate-150 shadow-sm p-5 text-center space-y-4">
                      <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                        </svg>
                      </div>
                      <div>
                        <h6 className="font-montserrat font-bold text-sm text-slate-800">
                          Surat {selectedSubmission.status === 'selesai' ? 'Selesai' : 'Siap Diambil'}
                        </h6>
                        <p className="text-[11px] text-slate-500 font-mono mt-1">Nomor: {selectedSubmission.nomor_surat}</p>
                      </div>

                      <div className="space-y-2">
                        <a
                          href={selectedSubmission.file_drive_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2.5 border border-sage-green text-sage-green hover:bg-emerald-50/10 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                          <span>Lihat Dokumen Digital</span>
                        </a>

                        {selectedSubmission.status === 'siap_diambil' && (
                          <button
                            onClick={() => handleAction('complete', selectedSubmission.id)}
                            disabled={actionLoading}
                            className="w-full py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>Sudah Diambil oleh Anggota</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Kolom 2 (Kanan) - Preview & Data dynamic */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Card Preview Final Surat */}
              <div className="bg-white rounded-2xl border border-slate-150 shadow-sm overflow-hidden flex flex-col">
                <div className="bg-slate-900 text-white px-5 py-4 flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <h6 className="font-montserrat font-bold text-sm mb-0">Preview Final Surat</h6>
                </div>
                
                <div className="bg-slate-50 p-6 overflow-y-auto max-h-[580px] flex justify-center items-start">
                  <div className="relative w-full overflow-hidden flex justify-center" style={{ height: '480px' }}>
                    <div 
                      className="bg-white shadow-md border border-slate-200 select-none pointer-events-none p-[20mm]"
                      style={{
                        width: '210mm',
                        minHeight: '297mm',
                        fontFamily: "'Times New Roman', serif",
                        color: '#000',
                        position: 'absolute',
                        top: '0px',
                        transform: 'scale(0.42)',
                        transformOrigin: 'top center',
                      }}
                      dangerouslySetInnerHTML={{ __html: getPreviewHtml(selectedSubmission) }}
                    />
                  </div>
                </div>
              </div>

              {/* Card Data yang Diisi Anggota */}
              <div className="bg-white rounded-2xl border border-slate-150 p-6 shadow-sm">
                <h6 className="font-montserrat font-bold text-sm text-forest-green mb-4 pb-2 border-b border-slate-100">
                  Data yang Diisi Anggota:
                </h6>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                  {selectedSubmission.data_terisi && Object.entries(selectedSubmission.data_terisi).map(([key, val]) => {
                    const label = selectedSubmission.jenis_surat?.field_diperlukan?.find(f => f.name === key)?.label || key;
                    return (
                      <div key={key} className="space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <small className="text-slate-400 block font-bold uppercase tracking-wider text-[9px]">
                          {label}
                        </small>
                        <span className="font-bold text-slate-800 text-xs break-words block mt-0.5">
                          {val ? val.toString() : '-'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Halaman Utama - Daftar Permohonan */
        <>
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
            <div>
              <h1 className="text-2xl font-montserrat font-bold text-forest-green tracking-tight">Permohonan Surat Masuk</h1>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Verifikasi permohonan surat dari mahasiswa, terbitkan nomor surat berurutan secara otomatis, compile PDF, dan catat status pengambilannya.
              </p>
            </div>
            <button
              onClick={fetchSubmissions}
              disabled={loading}
              className="px-4 py-2 border border-slate-205 text-slate-600 hover:bg-slate-50 hover:text-forest-green font-bold text-xs rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 self-start sm:self-center disabled:opacity-50"
            >
              <svg className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M9 11l3-3 3 3" />
              </svg>
              <span>Segarkan</span>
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

          {/* Filter Tabs */}
          <div className="bg-slate-50 p-1.5 rounded-xl border border-slate-200/60 flex flex-wrap gap-1">
            {(isDosen
              ? [
                  { key: 'menunggu_dosen', label: 'Menunggu Persetujuan Anda' },
                  { key: 'disetujui', label: 'Telah Disetujui' },
                  { key: 'ditolak', label: 'Ditolak' }
                ]
              : [
                  { key: 'menunggu', label: 'Menunggu Admin (Pending)' },
                  { key: 'menunggu_dosen', label: 'Menunggu Dosen' },
                  { key: 'disetujui', label: 'Disetujui' },
                  { key: 'siap_diambil', label: 'Siap Diambil' },
                  { key: 'selesai', label: 'Selesai' },
                  { key: 'ditolak', label: 'Ditolak' }
                ]
            ).map(tab => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  statusFilter === tab.key
                    ? 'bg-sage-green text-white shadow-sm'
                    : 'text-slate-550 hover:bg-white hover:text-forest-green'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Submissions Table / Cards */}
          <div className="bg-white rounded-2xl border border-slate-150 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-xs text-slate-400 animate-pulse font-medium">Memuat permohonan surat...</div>
              ) : submissions.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-450 font-medium">Tidak ada permohonan dengan status "{getStatusLabel(statusFilter)}".</div>
              ) : (
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="px-6 py-4 text-left font-bold text-slate-400 uppercase tracking-wider text-[10px]">Pemohon</th>
                      <th className="px-6 py-4 text-left font-bold text-slate-400 uppercase tracking-wider text-[10px]">Jenis Surat</th>
                      <th className="px-6 py-4 text-left font-bold text-slate-400 uppercase tracking-wider text-[10px]">Nomor Surat</th>
                      <th className="px-6 py-4 text-left font-bold text-slate-400 uppercase tracking-wider text-[10px]">Tanggal Masuk</th>
                      <th className="px-6 py-4 text-center font-bold text-slate-400 uppercase tracking-wider text-[10px]">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {submissions.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50/40 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-forest-green">{sub.user?.name || 'User Terhapus'}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">NIM: {sub.user?.nim}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-700">{sub.jenis_surat?.nama_surat || 'Template Terhapus'}</div>
                          <div className="text-[10px] text-slate-450 font-mono mt-0.5">{sub.jenis_surat?.kode_surat}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                          {sub.nomor_surat || <span className="text-slate-450 italic font-normal">Belum terbit</span>}
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-slate-550">
                          {new Date(sub.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenDetailModal(sub)}
                              className="px-3 py-1.5 border border-slate-200 text-slate-650 hover:bg-slate-50 font-bold text-xs rounded-lg transition-all duration-155 cursor-pointer"
                            >
                              Review
                            </button>

                            {sub.status === 'menunggu' && !isDosen && (
                               <>
                                 <button
                                   onClick={() => handleAction('confirm', sub.id)}
                                   disabled={actionLoading}
                                   className="px-3 py-1.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-lg shadow-sm disabled:opacity-50 transition-all duration-150 cursor-pointer"
                                 >
                                   Setujui
                                 </button>
                                 <button
                                   onClick={() => handleOpenRejectModal(sub)}
                                   disabled={actionLoading}
                                   className="px-3 py-1.5 border border-red-200 text-red-650 hover:bg-red-50 font-bold text-xs rounded-lg disabled:opacity-50 transition-all duration-150 cursor-pointer"
                                 >
                                   Tolak
                                 </button>
                               </>
                             )}

                             {sub.status === 'menunggu_dosen' && isDosen && (
                               <>
                                 <button
                                   onClick={() => handleAction('confirm', sub.id)}
                                   disabled={actionLoading}
                                   className="px-3 py-1.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-lg shadow-sm disabled:opacity-50 transition-all duration-150 cursor-pointer"
                                 >
                                   Setujui
                                 </button>
                                 <button
                                   onClick={() => handleOpenRejectModal(sub)}
                                   disabled={actionLoading}
                                   className="px-3 py-1.5 border border-red-200 text-red-650 hover:bg-red-50 font-bold text-xs rounded-lg disabled:opacity-50 transition-all duration-150 cursor-pointer"
                                 >
                                   Tolak
                                 </button>
                               </>
                             )}

                            {sub.status === 'disetujui' && !sub.nomor_surat && !isDosen && (
                              <button
                                onClick={() => handleAction('issue-number', sub.id)}
                                disabled={actionLoading}
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow-sm disabled:opacity-50 transition-all duration-150 cursor-pointer"
                              >
                                Beri Nomor
                              </button>
                            )}

                            {sub.status === 'disetujui' && sub.nomor_surat && (
                              <button
                                onClick={() => handleAction('ready', sub.id)}
                                disabled={actionLoading}
                                className="px-3 py-1.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-lg shadow-sm disabled:opacity-50 transition-all duration-150 cursor-pointer"
                              >
                                Compile PDF
                              </button>
                            )}

                            {sub.status === 'siap_diambil' && (
                              <>
                                <button
                                  onClick={() => handleAction('complete', sub.id)}
                                  disabled={actionLoading}
                                  className="px-3 py-1.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-lg shadow-sm disabled:opacity-50 transition-all duration-150 cursor-pointer"
                                >
                                  Selesai
                                </button>
                                <button
                                  onClick={() => handleDownloadPdf(sub.id, sub.nomor_surat)}
                                  disabled={downloadingId === sub.id}
                                  className="px-3 py-1.5 border border-slate-200 text-slate-655 hover:bg-slate-50 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                                >
                                  {downloadingId === sub.id ? '...' : 'PDF'}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}

    </div>
  );
}
