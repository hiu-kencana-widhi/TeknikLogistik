import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function ManageMembersPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    angkatan: '',
    keyword: '',
  });

  const [alertMsg, setAlertMsg] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const PREDIKAT_OPTIONS = [
    'Dengan Pujian (Cumlaude)',
    'Sangat Memuaskan',
    'Memuaskan',
    'Cukup'
  ];

  const [editingAlumniId, setEditingAlumniId] = useState(null);
  const [alumniFormData, setAlumniFormData] = useState({ ipk_lulus: '', predikat_kelulusan: '', keterangan_alumni: '' });
  const [previousStatus, setPreviousStatus] = useState({});

  const handleEditAlumni = (member) => {
    setEditingAlumniId(member.id);
    setAlumniFormData({
      ipk_lulus: member.ipk_lulus !== null && member.ipk_lulus !== undefined ? String(member.ipk_lulus) : '',
      predikat_kelulusan: member.predikat_kelulusan || '',
      keterangan_alumni: member.keterangan_alumni || '',
    });
  };

  const handleCancelAlumni = (member) => {
    console.log('[handleCancelAlumni] Cancelled for member:', member);
    setEditingAlumniId(null);
  };

  const handleSaveAlumni = async (memberId) => {
    console.log('[handleSaveAlumni] Saving for memberId:', memberId, alumniFormData);
    setActionLoadingId(memberId);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/members/${memberId}/status`, {
        status: 'alumni',
        ipk_lulus: alumniFormData.ipk_lulus,
        predikat_kelulusan: alumniFormData.predikat_kelulusan,
        keterangan_alumni: alumniFormData.keterangan_alumni,
      });
      
      setMembers(prev => prev.map(m => m.id == memberId ? response.data.data : m));
      setEditingAlumniId(null);
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Gagal menyimpan data kelulusan.';
      setAlertMsg({ type: 'error', text });
    } finally {
      setActionLoadingId(null);
    }
  };

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/members', { params: filters });
      setMembers(response.data.data);
    } catch (error) {
      console.error('Error fetching admin members list:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [filters.status, filters.angkatan]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchMembers();
  };

  const handleStatusChange = async (memberId, nextStatus) => {
    console.log('[handleStatusChange] Called:', { memberId, nextStatus });
    setActionLoadingId(memberId);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/members/${memberId}/status`, { status: nextStatus });
      
      // Update local listing status
      setMembers(prev => prev.map(m => m.id == memberId ? response.data.data : m));
      
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();

      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Gagal merubah status anggota.';
      setAlertMsg({ type: 'error', text });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    setActionLoadingId(memberId);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/members/${memberId}/role`, { role: nextRole });
      
      // Update local listing role
      setMembers(prev => prev.map(m => m.id == memberId ? response.data.data : m));
      
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();

      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      const text = error.response?.data?.message || 'Gagal merubah role anggota.';
      setAlertMsg({ type: 'error', text });
    } finally {
      setActionLoadingId(null);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'aktif':
        return 'bg-mint-green/20 text-forest-green border border-mint-green/10';
      case 'alumni':
        return 'bg-blue-500/10 text-blue-600 border border-blue-500/20';
      case 'pending':
        return 'bg-golden-yellow/20 text-dark-text border border-golden-yellow/10';
      case 'nonaktif':
        return 'bg-soft-red/10 text-soft-red border border-soft-red/10';
      default:
        return 'bg-gray-100 text-gray-500';
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      
      {/* Sleek Typography Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Verifikasi & Aktivasi Anggota</h1>
          <p className="text-xs text-gray-500 mt-1">
            Kelola status registrasi dan moderasi akun mahasiswa Teknik Logistik secara terpusat.
          </p>
        </div>
        <button 
          onClick={fetchMembers}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:border-forest-green hover:bg-forest-green/5 text-slate-700 hover:text-forest-green font-bold text-xs rounded-xl transition-all cursor-pointer bg-white shadow-sm"
        >
          <i className="bi bi-arrow-clockwise"></i> Segarkan Data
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

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-soft">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Status Akun</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-3 py-2 bg-light-gray/20 border border-gray-200 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all"
            >
              <option value="">Semua Status</option>
              <option value="pending">Pending (Menunggu)</option>
              <option value="aktif">Aktif</option>
              <option value="alumni">Alumni</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Angkatan</label>
            <select
              value={filters.angkatan}
              onChange={(e) => setFilters(prev => ({ ...prev, angkatan: e.target.value }))}
              className="w-full px-3 py-2 bg-light-gray/20 border border-gray-200 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all"
            >
              <option value="">Semua Angkatan</option>
              {Array.from({ length: 7 }, (_, i) => 2020 + i).map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex gap-2">
            <div className="flex-grow">
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Cari Anggota</label>
              <input
                type="text"
                placeholder="Cari nama, NIM, email..."
                value={filters.keyword}
                onChange={(e) => setFilters(prev => ({ ...prev, keyword: e.target.value }))}
                className="w-full px-3 py-2 bg-light-gray/20 border border-gray-200 focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-xs outline-none transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-xl shadow-sm transition-all duration-200 cursor-pointer self-end h-[34px] border-0"
            >
              Cari
            </button>
          </div>
        </form>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-gray-400 animate-pulse">Memuat data anggota...</div>
          ) : members.length === 0 ? (
            <div className="p-10 text-center text-xs text-gray-400">Tidak ada anggota yang ditemukan.</div>
          ) : (
            <table className="min-w-full text-xs">
              <thead>
                <tr className="border-b border-gray-50 text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                  <th className="px-6 py-4 text-left">Anggota</th>
                  <th className="px-6 py-4 text-left">NIM / Angkatan</th>
                  <th className="px-6 py-4 text-left">Kontak</th>
                  <th className="px-6 py-4 text-left">Status</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {members.map((member) => {
                  const isEditingAlumni = editingAlumniId == member.id;
                  const isAlumni = member.status === 'alumni';
                  return (
                    <tr key={member.id} className="hover:bg-cream/10 transition-colors align-top">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {member.photo_path ? (
                            <img src={member.photo_path} alt={member.name} className="w-9 h-9 rounded-full object-cover border border-mint-green shadow-sm" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-mint-green text-forest-green font-bold flex items-center justify-center text-xs shadow-sm">
                              {member.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-forest-green text-xs">{member.name}</div>
                            <select
                              value={member.role}
                              disabled={actionLoadingId === member.id}
                              onChange={(e) => handleRoleChange(member.id, e.target.value)}
                              className="mt-1 px-1.5 py-0.5 bg-light-gray/20 border border-gray-200/50 rounded-lg text-[9px] font-bold uppercase tracking-wider text-slate-500 focus:outline-none focus:border-forest-green transition-all cursor-pointer block"
                            >
                              <option value="anggota">Mahasiswa</option>
                              <option value="dosen">Dosen</option>
                              <option value="pengurus">Pengurus</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                        </div>

                        {/* Inline Alumni Graduation Form */}
                        {isEditingAlumni && (
                          <div className="mt-3 pt-3 border-t border-gray-100 max-w-sm">
                            <div className="space-y-3 bg-slate-50/80 p-3 rounded-xl border border-slate-100/60 animate-fade-in text-left">
                              <div className="text-[10px] text-forest-green font-bold uppercase tracking-wider">Atur Data Kelulusan</div>
                              <div>
                                <label className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">IPK Kelulusan</label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0.00"
                                  max="4.00"
                                  placeholder="Contoh: 3.85"
                                  value={alumniFormData.ipk_lulus}
                                  onChange={(e) => setAlumniFormData(p => ({ ...p, ipk_lulus: e.target.value }))}
                                  className="w-full px-2.5 py-1 bg-white border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-lg text-xs outline-none transition-all"
                                />
                              </div>
                              <div>
                                <label className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Predikat Kelulusan</label>
                                <select
                                  value={PREDIKAT_OPTIONS.includes(alumniFormData.predikat_kelulusan) ? alumniFormData.predikat_kelulusan : (alumniFormData.predikat_kelulusan ? 'Lainnya' : '')}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === 'Lainnya') {
                                      setAlumniFormData(p => ({ ...p, predikat_kelulusan: '' }));
                                    } else {
                                      setAlumniFormData(p => ({ ...p, predikat_kelulusan: val }));
                                    }
                                  }}
                                  className="w-full px-2.5 py-1 bg-white border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-lg text-xs outline-none transition-all"
                                >
                                  <option value="">-- Pilih Predikat --</option>
                                  {PREDIKAT_OPTIONS.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                  <option value="Lainnya">Lainnya (Kustom)</option>
                                </select>
                                {!PREDIKAT_OPTIONS.includes(alumniFormData.predikat_kelulusan) && (
                                  <input
                                    type="text"
                                    placeholder="Ketik predikat kustom..."
                                    value={alumniFormData.predikat_kelulusan}
                                    onChange={(e) => setAlumniFormData(p => ({ ...p, predikat_kelulusan: e.target.value }))}
                                    className="w-full mt-2 px-2.5 py-1 bg-white border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-lg text-xs outline-none transition-all"
                                  />
                                )}
                              </div>
                              <div>
                                <label className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block mb-0.5">Keterangan Tambahan</label>
                                <textarea
                                  rows={2}
                                  placeholder="Contoh: Lulus 3.5 tahun, Lulusan Terbaik, Mahasiswa Berprestasi..."
                                  value={alumniFormData.keterangan_alumni}
                                  onChange={(e) => setAlumniFormData(p => ({ ...p, keterangan_alumni: e.target.value }))}
                                  className="w-full px-2.5 py-1.5 bg-white border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-lg text-xs outline-none transition-all resize-none leading-relaxed"
                                />
                              </div>
                              <div className="flex gap-2 justify-end pt-1">
                                <button
                                  type="button"
                                  disabled={actionLoadingId === member.id}
                                  onClick={() => handleSaveAlumni(member.id)}
                                  className="px-2.5 py-1 bg-forest-green hover:bg-sage-green disabled:bg-gray-300 text-white text-[10px] font-bold rounded-lg transition-all cursor-pointer border-0"
                                >
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCancelAlumni(member)}
                                  className="px-2.5 py-1 border border-gray-200 text-[10px] font-bold rounded-lg text-slate-500 hover:bg-slate-100 bg-white transition-all cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-mono font-semibold text-gray-600">{member.nim}</div>
                        <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                          {member.role === 'dosen' ? 'Dosen' : `Tahun ${member.angkatan}`}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-600">{member.email}</div>
                        <div className="text-gray-400 font-mono mt-0.5 text-[10px]">{member.phone || '-'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${getStatusStyle(member.status)}`}>
                          {member.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <select
                            value={member.status}
                            disabled={actionLoadingId == member.id}
                            onChange={(e) => handleStatusChange(member.id, e.target.value)}
                            className="px-2.5 py-1.5 bg-light-gray/40 border border-gray-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-forest-green focus:ring-2 focus:ring-mint-green/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <option value="pending">Pending</option>
                            <option value="aktif">Aktif</option>
                            <option value="alumni">Alumni</option>
                            <option value="nonaktif">Nonaktif</option>
                          </select>
                          <button
                            type="button"
                            disabled={member.status !== 'alumni' || actionLoadingId == member.id}
                            onClick={() => handleEditAlumni(member)}
                            className="px-2.5 py-1 border border-gray-200 text-[10px] font-bold rounded-lg text-slate-600 bg-white hover:bg-slate-50 hover:text-forest-green disabled:bg-light-gray/20 disabled:text-gray-300 disabled:border-gray-100 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <i className="bi bi-pencil-square"></i> Atur Kelulusan
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
