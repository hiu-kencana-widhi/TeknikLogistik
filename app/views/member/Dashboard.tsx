import React from 'react';
import useAuth from '../../hooks/useAuth';

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      
      {/* Sapaan Welcome Card */}
      <div className="bg-gradient-to-r from-forest-green to-sage-green p-8 rounded-3xl shadow-lg shadow-forest-green/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 text-white relative overflow-hidden">
        {/* Decorative background element */}
        <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute left-1/3 bottom-0 w-24 h-24 bg-white/5 rounded-full blur-xl pointer-events-none"></div>

        <div className="space-y-1 z-10">
          <h2 className="text-2xl sm:text-3xl font-montserrat font-bold tracking-tight">
            Halo, {user?.name || 'Anggota'}!
          </h2>
          <p className="text-white/80 text-xs font-medium">
            NIM: {user?.nim} | Angkatan {user?.angkatan} | Program Studi {user?.program_studi || 'Teknik Logistik'}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Stat 1: Status Akun */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft hover-lift flex items-center gap-4 transition-all duration-300">
          <div className="p-3 bg-mint-green/10 rounded-2xl text-sage-green">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Status Akun</p>
            <p className="text-sm font-bold text-forest-green bg-mint-green/20 px-3 py-1 rounded-full border border-mint-green/10 mt-1 uppercase tracking-wide font-mono inline-block">Aktif</p>
          </div>
        </div>

        {/* Stat 2: Program Studi */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft hover-lift flex items-center gap-4 transition-all duration-300">
          <div className="p-3 bg-mint-green/10 rounded-2xl text-sage-green flex items-center justify-center">
            <i className="bi bi-mortarboard-fill text-2xl text-sage-green leading-none"></i>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Program Studi</p>
            <p className="text-sm font-bold text-forest-green mt-1 uppercase tracking-wide">Teknik Logistik</p>
          </div>
        </div>
      </div>
      
      {/* Quick Help Card */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
        <h3 className="font-montserrat font-bold text-base text-forest-green mb-4 flex items-center gap-2">
          <i className="bi bi-info-circle text-sage-green"></i> Pusat Layanan Mahasiswa
        </h3>
        <div className="grid grid-cols-1 gap-4 text-xs">
          <div className="bg-[#f8fafc] p-5 rounded-2xl space-y-2 border border-transparent hover:border-mint-green/20 transition-all duration-300">
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-sm mb-1">
              <i className="bi bi-whatsapp"></i>
            </div>
            <h4 className="font-bold text-forest-green text-sm">Hubungi Admin / Bantuan Rapat</h4>
            <p className="text-gray-500 leading-relaxed text-xs">Hubungi kontak resmi pengurus untuk bantuan kelas atau koordinasi kegiatan mendadak.</p>
            <a href="https://wa.me/6281234567890" target="_blank" rel="noreferrer" className="font-bold text-emerald-600 hover:text-emerald-700 transition-colors inline-flex items-center gap-1 mt-2 text-xs">
              Chat WhatsApp <i className="bi bi-arrow-right text-[10px]"></i>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
