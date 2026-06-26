import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function AspirationsPage() {
  const [aspirations, setAspirations] = useState([]);
  const [selectedAspiration, setSelectedAspiration] = useState(null); // Detailed view
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  
  // Create Form State
  const [formData, setFormData] = useState({
    subject: '',
    category: 'Fasilitas',
    description: '',
  });

  const [formErrors, setFormErrors] = useState<any>({});
  const [alertMsg, setAlertMsg] = useState(null);

  // Fetch aspirations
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormErrors({});
    
    try {
      const response = await api.post('/aspirations', formData);
      setFormData({ subject: '', category: 'Fasilitas', description: '' });
      setIsModalOpen(false);
      
      // Add the new aspiration to the list locally or refetch
      setAspirations(prev => [response.data.data, ...prev]);
      
      // Alert and sound
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      
      // Auto clear alert
      setTimeout(() => setAlertMsg(null), 6000);
    } catch (error) {
      console.error(error);
      if (error.response && error.response.status === 422) {
        setFormErrors(error.response.data.errors || {});
      } else {
        setAlertMsg({ type: 'error', text: 'Gagal mengajukan aspirasi. Silakan coba lagi.' });
      }
    } finally {
      setFormLoading(false);
    }
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case 'diterima':
        return { border: 'border-l-4 border-[#E9C46A]', bg: 'bg-[#E9C46A]/10', text: 'text-[#C5A03A]', label: 'Diterima' };
      case 'diproses':
        return { border: 'border-l-4 border-[#40916C]', bg: 'bg-[#40916C]/10', text: 'text-[#40916C]', label: 'Diproses' };
      case 'selesai':
        return { border: 'border-l-4 border-[#457B9D]', bg: 'bg-[#457B9D]/10', text: 'text-[#457B9D]', label: 'Selesai' };
      case 'ditolak':
        return { border: 'border-l-4 border-[#E76F51]', bg: 'bg-[#E76F51]/10', text: 'text-[#E76F51]', label: 'Ditolak' };
      default:
        return { border: 'border-l-4 border-gray-200', bg: 'bg-gray-50', text: 'text-gray-400', label: status };
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text">
      
      {/* Detail Tracking Panel View */}
      {selectedAspiration ? (
        <div className="space-y-6 animate-fade-in">
          {/* Detail Header */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <button 
                onClick={() => setSelectedAspiration(null)}
                className="text-xs font-bold text-sage-green hover:text-forest-green flex items-center gap-1.5 transition-colors cursor-pointer mb-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span>Kembali ke Daftar</span>
              </button>
              <h3 className="text-sm font-mono text-gray-400">Resi Pemicu: <span className="font-semibold text-gray-700">{selectedAspiration.tracking_number}</span></h3>
              <h2 className="text-xl font-montserrat font-bold text-forest-green mt-1">{selectedAspiration.subject}</h2>
            </div>
            
            <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${getStatusConfig(selectedAspiration.status).bg} ${getStatusConfig(selectedAspiration.status).text}`}>
              {getStatusConfig(selectedAspiration.status).label}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Detail Information Card */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-soft space-y-4">
              <div>
                <h4 className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Kategori</h4>
                <p className="text-sm font-semibold text-forest-green mt-0.5">{selectedAspiration.category}</p>
              </div>
              
              <div>
                <h4 className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Deskripsi Lengkap</h4>
                <p className="text-sm text-gray-600 mt-1.5 leading-relaxed whitespace-pre-wrap">{selectedAspiration.description}</p>
              </div>

              {/* Responder Box */}
              {(selectedAspiration.status === 'selesai' || selectedAspiration.status === 'ditolak') && selectedAspiration.response_text && (
                <div className="p-5 bg-mint-green/10 border border-mint-green/20 rounded-xl mt-4">
                  <h4 className="text-xs font-bold text-forest-green flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-sage-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    <span>Tanggapan Resmi Pengurus:</span>
                  </h4>
                  <p className="text-sm text-gray-600 mt-2 leading-relaxed italic">
                    "{selectedAspiration.response_text}"
                  </p>
                  {selectedAspiration.responder && (
                    <div className="text-[10px] text-gray-400 mt-3 font-semibold">
                      Oleh: {selectedAspiration.responder.name} ({selectedAspiration.responder.role === 'admin' ? 'Administrator' : 'Staf Program Studi'})
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Timeline Tracker (Jatiroyom Style) */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
              <h3 className="font-montserrat font-bold text-base text-forest-green mb-6">Status Pelacakan</h3>

              <div className="relative pl-6 border-l-2 border-gray-100 space-y-8">
                {/* Step 1: Diterima */}
                <div className="relative">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-golden-yellow flex items-center justify-center text-white ring-4 ring-golden-yellow/20">
                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-forest-green">Aspirasi Diterima</h5>
                    <p className="text-[11px] text-gray-400 mt-0.5">Aspirasi masuk ke sistem antrean.</p>
                    <span className="text-[9.5px] font-mono text-gray-400 block mt-1">
                      {new Date(selectedAspiration.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB
                    </span>
                  </div>
                </div>

                {/* Step 2: Diproses */}
                <div className="relative">
                  {selectedAspiration.status === 'diproses' || selectedAspiration.status === 'selesai' || selectedAspiration.status === 'ditolak' ? (
                    <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-sage-green flex items-center justify-center text-white ring-4 ring-sage-green/20">
                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  ) : (
                    <div className="absolute -left-[29px] top-1.5 w-2.5 h-2.5 rounded-full bg-gray-200" />
                  )}
                  <div className={selectedAspiration.status === 'diterima' ? 'opacity-40' : ''}>
                    <h5 className="text-sm font-bold text-forest-green">Sedang Ditinjau</h5>
                    <p className="text-[11px] text-gray-400 mt-0.5">Aduan sedang dikaji oleh divisi terkait.</p>
                  </div>
                </div>

                {/* Step 3: Selesai / Ditolak */}
                <div className="relative">
                  {selectedAspiration.status === 'selesai' ? (
                    <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-[#457B9D] flex items-center justify-center text-white ring-4 ring-[#457B9D]/20">
                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  ) : selectedAspiration.status === 'ditolak' ? (
                    <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-soft-red flex items-center justify-center text-white ring-4 ring-soft-red/20">
                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </div>
                  ) : (
                    <div className="absolute -left-[29px] top-1.5 w-2.5 h-2.5 rounded-full bg-gray-200" />
                  )}
                  <div className={selectedAspiration.status === 'diterima' || selectedAspiration.status === 'diproses' ? 'opacity-40' : ''}>
                    <h5 className="text-sm font-bold text-forest-green">
                      {selectedAspiration.status === 'ditolak' ? 'Pernyataan Ditolak' : 'Tuntas Diselesaikan'}
                    </h5>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {selectedAspiration.status === 'ditolak' ? 'Aspirasi ditolak dengan alasan tertentu.' : 'Pengurus memberikan jawaban/tanggapan tertulis.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // Main List View
        <div className="space-y-6 animate-fade-in">
          
          {/* Header Card */}
          <div className="bg-white p-6 rounded-2xl border-l-4 border-sage-green shadow-soft flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-2xl font-montserrat font-bold text-forest-green">Aspirasi Saya</h2>
              <p className="text-gray-400 mt-1 text-xs">
                Wadah aspirasi mahasiswa Teknik Logistik. Kirimkan saran, keluhan, atau pertanyaan Anda.
              </p>
            </div>
            
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>Ajukan Aspirasi Baru</span>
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

          {/* Aspirations Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3].map(n => (
                <div key={n} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm animate-pulse space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  <div className="h-5 bg-gray-200 rounded w-2/3"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : aspirations.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-gray-100 shadow-soft text-center max-w-xl mx-auto">
              <svg className="w-16 h-16 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
              </svg>
              <h3 className="font-montserrat font-bold text-lg text-forest-green mb-1">Belum Ada Aspirasi</h3>
              <p className="text-gray-400 text-xs leading-relaxed mb-6">
                Anda belum pernah mengajukan aspirasi apa pun. Masukan Anda sangat berharga bagi Program Studi!
              </p>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Kirim Aspirasi Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {aspirations.map((asp) => (
                <div 
                  key={asp.id}
                  onClick={() => setSelectedAspiration(asp)}
                  className={`bg-white p-5 rounded-2xl border border-gray-100 shadow-soft hover-lift transition-all duration-300 flex flex-col justify-between cursor-pointer ${getStatusConfig(asp.status).border}`}
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-[10px] font-mono font-semibold text-gray-400">{asp.tracking_number}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${getStatusConfig(asp.status).bg} ${getStatusConfig(asp.status).text}`}>
                        {getStatusConfig(asp.status).label}
                      </span>
                    </div>
                    
                    <h3 className="font-montserrat font-bold text-forest-green text-base line-clamp-1">{asp.subject}</h3>
                    <p className="text-xs text-gray-400 font-semibold">{asp.category}</p>
                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mt-1">{asp.description}</p>
                  </div>
                  
                  <div className="border-t border-gray-50 pt-3 mt-4 flex items-center justify-between text-[10px] text-gray-400 font-medium">
                    <span>
                      {new Date(asp.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="text-sage-green font-bold flex items-center gap-0.5">
                      <span>Lacak Progres</span>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Submit New Aspiration Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden max-w-lg w-full max-h-[90vh] flex flex-col animate-scale-in">
            {/* Modal Header */}
            <div className="bg-forest-green text-white p-5 flex justify-between items-center">
              <h3 className="font-montserrat font-bold text-lg">Ajukan Aspirasi Baru</h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-grow">
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Subjek / Judul Singkat</label>
                <input 
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="Misal: Perbaikan AC Kelas, Usulan Pengadaan Modul"
                  required
                  className={`w-full px-4 py-2.5 bg-light-gray/20 border ${formErrors.subject ? 'border-soft-red' : 'border-gray-200'} focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all`}
                />
                {formErrors.subject && (
                  <span className="text-[10px] text-soft-red font-medium mt-1 block">{formErrors.subject[0]}</span>
                )}
              </div>

              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Kategori</label>
                <select 
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                >
                  <option value="Akademik">Akademik</option>
                  <option value="Fasilitas">Fasilitas</option>
                  <option value="Kegiatan">Kegiatan</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Deskripsi Lengkap</label>
                <textarea 
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Jelaskan aspirasi Anda secara lengkap. Berikan rincian seperti nama ruangan atau konteks kegiatan jika relevan."
                  required
                  className={`w-full px-4 py-2.5 bg-light-gray/20 border ${formErrors.description ? 'border-soft-red' : 'border-gray-200'} focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all resize-none`}
                />
                {formErrors.description && (
                  <span className="text-[10px] text-soft-red font-medium mt-1 block">{formErrors.description[0]}</span>
                )}
              </div>

              {/* Modal Footer Buttons */}
              <div className="pt-2 flex justify-end gap-2.5 border-t border-gray-100 mt-5">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 border border-gray-200 text-gray-500 font-bold text-xs rounded-xl hover:bg-light-gray/40 transition-colors cursor-pointer"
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
                  <span>Kirim Aspirasi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
