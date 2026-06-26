import React, { useState, useEffect } from 'react';
import useAuth from '../../hooks/useAuth';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function AdminDashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [stats, setStats] = useState({
    totalMembers: 0,
    pendingMembers: 0,
    newAspirations: 0,
  });

  const [pendingList, setPendingList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [alertMsg, setAlertMsg] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch members, aspirations
      const [membersRes, aspRes] = await Promise.all([
        api.get('/admin/members'),
        api.get('/aspirations'),
      ]);

      const membersList = membersRes.data.data;
      const aspirationsList = aspRes.data.data;

      const totalMem = membersList.length;
      const pendingMem = membersList.filter(m => m.status === 'pending').length;
      const newAsp = aspirationsList.filter(a => a.status === 'diterima').length;

      setStats({
        totalMembers: totalMem,
        pendingMembers: pendingMem,
        newAspirations: newAsp,
      });

      // Filter only pending users for the approval list
      setPendingList(membersList.filter(m => m.status === 'pending'));
    } catch (error) {
      console.error('Error fetching admin dashboard statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleApprove = async (id, name) => {
    setActionId(id);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/members/${id}/status`, { status: 'aktif' });
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      fetchDashboardData();
      
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menyetujui pendaftaran.' });
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id, name) => {
    if (!confirm(`Apakah Anda yakin ingin menolak pendaftaran ${name}?`)) return;
    setActionId(id);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/members/${id}/status`, { status: 'nonaktif' });
      setAlertMsg({ type: 'success', text: `Pendaftaran ${name} berhasil ditolak (status dinonaktifkan).` });
      playSuccessSound();
      fetchDashboardData();

      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menolak pendaftaran.' });
    } finally {
      setActionId(null);
    }
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 11) return 'Selamat Pagi';
    if (hours < 15) return 'Selamat Siang';
    if (hours < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      
      {/* Header and Live Greeting Info */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-montserrat tracking-tight text-forest-green">Dasbor Administrasi</h1>
          <p className="text-xs text-gray-500 mt-1">
            {getGreeting()}, <span className="font-semibold text-sage-green">{user?.name}</span>. Hari ini adalah {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.
          </p>
        </div>
        <button 
          onClick={fetchDashboardData}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:border-forest-green hover:bg-forest-green/5 text-slate-700 hover:text-forest-green font-bold text-xs rounded-xl transition-all cursor-pointer bg-white shadow-sm"
        >
          <i className="bi bi-arrow-clockwise"></i> Segarkan Dasbor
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

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2/3 width) - Operations Area */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Verification Widget Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
            <div className="border-b border-gray-50 pb-4 mb-4">
              <h3 className="text-base font-bold font-montserrat text-forest-green flex items-center gap-2">
                <i className="bi bi-shield-fill-check text-sage-green"></i> Pengajuan Aktivasi Anggota
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                Verifikasi dan aktifkan akun pendaftar baru mahasiswa Teknik Logistik agar dapat mengakses portal.
              </p>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-10 text-center text-xs text-gray-400 animate-pulse">Memuat data pengajuan...</div>
              ) : pendingList.length === 0 ? (
                <div className="p-10 text-center text-xs text-gray-400 bg-cream/10 rounded-2xl border border-dashed border-gray-200">
                  <i className="bi bi-person-check text-3xl text-sage-green mb-3 block"></i>
                  Tidak ada pengajuan aktivasi tertunda saat ini. Semua akun anggota telah aktif!
                </div>
              ) : (
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-50 text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                      <th className="px-4 py-3 text-left">Nama Lengkap</th>
                      <th className="px-4 py-3 text-left">NIM</th>
                      <th className="px-4 py-3 text-left">Angkatan</th>
                      <th className="px-4 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {pendingList.map((member) => (
                      <tr key={member.id} className="hover:bg-cream/10 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-mint-green text-forest-green font-bold flex items-center justify-center text-xs">
                              {member.name?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-forest-green">{member.name}</span>
                              <span className="text-[10px] text-gray-400 block mt-0.5">{member.email || 'Tidak ada email'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-gray-400">{member.nim}</td>
                        <td className="px-4 py-3 text-gray-500 font-medium">{member.angkatan}</td>
                        <td className="px-4 py-3 text-center space-x-2">
                          <button 
                            onClick={() => handleApprove(member.id, member.name)}
                            disabled={actionId === member.id}
                            className="px-3 py-1.5 bg-forest-green hover:bg-sage-green text-white font-bold text-xs rounded-lg transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-1 shadow-sm border-0"
                          >
                            <i className="bi bi-check-lg"></i> Setujui
                          </button>
                          <button 
                            onClick={() => handleReject(member.id, member.name)}
                            disabled={actionId === member.id}
                            className="px-3 py-1.5 bg-transparent hover:bg-soft-red/10 text-slate-500 hover:text-soft-red font-bold text-xs rounded-lg transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-1 border border-gray-200 hover:border-soft-red/20"
                          >
                            <i className="bi bi-x-lg"></i> Tolak
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Quick Access Area */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
            <div className="border-b border-gray-50 pb-3 mb-4">
              <h3 className="text-base font-bold font-montserrat text-forest-green flex items-center gap-2">
                <i className="bi bi-clock-history text-sage-green"></i> Informasi Sistem & Akses Cepat
              </h3>
            </div>
            <div className="max-w-md text-xs">
              <div className="p-4 bg-cream/25 border border-gray-100 rounded-xl hover:border-mint-green/30 transition-all">
                <h4 className="font-bold text-forest-green mb-1 flex items-center gap-1.5">
                  <i className="bi bi-envelope-paper text-sage-green"></i> Permohonan Surat
                </h4>
                <p className="text-gray-500 mb-3 leading-relaxed">
                  Periksa dan proses pengajuan surat administrasi dari mahasiswa Teknik Logistik.
                </p>
                <a href="/admin/surat" className="font-bold text-sage-green hover:text-forest-green transition-colors inline-flex items-center gap-1">
                  Kelola Surat <i className="bi bi-arrow-right text-[10px]"></i>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1/3 width) - Metrics & Profile summary */}
        <div className="space-y-6">
          
          {/* Metrik Sistem Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
            <h3 className="text-base font-bold font-montserrat text-forest-green mb-4 pb-2 border-b border-gray-50">
              Metrik Sistem
            </h3>
            
            <div className="space-y-5">
              {/* Metric 1 */}
              <div>
                <div className="flex justify-between items-end mb-1">
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total Anggota</span>
                  <span className="text-xl font-bold font-mono text-forest-green">{stats.totalMembers}</span>
                </div>
                <p className="text-[10px] text-gray-400 leading-normal">
                  Mahasiswa yang akunnya telah aktif dalam portal Teknik Logistik.
                </p>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div 
                    className="bg-forest-green h-full rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, (stats.totalMembers / (stats.totalMembers + stats.pendingMembers || 1)) * 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Metric 2 */}
              <div className="pt-2 border-t border-gray-50">
                <div className="flex justify-between items-end mb-1">
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Menunggu Aktivasi</span>
                  <span className={`text-xl font-bold font-mono ${stats.pendingMembers > 0 ? 'text-amber-500 font-extrabold' : 'text-slate-400'}`}>
                    {stats.pendingMembers}
                  </span>
                </div>
                <p className="text-[10px] text-gray-400 leading-normal">
                  Akun mahasiswa pendaftar baru yang memerlukan verifikasi manual.
                </p>
              </div>


            </div>
          </div>

          {/* Profile Sesi Pengurus Card */}
          <div className="bg-gradient-to-br from-forest-green to-sage-green p-6 rounded-2xl text-white shadow-soft relative overflow-hidden">
            <div className="absolute right-0 bottom-0 w-24 h-24 bg-white/5 rounded-full blur-xl pointer-events-none"></div>
            <h4 className="text-sm font-bold font-montserrat mb-3 flex items-center gap-1.5">
              <i className="bi bi-person-badge"></i> Sesi Pengurus
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="text-white/60">Nama</span>
                <span className="font-bold">{user?.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="text-white/60">NIM</span>
                <span className="font-mono">{user?.nim}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/10">
                <span className="text-white/60">Hak Akses</span>
                <span className="font-bold capitalize bg-white/20 px-2 py-0.5 rounded text-[10px]">{user?.role}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-white/60">Status Sesi</span>
                <span className="text-emerald-300 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block"></span> Terhubung
                </span>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
