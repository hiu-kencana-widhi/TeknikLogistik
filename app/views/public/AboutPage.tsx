import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import api from '../../api/axios';

const DEFAULT_SEJARAH = {
  heading: "Sejarah Program Studi",
  paragraphs: [
    "Program Studi Teknik Logistik didirikan untuk merespons kebutuhan mendesak industri nasional dan global akan tenaga ahli logistik yang andal, inovatif, serta sadar lingkungan.",
    "Sejak berdirinya, kami berkomitmen untuk tidak hanya menjadi wadah pengajaran teori perkuliahan, melainkan juga pusat penelitian terapan, pengembangan kepemimpinan, dan implementasi prinsip rekayasa rantai pasok berkelanjutan (*green logistics*).",
    "Kini, Teknik Logistik terus berkembang pesat, meluncurkan portal akademik mahasiswa digital, menjalin kemitraan strategis dengan korporasi logistik global, serta aktif berkontribusi kepada masyarakat demi mewujudkan visi logistik masa depan yang efisien."
  ],
  image_path: "/image/beranda.png",
  image_caption: "Dokumentasi Kegiatan Mahasiswa Teknik Logistik"
};

const DEFAULT_VISIMISI = {
  visi: "Menjadi Program Studi Teknik Logistik yang unggul secara nasional, berintegritas tinggi, terdepan dalam keilmuan rantai pasok, serta aktif berkontribusi dalam pembangunan logistik berkelanjutan.",
  misi: [
    {
      num: '01',
      title: 'Pendidikan Sarjana Berkualitas Tinggi',
      desc: 'Menyelenggarakan perkuliahan edukatif, kurikulum berbasis teknologi, dan praktik lapangan guna menghasilkan sarjana logistik yang kompeten dan siap kerja.'
    },
    {
      num: '02',
      title: 'Penelitian Inovatif Rantai Pasok',
      desc: 'Melaksanakan penelitian terapan di bidang optimasi pergudangan, transportasi, rekayasa logistik berkelanjutan, serta komputasi rantai pasok.'
    },
    {
      num: '03',
      title: 'Sinergi Industri & Pengabdian',
      desc: 'Membangun jejaring kerja sama dengan asosiasi logistik, korporasi nasional, alumni, serta BUMN dalam penyediaan program magang dan riset bersama.'
    },
    {
      num: '04',
      title: 'Implementasi Green Logistics',
      desc: 'Penerapan konsep rantai pasok ramah lingkungan dalam pemecahan masalah riil masyarakat guna mengurangi jejak karbon sektor logistik.'
    }
  ]
};

