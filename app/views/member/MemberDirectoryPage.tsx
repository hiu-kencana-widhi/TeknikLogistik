import React, { useState, useEffect } from 'react';
import useAuth from '../../hooks/useAuth';
import useDebounce from '../../hooks/useDebounce';
import api from '../../api/axios';

export default function MemberDirectoryPage() {
  const { user: currentUser } = useAuth();
  
  const [keyword, setKeyword] = useState('');
  const [members, setMembers] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Detail View State
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'detail'
  const [selectedMember, setSelectedMember] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 400);

  useEffect(() => {
    const fetchMembers = async () => {
      setLoading(true);
      try {
        const currentAngkatan = debouncedKeyword ? '' : (currentUser?.angkatan || '');
        const response = await api.get(`/members/search?keyword=${debouncedKeyword}&angkatan=${currentAngkatan}&page=${page}&limit=8`);
        setMembers(response.data.data);
        setMeta(response.data.meta);
      } catch (error) {
        console.error('Error fetching members:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMembers();
  }, [debouncedKeyword, currentUser?.angkatan, page]);

  // Reset page to 1 when search filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedKeyword, currentUser?.angkatan]);

  const handleOpenDetail = async (memberId) => {
    setModalLoading(true);
    setViewMode('detail');
    // Set base member info immediately (we have it in card already)
    const baseInfo = members.find(m => m.id === memberId);
    setSelectedMember(baseInfo);
    
    try {
      const response = await api.get(`/members/${memberId}`);
      // Merge detailed info (sensitive data if available)
      setSelectedMember(response.data.data);
    } catch (error) {
      console.error('Error fetching member detail:', error);
    } finally {
      setModalLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedMember(null);
    setViewMode('list');
  };

  return (
    <div className="space-y-8 font-poppins pt-6">
      {viewMode === 'list' ? (
        <>
          {/* Page Title */}
          <div className="bg-white p-6 rounded-2xl border-l-4 border-sage-green shadow-soft">
            <h2 className="text-2xl font-montserrat font-bold text-forest-green">
              Direktori Anggota {currentUser?.angkatan ? `Angkatan ${currentUser.angkatan}` : ''}
            </h2>
            <p className="text-gray-400 mt-1 text-xs">
              Cari dan temukan rekan satu angkatan Anda di Teknik Logistik.
            </p>
          </div>

          {/* Search Bar */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-soft">
            
            {/* Search Input */}
            <div className="relative w-full">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="pl-10 w-full px-3 py-2.5 bg-light-gray/40 border border-gray-200 rounded-xl text-sm text-dark-text placeholder-gray-400 focus:outline-none focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-250"
                placeholder="Cari nama, NIM, angkatan lain, atau alumni..."
              />
              {keyword && (
                <button 
                  onClick={() => setKeyword('')} 
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

          </div>

          {/* Grid List */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <div key={i} className="bg-white p-5 rounded-2xl border border-gray-50 h-60 animate-pulse shadow-soft" />
              ))}
            </div>
          ) : members.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-gray-100 shadow-soft text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-forest-green/5 text-forest-green flex items-center justify-center mx-auto shadow-inner">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="space-y-1">
                <h4 className="text-forest-green font-bold text-lg">Anggota Tidak Ditemukan</h4>
                <p className="text-gray-400 text-xs max-w-xs mx-auto">Coba kata kunci lain.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {members.map(member => (
                <div key={member.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft hover-lift transition-all duration-300 flex flex-col items-center text-center space-y-4 group">
                  {/* Profile Image */}
                  {member.photo_path ? (
                    <img 
                      src={member.photo_path} 
                      alt={member.name} 
                      className="w-20 h-20 rounded-full object-cover border-2 border-mint-green shadow-sm transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-mint-green/10 text-forest-green border-2 border-mint-green/20 font-bold flex items-center justify-center text-2xl shadow-inner transition-transform duration-300 group-hover:scale-105">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="space-y-1.5 w-full">
                    <h3 className="font-montserrat font-bold text-sm text-forest-green truncate w-full" title={member.name}>
                      {member.name}
                    </h3>
                    <p className="text-[10px] text-gray-400 font-mono font-semibold">{member.nim}</p>
                    <div className="pt-1">
                      {member.role === 'dosen' ? (
                        <span className="bg-blue-500/10 text-blue-600 font-bold text-[9px] uppercase px-2.5 py-0.5 rounded-full border border-blue-500/20">
                          Dosen
                        </span>
                      ) : member.status === 'alumni' ? (
                        <div className="flex flex-wrap gap-1 justify-center">
                          <span className="bg-blue-500/10 text-blue-600 font-bold text-[9px] uppercase px-2.5 py-0.5 rounded-full border border-blue-500/20">
                            Alumni
                          </span>
                          <span className="bg-mint-green/20 text-forest-green font-bold text-[9px] uppercase px-2.5 py-0.5 rounded-full border border-mint-green/10">
                            {member.angkatan}
                          </span>
                        </div>
                      ) : (
                        <span className="bg-mint-green/20 text-forest-green font-bold text-[9px] uppercase px-2.5 py-0.5 rounded-full border border-mint-green/10">
                          Angkatan {member.angkatan}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Social Media Links */}
                  {(member.social_instagram || member.social_facebook || member.social_threads || member.social_twitter || member.social_github) ? (
                    <div className="flex items-center justify-center gap-3.5 py-1 w-full">
                      {member.social_instagram && (
                        <a 
                          href={member.social_instagram.startsWith('http') ? member.social_instagram : `https://instagram.com/${member.social_instagram}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-pink-600 transition-colors text-base"
                          title="Instagram"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <i className="bi bi-instagram"></i>
                        </a>
                      )}
                      {member.social_facebook && (
                        <a 
                          href={member.social_facebook.startsWith('http') ? member.social_facebook : `https://facebook.com/${member.social_facebook}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-blue-600 transition-colors text-base"
                          title="Facebook"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <i className="bi bi-facebook"></i>
                        </a>
                      )}
                      {member.social_threads && (
                        <a 
                          href={member.social_threads.startsWith('http') ? member.social_threads : `https://threads.net/@${member.social_threads}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-black transition-colors text-base"
                          title="Threads"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <i className="bi bi-threads"></i>
                        </a>
                      )}
                      {member.social_twitter && (
                        <a 
                          href={member.social_twitter.startsWith('http') ? member.social_twitter : `https://twitter.com/${member.social_twitter}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-slate-900 transition-colors text-base"
                          title="Twitter/X"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <i className="bi bi-twitter-x"></i>
                        </a>
                      )}
                      {member.social_github && (
                        <a 
                          href={member.social_github.startsWith('http') ? member.social_github : `https://github.com/${member.social_github}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-slate-400 hover:text-slate-800 transition-colors text-base"
                          title="GitHub"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <i className="bi bi-github"></i>
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="h-7"></div>
                  )}

                  <button 
                    onClick={() => handleOpenDetail(member.id)}
                    className="w-full py-2 bg-forest-green/5 hover:bg-forest-green text-forest-green hover:text-white font-bold text-xs rounded-xl transition-all duration-200 cursor-pointer border border-forest-green/10 shadow-sm"
                  >
                    Lihat Profil
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4">
              <button
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="px-4 py-2 border border-gray-200 text-xs font-semibold rounded-lg bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Sebelumnya
              </button>
              <span className="text-xs font-mono text-gray-500">
                Halaman {page} dari {meta.last_page}
              </span>
              <button
                onClick={() => setPage(p => Math.min(p + 1, meta.last_page))}
                disabled={page === meta.last_page}
                className="px-4 py-2 border border-gray-200 text-xs font-semibold rounded-lg bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Selanjutnya
              </button>
            </div>
          )}
        </>
      ) : (
        selectedMember && (
          <div className="space-y-8 animate-fade-in">

            {/* Back Button */}
            <button
              onClick={handleCloseDetail}
              className="text-xs font-bold text-slate-400 hover:text-forest-green flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Kembali ke Direktori
            </button>

            {/* Profile Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-8 border-b border-slate-100">
              {/* Avatar */}
              <div className="shrink-0">
                {selectedMember.photo_path ? (
                  <img
                    src={selectedMember.photo_path}
                    alt={selectedMember.name}
                    className="w-24 h-24 rounded-2xl object-cover border border-slate-100 shadow-sm"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-forest-green/10 text-forest-green font-bold flex items-center justify-center text-3xl border border-forest-green/10">
                    {selectedMember.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Name & Badges */}
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl font-montserrat font-bold text-slate-800 tracking-tight leading-snug">
                  {selectedMember.name}
                </h1>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  {selectedMember.role === 'dosen' ? 'NIDN/NIP' : 'NIM'}: {selectedMember.nim}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-forest-green/10 text-forest-green border border-forest-green/15">
                    {selectedMember.role === 'dosen' ? 'Dosen' : selectedMember.role}
                  </span>
                  {selectedMember.status === 'alumni' && (
                    <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 border border-blue-500/20">
                      Alumni
                    </span>
                  )}
                  {selectedMember.role !== 'dosen' && (
                    <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
                      Angkatan {selectedMember.angkatan}
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-500 border border-blue-100">
                    {selectedMember.program_studi || 'Teknik Logistik'}
                  </span>
                  {selectedMember.status === 'alumni' && selectedMember.predikat_kelulusan && (
                    <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-600 border border-purple-500/20">
                      🎓 {selectedMember.predikat_kelulusan}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Info Fields */}
            {modalLoading ? (
              <div className="flex items-center gap-3 py-8 text-slate-400">
                <div className="w-5 h-5 border-2 border-slate-200 border-t-forest-green rounded-full animate-spin"></div>
                <span className="text-xs font-medium">Memuat informasi kontak...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-16 gap-y-8">

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Alamat Email</p>
                  <p className="text-sm font-semibold text-slate-700 font-mono">{selectedMember.email || '—'}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nomor Telepon / WA</p>
                  <p className="text-sm font-semibold text-slate-700 font-mono">{selectedMember.phone || '—'}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Alamat Rumah</p>
                  <p className="text-sm font-semibold text-slate-700">{selectedMember.address || '—'}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tanggal Bergabung</p>
                  <p className="text-sm font-semibold text-slate-700">
                    {selectedMember.joined_at
                      ? new Date(selectedMember.joined_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                      : '—'}
                  </p>
                </div>

                {selectedMember.status === 'alumni' ? (
                  <>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">IPK Kelulusan (Alumni)</p>
                      <p className="text-sm font-semibold text-slate-700 font-mono">
                        {selectedMember.ipk_lulus !== null && selectedMember.ipk_lulus !== undefined ? Number(selectedMember.ipk_lulus).toFixed(2) : '—'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Predikat Kelulusan</p>
                      <p className="text-sm font-semibold text-slate-700">
                        {selectedMember.predikat_kelulusan || '—'}
                      </p>
                    </div>
                    {selectedMember.keterangan_alumni && (
                      <div className="space-y-1 col-span-full">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Keterangan Alumni</p>
                        <div className="px-3 py-2 bg-amber-50/60 border border-amber-100 rounded-xl text-sm font-medium text-amber-700 leading-relaxed">
                          {selectedMember.keterangan_alumni}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  selectedMember.role === 'anggota' && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">IPK Terakhir</p>
                      <p className="text-sm font-semibold text-slate-700 font-mono">
                        {selectedMember.ipk_terakhir !== null && selectedMember.ipk_terakhir !== undefined ? Number(selectedMember.ipk_terakhir).toFixed(2) : 'Belum diisi'}
                      </p>
                    </div>
                  )
                )}

                {(selectedMember.social_instagram || selectedMember.social_facebook || selectedMember.social_threads || selectedMember.social_twitter || selectedMember.social_github) && (
                  <div className="space-y-1 col-span-full border-t border-slate-100 pt-4 mt-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Media Sosial</p>
                    <div className="flex flex-wrap gap-4 pt-1">
                      {selectedMember.social_instagram && (
                        <a 
                          href={selectedMember.social_instagram.startsWith('http') ? selectedMember.social_instagram : `https://instagram.com/${selectedMember.social_instagram}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-pink-50 hover:text-pink-600 border border-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-all cursor-pointer"
                        >
                          <i className="bi bi-instagram text-sm"></i> Instagram
                        </a>
                      )}
                      {selectedMember.social_facebook && (
                        <a 
                          href={selectedMember.social_facebook.startsWith('http') ? selectedMember.social_facebook : `https://facebook.com/${selectedMember.social_facebook}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-blue-50 hover:text-blue-600 border border-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-all cursor-pointer"
                        >
                          <i className="bi bi-facebook text-sm"></i> Facebook
                        </a>
                      )}
                      {selectedMember.social_threads && (
                        <a 
                          href={selectedMember.social_threads.startsWith('http') ? selectedMember.social_threads : `https://threads.net/@${selectedMember.social_threads}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 hover:text-black border border-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-all cursor-pointer"
                        >
                          <i className="bi bi-threads text-sm"></i> Threads
                        </a>
                      )}
                      {selectedMember.social_twitter && (
                        <a 
                          href={selectedMember.social_twitter.startsWith('http') ? selectedMember.social_twitter : `https://twitter.com/${selectedMember.social_twitter}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 hover:text-slate-900 border border-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-all cursor-pointer"
                        >
                          <i className="bi bi-twitter-x text-sm"></i> Twitter/X
                        </a>
                      )}
                      {selectedMember.social_github && (
                        <a 
                          href={selectedMember.social_github.startsWith('http') ? selectedMember.social_github : `https://github.com/${selectedMember.social_github}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 hover:text-slate-800 border border-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-all cursor-pointer"
                        >
                          <i className="bi bi-github text-sm"></i> GitHub
                        </a>
                      )}
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>
        )
      )}
    </div>
  );
}
