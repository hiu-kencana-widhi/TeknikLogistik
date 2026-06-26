import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function ManageReferencesPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending'); // 'pending' (default), 'disetujui', 'ditolak', or '' (all)
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [alertMsg, setAlertMsg] = useState(null);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/admin/documents?status=${statusFilter}`);
      setDocs(response.data.data);
    } catch (error) {
      console.error('Error fetching admin references list:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, [statusFilter]);

  const handleStatusChange = async (docId, nextStatus, title) => {
    setActionLoadingId(docId);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/documents/${docId}/status`, { status: nextStatus });
      
      // Update local listing status or remove if filtered
      if (statusFilter !== '') {
        setDocs(prev => prev.filter(d => d.id !== docId));
      } else {
        setDocs(prev => prev.map(d => d.id === docId ? response.data.data : d));
      }
      
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();

      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Gagal mengubah status referensi.';
      setAlertMsg({ type: 'error', text });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteDoc = async (docId, title) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus referensi "${title}" secara permanen dari sistem?`)) return;

    setActionLoadingId(docId);
    setAlertMsg(null);
    try {
      await api.delete(`/documents/${docId}`);
      setDocs(prev => prev.filter(d => d.id !== docId));
      
      setAlertMsg({ type: 'success', text: 'Referensi berhasil dihapus secara permanen.' });
      playSuccessSound();

      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Gagal menghapus referensi.';
      setAlertMsg({ type: 'error', text });
    } finally {
      setActionLoadingId(null);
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
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Verifikasi & Konfirmasi Referensi</h1>
          <p className="text-xs text-gray-500 mt-1">
            Validasi berkas jurnal dan buku yang diunggah anggota sebelum dipublikasikan ke katalog umum.
          </p>
        </div>
        <button 
          onClick={fetchDocs}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:border-forest-green hover:bg-forest-green/5 text-slate-700 hover:text-forest-green font-bold text-xs rounded-xl transition-all cursor-pointer bg-white shadow-sm"
        >
          <i className="bi bi-arrow-clockwise text-sm"></i> Segarkan Data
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

      {/* Filter Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-soft flex flex-wrap gap-2">
        <button
          onClick={() => setStatusFilter('pending')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border ${
            statusFilter === 'pending'
              ? 'bg-forest-green text-white border-forest-green shadow-sm'
              : 'bg-white text-slate-700 border-gray-200 hover:bg-gray-50'
          }`}
        >
          Menunggu Konfirmasi (Pending)
        </button>
        <button
          onClick={() => setStatusFilter('disetujui')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border ${
            statusFilter === 'disetujui'
              ? 'bg-forest-green text-white border-forest-green shadow-sm'
              : 'bg-white text-slate-700 border-gray-200 hover:bg-gray-50'
          }`}
        >
          Telah Disetujui
        </button>
        <button
          onClick={() => setStatusFilter('ditolak')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border ${
            statusFilter === 'ditolak'
              ? 'bg-forest-green text-white border-forest-green shadow-sm'
              : 'bg-white text-slate-700 border-gray-200 hover:bg-gray-50'
          }`}
        >
          Ditolak
        </button>
        <button
          onClick={() => setStatusFilter('')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer border ${
            statusFilter === ''
              ? 'bg-forest-green text-white border-forest-green shadow-sm'
              : 'bg-white text-slate-700 border-gray-200 hover:bg-gray-50'
          }`}
        >
          Semua Unggahan
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-gray-400 animate-pulse">Memuat data referensi...</div>
          ) : docs.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-400">Tidak ada dokumen referensi yang ditemukan.</div>
          ) : (
            <table className="min-w-full text-xs">
              <thead>
                <tr className="border-b border-gray-50 text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                  <th className="px-6 py-4 text-left">Referensi</th>
                  <th className="px-6 py-4 text-left">Jenis</th>
                  <th className="px-6 py-4 text-left">Pengunggah</th>
                  <th className="px-6 py-4 text-left">Status</th>
                  <th className="px-6 py-4 text-center">Aksi Verifikasi & Kelola</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {docs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-cream/10 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-forest-green text-xs max-w-xs sm:max-w-sm truncate" title={doc.title}>
                        {doc.title}
                      </div>
                      <div className="text-[10px] text-gray-400 mt-0.5">Penulis: {doc.author} &bull; Tahun: {doc.year}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        doc.type === 'jurnal'
                          ? 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                      }`}>
                        {doc.type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-gray-700 font-semibold">{doc.u_name}</div>
                      <div className="text-[10px] text-gray-400 font-mono mt-0.5">{doc.u_nim}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${getStatusStyle(doc.status)}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* Check file link */}
                        <a 
                          href={doc.file_path} 
                          target="_blank" 
                          rel="noreferrer"
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-xl transition-all no-underline shadow-sm"
                          title="Periksa PDF"
                        >
                          <i className="bi bi-file-earmark-pdf"></i> Unduh File
                        </a>

                        {/* Approval triggers */}
                        {doc.status === 'pending' && (
                          <>
                            <button
                              disabled={actionLoadingId === doc.id}
                              onClick={() => handleStatusChange(doc.id, 'disetujui', doc.title)}
                              className="px-2.5 py-1.5 bg-forest-green hover:bg-sage-green text-white font-bold text-[10px] rounded-xl transition-all border-0 cursor-pointer shadow-sm disabled:opacity-50"
                            >
                              <i className="bi bi-check-lg mr-0.5"></i> Setujui
                            </button>
                            <button
                              disabled={actionLoadingId === doc.id}
                              onClick={() => handleStatusChange(doc.id, 'ditolak', doc.title)}
                              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] rounded-xl transition-all border-0 cursor-pointer shadow-sm disabled:opacity-50"
                            >
                              <i className="bi bi-x-lg mr-0.5"></i> Tolak
                            </button>
                          </>
                        )}

                        {doc.status === 'disetujui' && (
                          <button
                            disabled={actionLoadingId === doc.id}
                            onClick={() => handleStatusChange(doc.id, 'ditolak', doc.title)}
                            className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] rounded-xl transition-all border-0 cursor-pointer shadow-sm disabled:opacity-50"
                          >
                            Batalkan Persetujuan
                          </button>
                        )}

                        {doc.status === 'ditolak' && (
                          <button
                            disabled={actionLoadingId === doc.id}
                            onClick={() => handleStatusChange(doc.id, 'disetujui', doc.title)}
                            className="px-2.5 py-1.5 bg-forest-green hover:bg-sage-green text-white font-bold text-[10px] rounded-xl transition-all border-0 cursor-pointer shadow-sm disabled:opacity-50"
                          >
                            Setujui Ulang
                          </button>
                        )}

                        {/* Delete permanently */}
                        <button
                          disabled={actionLoadingId === doc.id}
                          onClick={() => handleDeleteDoc(doc.id, doc.title)}
                          className="px-2.5 py-1.5 bg-soft-red hover:bg-red-600 text-white font-bold text-[10px] rounded-xl transition-all border-0 cursor-pointer shadow-sm disabled:opacity-50"
                          title="Hapus Dokumen"
                        >
                          <i className="bi bi-trash-fill"></i>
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
  );
}