const DEFAULT_STAFF = [
  { 
    name: "Dr. Ir. Aldi Pratama, M.T.", 
    title: "Ketua Program Studi (Kaprodi)", 
    category: "Dosen", 
    s1: "Teknik Industri, Institut Teknologi Bandung (ITB)", 
    s2: "Teknik Logistik, Institut Teknologi Bandung (ITB)", 
    s3: "Rekayasa Rantai Pasok, Tokyo Institute of Technology", 
    pekerjaan: "Dosen & Konsultan Rantai Pasok Nasional", 
    deskripsi: "Ahli dalam pemodelan transportasi logistik dan optimasi rute distribusi komoditas pangan.", 
    photo_path: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400" 
  },
  { 
    name: "Siti Rahma, M.Sc.", 
    title: "Sekretaris Program Studi", 
    category: "Dosen", 
    s1: "Teknik Industri, Universitas Diponegoro", 
    s2: "Logistics & Operations Management, National Taiwan University (NTU)", 
    s3: "Delft University of Technology (Sedang Menempuh)", 
    pekerjaan: "Dosen & Peneliti Green Logistics", 
    deskripsi: "Fokus pada pengembangan rantai pasok hijau dan efisiensi energi pelabuhan.", 
    photo_path: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400" 
  },
  { 
    name: "Prof. Budi Santoso, Ph.D.", 
    title: "Guru Besar / Dosen Rantai Pasok", 
    category: "Dosen", 
    s1: "Teknik Mesin, Universitas Gadjah Mada", 
    s2: "Systems Engineering, Tokyo Institute of Technology", 
    s3: "Industrial Engineering & Logistics, Tokyo Institute of Technology", 
    pekerjaan: "Tenaga Ahli Kemenko Perekonomian & Ketua ALI", 
    deskripsi: "Pakar sistem logistik nasional dengan pengalaman riset industri global selama 20 tahun.", 
    photo_path: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400" 
  },
  { 
    name: "Dr. Ahmad Fauzi, M.T.", 
    title: "Dosen Logistik Ramah Lingkungan", 
    category: "Dosen", 
    s1: "Teknik Kimia, Universitas Gadjah Mada", 
    s2: "Teknik Lingkungan, Institut Teknologi Bandung (ITB)", 
    s3: "Rekayasa Lingkungan & Green Supply Chain, Kyoto University", 
    pekerjaan: "Penasihat Green Logistics Council Indonesia", 
    deskripsi: "Mengembangkan model rantai pasok karbon rendah untuk industri manufaktur.", 
    photo_path: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400" 
  },
  { 
    name: "Citra Amelia, M.Sc.", 
    title: "Dosen Manajemen Transportasi", 
    category: "Dosen", 
    s1: "Teknik Sipil, Institut Teknologi Sepuluh Nopember (ITS)", 
    s2: "Transport & Infrastructure, Delft University of Technology (TU Delft)", 
    s3: "", 
    pekerjaan: "Staf Ahli Kementerian Perhubungan RI", 
    deskripsi: "Spesialis perancangan infrastruktur multimoda dan sistem pergudangan maritim.", 
    photo_path: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400" 
  },
  { 
    name: "Rian Hidayat, A.Md.", 
    title: "Administrasi Akademik", 
    category: "Staf", 
    s1: "Administrasi Perkantoran, Universitas Diponegoro", 
    s2: "", 
    s3: "", 
    pekerjaan: "Staf Administrasi Sekretariat Prodi", 
    deskripsi: "Melayani administrasi surat-menyurat mahasiswa dan penjadwalan akademik prodi.", 
    photo_path: "" 
  },
  { 
    name: "Nabila Putri, S.E.", 
    title: "Keuangan & Sarana Prasarana", 
    category: "Staf", 
    s1: "Akuntansi, Universitas Negeri Semarang", 
    s2: "", 
    s3: "", 
    pekerjaan: "Bendahara Program Studi", 
    deskripsi: "Mengelola anggaran keuangan prodi serta sarana prasarana penunjang kegiatan perkuliahan.", 
    photo_path: "" 
  }
];

