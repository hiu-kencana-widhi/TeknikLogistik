import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function ManageAspirationsPage() {
  const [aspirations, setAspirations] = useState([]);
  const [selectedAspiration, setSelectedAspiration] = useState(null);
  const [loading, setLoading] = useState(false);
  const [responseLoading, setResponseLoading] = useState(false);
  
  // Response form state
  const [responseForm, setResponseForm] = useState({
    status: 'diproses',
    response_text: '',
  });

  const [formErrors, setFormErrors] = useState<any>({});
  const [alertMsg, setAlertMsg] = useState(null);

  const fetchAspirations = async () => {
    setLoading(true);
    try {
      const response = await api.get('/aspirations');
      setAspirations(response.data.data);
    } catch (error) {
      console.error('Error fetching aspirations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAspirations();
  }, []);

  const handleSelectAspiration = (asp) => {
    setSelectedAspiration(asp);
    setResponseForm({
      status: asp.status,
      response_text: asp.response_text || '',
    });
    setFormErrors({});
  };

  const handleResponseChange = (e) => {
    const { name, value } = e.target;
    setResponseForm(prev => ({ ...prev, [name]: value }));
  };

  const handleResponseSubmit = async (e) => {
    e.preventDefault();
    setResponseLoading(true);
    setFormErrors({});
    setAlertMsg(null);

    try {
      const response = await api.patch(`/admin/aspirations/${selectedAspiration.id}/status`, responseForm);
      
      // Update local state in listing
      setAspirations(prev => prev.map(a => a.id === selectedAspiration.id ? response.data.data : a));
      
      // Update selected detail
      setSelectedAspiration(response.data.data);
      
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();

      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      if (error.response && error.response.status === 422) {
        setFormErrors(error.response.data.errors || {});
      } else {
        setAlertMsg({ type: 'error', text: error.response?.data?.message || 'Gagal memperbarui status aspirasi.' });
      }
    } finally {
      setResponseLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'diterima':
        return 'bg-amber-50 text-amber-700 border border-amber-100';
      case 'diproses':
        return 'bg-blue-50 text-blue-700 border border-blue-100';
      case 'selesai':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-100';
      case 'ditolak':
        return 'bg-rose-50 text-rose-700 border border-rose-100';
      default:
        return 'bg-slate-50 text-slate-600 border border-slate-100';
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <h1 className="text-2xl font-montserrat font-bold text-forest-green tracking-tight">Moderasi & Kelola Aspirasi</h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Tinjau laporan, keluhan, dan saran yang diajukan oleh mahasiswa serta berikan tanggapan resmi program studi.
          </p>
        </div>
        <button
          onClick={fetchAspirations}
          disabled={loading}
          className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-forest-green font-bold text-xs rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 self-start md:self-center disabled:opacity-50"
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

      {/* Grid: Split Screen for Moderation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 1 Col: List of aspirations */}
        <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col h-[75vh]">
          <h3 className="font-montserrat font-bold text-base text-forest-green mb-4">Daftar Aspirasi</h3>
          
          <div className="overflow-y-auto space-y-3 flex-grow pr-1">
            {loading ? (
              <div className="text-center text-xs text-slate-400 p-8 animate-pulse font-medium">Memuat aspirasi...</div>
            ) : aspirations.length === 0 ? (
              <div className="text-center text-xs text-slate-400 p-8 font-medium">Belum ada aspirasi masuk.</div>
            ) : (
              aspirations.map((asp) => (
                <div
                  key={asp.id}
                  onClick={() => handleSelectAspiration(asp)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 ${
                    selectedAspiration?.id === asp.id 
                      ? 'border-sage-green bg-emerald-50/10 shadow-sm' 
                      : 'border-slate-100 hover:border-slate-200 bg-white hover:bg-slate-50/50'
                  }`}
                >
                  <div className="flex justify-between items-center gap-2 mb-2">
                    <span className="text-[10px] font-mono text-slate-400 font-semibold">{asp.tracking_number}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase ${getStatusBadge(asp.status)}`}>
                      {asp.status}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-forest-green truncate">{asp.subject}</h4>
                  <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{asp.category}</p>
                  <div className="text-[9px] text-slate-400 mt-3 text-right font-medium">
                    {new Date(asp.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 2 Cols: Detail View & Respond Form */}
        <div className="lg:col-span-2">
          {selectedAspiration ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6 animate-fade-in">
              {/* Detail Info */}
              <div className="border-b border-slate-100 pb-5 space-y-4">
                <div className="flex justify-between items-start flex-wrap gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-650 px-2 py-0.5 rounded font-semibold border border-slate-200/50">Resi: {selectedAspiration.tracking_number}</span>
                      <span className="text-[10px] text-slate-400 font-medium">Diajukan pada {new Date(selectedAspiration.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    </div>
                    <h2 className="text-xl font-montserrat font-bold text-forest-green mt-2 leading-snug">{selectedAspiration.subject}</h2>
                    <p className="text-xs text-slate-500 font-medium mt-1">Kategori: <span className="text-forest-green font-semibold">{selectedAspiration.category}</span></p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getStatusBadge(selectedAspiration.status)}`}>
                    {selectedAspiration.status}
                  </span>
                </div>

                {/* Sender Details */}
                {selectedAspiration.user && (
                  <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl flex items-center gap-3 w-fit">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center border border-emerald-255/10">
                      {selectedAspiration.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-xs">
                      <div className="font-bold text-slate-800">Pengaju: {selectedAspiration.user.name}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">NIM: {selectedAspiration.user.nim} · Angkatan {selectedAspiration.user.angkatan}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Description Body */}
              <div className="space-y-2 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                <h4 className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Isi Aspirasi</h4>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-medium">{selectedAspiration.description}</p>
              </div>

              {/* Action Form */}
              <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-xl">
                <h4 className="font-montserrat font-bold text-sm text-forest-green mb-4">Tanggapan & Update Status</h4>
                
                <form onSubmit={handleResponseSubmit} className="space-y-4">
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">Status Penanganan</label>
                    <select
                      name="status"
                      value={responseForm.status}
                      onChange={handleResponseChange}
                      className="w-full sm:w-1/2 px-3 py-2 bg-white border border-slate-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all cursor-pointer font-semibold text-slate-700"
                    >
                      <option value="diterima">Diterima (Antrean)</option>
                      <option value="diproses">Diproses (Sedang Ditinjau)</option>
                      <option value="selesai">Selesai (Tuntas)</option>
                      <option value="ditolak">Ditolak</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                      Tanggapan Resmi (Wajib jika status Selesai / Ditolak)
                    </label>
                    <textarea
                      name="response_text"
                      value={responseForm.response_text}
                      onChange={handleResponseChange}
                      rows={4}
                      placeholder="Ketik tanggapan resmi dari pengurus di sini. Pesan ini akan langsung terlihat oleh mahasiswa pengaju di timelinenya."
                      className={`w-full px-4 py-3 bg-white border ${formErrors.response_text ? 'border-red-305 focus:border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20'} rounded-xl text-xs font-medium outline-none transition-all resize-none`}
                    />
                    {formErrors.response_text && (
                      <span className="text-[10px] text-red-500 font-semibold mt-1 block">{formErrors.response_text[0]}</span>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={responseLoading}
                      className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1.5"
                    >
                      {responseLoading && (
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      )}
                      <span>Perbarui Status</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-white p-16 rounded-2xl border border-slate-100 shadow-sm text-center text-slate-450 text-xs flex flex-col items-center justify-center h-[75vh]">
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-4 border border-slate-100">
                <svg className="w-8 h-8 text-slate-350" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                </svg>
              </div>
              <p className="max-w-md leading-relaxed font-medium">Silakan pilih salah satu aduan aspirasi dari daftar sebelah kiri untuk memoderasi dan memberikan tanggapan.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