export default function AboutPage() {
  const [activeTab, setActiveTab] = useState('sejarah');
  const [sejarah, setSejarah] = useState(DEFAULT_SEJARAH);
  const [visiMisi, setVisiMisi] = useState(DEFAULT_VISIMISI);
  const [staffList, setStaffList] = useState(DEFAULT_STAFF);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannerImage, setBannerImage] = useState('');

  useEffect(() => {
    const fetchAboutData = async () => {
      try {
        const response = await api.get('/about');
        const settings = response.data?.data || {};
        if (settings.about_sejarah) setSejarah(settings.about_sejarah);
        if (settings.about_visimisi) setVisiMisi(settings.about_visimisi);
        if (settings.page_banners?.about) setBannerImage(settings.page_banners.about);
        
        if (settings.about_divisions) {
          const rawDiv = settings.about_divisions;
          let parsedStaff = [];
          if (Array.isArray(rawDiv)) {
            if (rawDiv.length > 0 && 'roles' in rawDiv[0]) {
              // Old nested division structure, flatten it automatically
              rawDiv.forEach(div => {
                if (Array.isArray(div.roles)) {
                  div.roles.forEach(role => {
                    parsedStaff.push({
                      name: role.name || '',
                      title: role.title || '',
                      category: div.id === 'kaprodi' || div.id === 'dosen' ? 'Dosen' : 'Staf',
                      s1: role.lulusan || '',
                      s2: '',
                      s3: '',
                      pekerjaan: role.bekerja || '',
                      deskripsi: role.deskripsi || '',
                      photo_path: role.photo_path || ''
                    });
                  });
                }
              });
            } else {
              // Already flat structure
              parsedStaff = rawDiv;
            }
          }
          if (parsedStaff.length > 0) {
            setStaffList(parsedStaff);
          }
        }
      } catch (error) {
        console.error('Failed to fetch dynamic about content:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAboutData();
  }, []);

  useEffect(() => {
    if (selectedStaff) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }
    return () => {
      document.body.classList.remove('modal-open');
    };
  }, [selectedStaff]);

  return (
    <div className="bg-cream min-h-screen font-poppins text-dark-text">

      {/* ─── Hero Banner ─── */}
      <div className="relative w-full h-[300px] md:h-[360px] overflow-hidden flex items-center justify-center">
        {/* Background Image (if set by admin) */}
        {bannerImage && (
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0"
            style={{ backgroundImage: `url('${bannerImage}')` }}
          />
        )}
        {/* Background gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#071e0f] via-[#0f3320] to-forest-green" style={{ opacity: bannerImage ? 0.82 : 1 }} />
        {/* Decorative blobs */}
        <div className="absolute top-[-15%] right-[-5%] w-[450px] h-[450px] rounded-full bg-mint-green/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-25%] left-[-10%] w-[380px] h-[380px] rounded-full bg-sage-green/10 blur-3xl pointer-events-none" />

        {/* Hero Content */}
        <div className="relative z-10 text-center px-6 space-y-4 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-montserrat font-bold text-white tracking-tight leading-tight drop-shadow-md">
            Profile
          </h1>
          <div className="w-20 h-1 bg-mint-green mx-auto rounded-full" />
          <p className="text-sm text-white/70 max-w-2xl mx-auto leading-relaxed">
            Menyiapkan lulusan unggul di bidang manajemen sistem logistik dan rekayasa rantai pasok modern yang ramah lingkungan dengan integritas tinggi.
          </p>
        </div>

        {/* Decorative Wave SVG — sama seperti di beranda */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-[0] z-20">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-[calc(100%+1.3px)] h-[70px] rotate-180">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" fill="#F4F1DE" />
          </svg>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-12 px-4 md:px-6 pb-16 pt-8">

        {/* Navigation Tabs */}
        <div className="flex justify-center pb-1 max-w-md mx-auto gap-4">
          <button
            onClick={() => setActiveTab('sejarah')}
            className={`pb-3 font-semibold text-sm transition-all relative cursor-pointer ${
              activeTab === 'sejarah' ? 'text-forest-green font-bold' : 'text-gray-400 hover:text-forest-green'
            }`}
          >
            Sejarah
            {activeTab === 'sejarah' && (
              <span className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-forest-green rounded-full"></span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('visimisi')}
            className={`pb-3 font-semibold text-sm transition-all relative cursor-pointer ${
              activeTab === 'visimisi' ? 'text-forest-green font-bold' : 'text-gray-400 hover:text-forest-green'
            }`}
          >
            Visi & Misi
            {activeTab === 'visimisi' && (
              <span className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-forest-green rounded-full"></span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('struktur')}
            className={`pb-3 font-semibold text-sm transition-all relative cursor-pointer ${
              activeTab === 'struktur' ? 'text-forest-green font-bold' : 'text-gray-400 hover:text-forest-green'
            }`}
          >
            Struktur & Staf
            {activeTab === 'struktur' && (
              <span className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-forest-green rounded-full"></span>
            )}
          </button>
        </div>

        {/* Tab Contents */}
        <div className="mt-8 transition-all duration-300">
          
          {/* Sejarah Tab */}
          {activeTab === 'sejarah' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start animate-fade-in-up bg-white/80 backdrop-blur-md p-8 md:p-12 rounded-3xl shadow-soft">
              
              {/* Timeline Column */}
              <div className="md:col-span-7 space-y-8">
                <h3 className="text-2xl md:text-3xl font-montserrat font-bold text-forest-green flex items-center gap-3">
                  <i className="bi bi-clock-history text-mint-green"></i>
                  {sejarah.heading || "Sejarah Program Studi"}
                </h3>
                
                {/* Timeline container */}
                <div className="relative border-l-2 border-mint-green/30 ml-4 md:ml-6 pl-6 md:pl-8 space-y-8 py-2">
                  {(sejarah.paragraphs || []).map((paragraph, index) => {
                    const timelineSteps = [
                      { label: "Landasan & Pendirian", icon: "bi-building-fill-add" },
                      { label: "Komitmen & Fokus", icon: "bi-shield-shaded" },
                      { label: "Transformasi Digital & Masa Depan", icon: "bi-rocket-takeoff-fill" }
                    ];
                    const step = timelineSteps[index % timelineSteps.length];
                    
                    return (
                      <div key={index} className="relative group">
                        {/* Dot indicator */}
                        <div className="absolute left-[-35px] md:left-[-43px] top-1.5 w-6 h-6 rounded-full bg-cream border-2 border-mint-green flex items-center justify-center text-forest-green shadow-sm group-hover:bg-mint-green group-hover:text-white transition-colors duration-300">
                          <i className={`bi ${step.icon} text-[10px]`}></i>
                        </div>
                        
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-mint-green font-mono block">
                            {step.label}
                          </span>
                          <p className="text-sm text-gray-600 leading-relaxed font-light">
                            {paragraph}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Media Column */}
              <div className="md:col-span-5 relative rounded-2xl overflow-hidden shadow-md aspect-video md:aspect-square bg-gray-100 self-center">
                <img 
                  src={sejarah.image_path || "/image/beranda.png"} 
                  alt={sejarah.image_caption || "Kegiatan Teknik Logistik"} 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-green/80 to-transparent flex items-end p-6">
                  <span className="text-white text-xs font-mono font-medium leading-relaxed">
                    <i className="bi bi-camera-fill text-mint-green mr-1.5"></i>
                    {sejarah.image_caption || "Dokumentasi Kegiatan Mahasiswa Teknik Logistik"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Visi & Misi Tab */}
          {activeTab === 'visimisi' && (
            <div className="space-y-10 animate-fade-in-up">
              {/* Visi */}
              <div className="bg-forest-green text-white p-8 md:p-12 rounded-3xl shadow-lg text-center space-y-4 relative overflow-hidden">
                <div className="absolute top-[-10%] right-[-10%] w-[300px] h-[300px] rounded-full bg-mint-green/10 blur-3xl pointer-events-none"></div>
                <i className="bi bi-eye-fill text-4xl text-mint-green"></i>
                <h3 className="text-2xl font-montserrat font-bold">Visi Program Studi</h3>
                <p className="text-base md:text-lg max-w-3xl mx-auto font-light leading-relaxed italic">
                  "{visiMisi.visi}"
                </p>
              </div>

              {/* Misi */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(visiMisi.misi || []).map((misi, i) => (
                  <div key={i} className="bg-white/85 backdrop-blur-md p-6 rounded-2xl shadow-soft hover-lift transition-all flex gap-4 relative overflow-hidden group">
                    {/* Oversized floating outline number in background */}
                    <span className="absolute right-3 bottom-[-15px] text-8xl font-montserrat font-black text-forest-green/[0.04] group-hover:text-forest-green/[0.07] transition-colors duration-300 pointer-events-none select-none font-outfit">
                      {misi.num || `0${i+1}`}
                    </span>
                    
                    <span className="text-3xl font-montserrat font-extrabold text-mint-green shrink-0 relative z-10">{misi.num || `0${i+1}`}</span>
                    <div className="space-y-2 relative z-10 pr-12">
                      <h4 className="font-montserrat font-bold text-forest-green text-sm">{misi.title}</h4>
                      <p className="text-xs text-gray-500 leading-relaxed font-light">{misi.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Struktur Organisasi Tab */}
          {activeTab === 'struktur' && (
            <div className="animate-fade-in-up">
              {/* Grid Gabungan Semua Dosen & Staf */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {staffList.map((role, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => setSelectedStaff(role)}
                    className="bg-white rounded-xl overflow-hidden shadow-soft hover-lift transition-all duration-300 flex flex-col group cursor-pointer"
                  >
                    
                    {/* Compact Staff Photo */}
                    <div className="aspect-square bg-gray-50 flex items-center justify-center relative overflow-hidden">
                      {role.photo_path ? (
                        <img src={role.photo_path} alt={role.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-tr from-forest-green/5 to-sage-green/5 text-forest-green flex items-center justify-center font-bold text-xl font-montserrat">
                          {role.name ? role.name.charAt(0).toUpperCase() : 'S'}
                        </div>
                      )}
                      <div className={`absolute top-2 right-2 text-[7px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                        role.category === 'Dosen' ? 'bg-forest-green text-white' : 'bg-slate-400 text-white'
                      }`}>
                        {role.category}
                      </div>
                    </div>
                    
                    {/* Compact Staff Details */}
                    <div className="p-3 flex-grow flex flex-col justify-between space-y-2">
                      <div className="space-y-0.5">
                        <div className="font-montserrat font-bold text-[10px] sm:text-xs text-forest-green leading-snug truncate" title={role.name}>
                          {role.name}
                        </div>
                        <div className="text-[8px] font-semibold text-slate-400 uppercase tracking-wider truncate" title={role.title}>
                          {role.title}
                        </div>
                      </div>
                      
                      {/* Hint for click */}
                      <div className="pt-1.5 border-t border-gray-100 flex items-center justify-between text-[7px] text-mint-green font-bold uppercase tracking-wider">
                        <span>Lihat Profil</span>
                        <i className="bi bi-arrow-right transition-transform group-hover:translate-x-0.5"></i>
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

      {/* Premium Detail Profile Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          {/* Backdrop */}
          <div 
            onClick={() => setSelectedStaff(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          ></div>

          {/* Modal Container */}
          <div className="bg-cream max-w-2xl w-full rounded-3xl overflow-hidden shadow-2xl relative z-10 flex flex-col md:flex-row animate-scale-in">
            
            {/* Close Button */}
            <button 
              onClick={() => setSelectedStaff(null)}
              className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 text-gray-700 md:text-white md:bg-white/10 md:hover:bg-white/20 flex items-center justify-center transition-all cursor-pointer border-0"
              aria-label="Tutup"
            >
              <i className="bi bi-x-lg text-sm"></i>
            </button>

            {/* Left Side: Photo & Quick Info */}
            <div className="md:w-5/12 bg-gradient-to-br from-forest-green to-sage-green p-8 flex flex-col items-center justify-center text-white text-center relative overflow-hidden">
              <div className="absolute top-[-20%] right-[-20%] w-[150px] h-[150px] rounded-full bg-mint-green/10 blur-2xl pointer-events-none"></div>
              
              <div className="w-28 h-28 rounded-full border-4 border-white/30 overflow-hidden bg-white/10 flex items-center justify-center shadow-lg mb-4 relative z-10">
                {selectedStaff.photo_path ? (
                  <img src={selectedStaff.photo_path} alt={selectedStaff.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-white font-bold text-4xl font-montserrat">
                    {selectedStaff.name ? selectedStaff.name.charAt(0).toUpperCase() : 'S'}
                  </div>
                )}
              </div>

              <h3 className="font-montserrat font-bold text-sm leading-snug relative z-10" title={selectedStaff.name}>
                {selectedStaff.name}
              </h3>
              <p className="text-[10px] text-mint-green font-semibold uppercase tracking-widest mt-1.5 relative z-10">
                {selectedStaff.title}
              </p>
              
              <span className="mt-4 bg-white/20 text-white border border-white/10 px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-wider inline-block">
                {selectedStaff.category || "Dosen"}
              </span>
            </div>

            {/* Right Side: Detailed Profil Info */}
            <div className="md:w-7/12 p-6 md:p-8 bg-white flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <h4 className="font-montserrat font-bold text-xs text-forest-green border-b border-gray-100 pb-2 flex items-center gap-1.5">
                  <i className="bi bi-person-lines-fill text-mint-green"></i> Detail Profil Akademik
                </h4>

                {/* Riwayat Pendidikan */}
                <div className="space-y-2">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Riwayat Pendidikan</span>
                  <div className="space-y-1.5">
                    {/* S1 */}
                    <div className="flex items-start gap-2 text-xs">
                      <span className="px-1.5 py-0.5 bg-mint-green/20 text-forest-green text-[8px] font-bold rounded mt-0.5">S1</span>
                      <span className="text-gray-600 font-light leading-snug">
                        {selectedStaff.s1 || "-"}
                      </span>
                    </div>
                    {/* S2 */}
                    <div className="flex items-start gap-2 text-xs">
                      <span className="px-1.5 py-0.5 bg-mint-green/20 text-forest-green text-[8px] font-bold rounded mt-0.5">S2</span>
                      <span className="text-gray-600 font-light leading-snug">
                        {selectedStaff.s2 || "-"}
                      </span>
                    </div>
                    {/* S3 */}
                    <div className="flex items-start gap-2 text-xs">
                      <span className="px-1.5 py-0.5 bg-mint-green/20 text-forest-green text-[8px] font-bold rounded mt-0.5">S3</span>
                      <span className="text-gray-600 font-light leading-snug">
                        {selectedStaff.s3 || "-"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pekerjaan Utama */}
                <div className="space-y-1 pt-1">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Pekerjaan Utama / Kepakaran</span>
                  <div className="flex items-start gap-2 text-xs text-gray-600">
                    <i className="bi bi-briefcase-fill text-mint-green text-[10px] mt-0.5"></i>
                    <span className="font-light leading-snug">{selectedStaff.pekerjaan || "-"}</span>
                  </div>
                </div>

                {/* Deskripsi */}
                <div className="space-y-1 pt-1">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Deskripsi Profil</span>
                  <p className="text-xs text-gray-500 font-light leading-relaxed italic bg-light-gray/10 p-3 rounded-xl border border-gray-100">
                    "{selectedStaff.deskripsi || "Tidak ada deskripsi profil tambahan."}"
                  </p>
                </div>
              </div>

              {/* Close Action Button */}
              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedStaff(null)}
                  className="px-4 py-2 bg-forest-green hover:bg-sage-green text-white font-bold text-[10px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer border-0"
                >
                  Tutup Profil
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
