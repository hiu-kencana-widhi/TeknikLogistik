import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import useAuth from '../../hooks/useAuth';
import api from '../../api/axios';

const calculateReadTime = (content) => {
  if (!content) return 1;
  const words = content.trim().split(/\s+/).length;
  return Math.ceil(words / 150);
};

const getInitials = (name) => {
  if (!name) return 'TL';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

const MISI_DECORATIONS = [
  { icon: 'bi-display', color: 'text-sage-green bg-sage-green/10' },
  { icon: 'bi-mortarboard', color: 'text-forest-green bg-forest-green/10' },
  { icon: 'bi-people', color: 'text-soft-blue bg-soft-blue/10' },
  { icon: 'bi-chat-quote', color: 'text-golden-yellow bg-golden-yellow/10' },
  { icon: 'bi-lightbulb', color: 'text-mint-green bg-mint-green/10' },
  { icon: 'bi-globe', color: 'text-indigo-500 bg-indigo-50' },
  { icon: 'bi-award', color: 'text-rose-500 bg-rose-50' },
];

const DEFAULT_VISIMISI = {
  visi: "Mewujudkan Teknik Logistik yang Adaptif, Profesional, dan Berkelanjutan dalam Sinergi Pemberdayaan Anggota.",
  misi: [
    {
      num: '01',
      title: 'Digitalisasi',
      desc: 'Mengoptimalkan platform digital Teknik Logistik untuk keterbukaan informasi dan kemudahan administrasi mahasiswa.'
    },
    {
      num: '02',
      title: 'Kompetensi',
      desc: 'Menyelenggarakan program akademik dan pelatihan praktis guna mengasah keahlian logistik yang ramah lingkungan.'
    },
    {
      num: '03',
      title: 'Sinergi Aktif',
      desc: 'Mempererat tali kekeluargaan serta kolaborasi aktif antar angkatan dan alumni Teknik Logistik.'
    },
    {
      num: '04',
      title: 'Layanan Aspirasi',
      desc: 'Menyerap, menyalurkan, dan menindaklanjuti suara mahasiswa Teknik Logistik dengan cepat dan solutif.'
    }
  ]
};

export default function HomePage() {
  const { user } = useAuth();
  const [news, setNews] = useState([]);
  const [galleryImages, setGalleryImages] = useState([]);
  const [visiMisi, setVisiMisi] = useState(DEFAULT_VISIMISI);
  const [bannerImage, setBannerImage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch 3 latest news
        const newsRes = await api.get('/news?limit=3');
        setNews(newsRes.data?.data || []);

        // Fetch galleries and extract some images
        const galleriesRes = await api.get('/galleries');
        const images = [];
        const galleriesData = galleriesRes.data?.data || [];
        galleriesData.forEach(gal => {
          if (gal.images && gal.images.length > 0) {
            images.push(...gal.images.slice(0, 2));
          }
        });
        setGalleryImages(images.slice(0, 4));

        // Fetch about data for dynamic vision & mission
        const aboutRes = await api.get('/about');
        const settings = aboutRes.data?.data || {};
        if (settings.about_visimisi) {
          setVisiMisi(settings.about_visimisi);
        }
        if (settings.page_banners?.home) {
          setBannerImage(settings.page_banners.home);
        }
      } catch (error) {
        console.error('Error fetching homepage data:', error);
        setNews([]);
        setGalleryImages([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="bg-cream min-h-screen flex flex-col font-poppins">
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center bg-forest-green text-white px-6 overflow-hidden">
        {/* Background Image from User (Base Layer) */}
        {bannerImage ? (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0"
            style={{ backgroundImage: `url('${bannerImage}')` }}
          ></div>
        ) : (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0"
            style={{ backgroundImage: "url('/image/beranda.png')" }}
          ></div>
        )}
        
        {/* Darker gradient overlay to enhance image-text contrast and prevent visual clash (slightly lightened for image visibility) */}
        <div className="absolute inset-0 bg-gradient-to-br from-forest-green/85 via-[#0a1f15]/80 to-black/92 pointer-events-none z-0"></div>
        
        {/* Glow Effects */}
        <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-mint-green/10 blur-3xl pointer-events-none z-0"></div>
        <div className="absolute bottom-[-5%] left-[-5%] w-[50%] h-[50%] rounded-full bg-sage-green/10 blur-3xl pointer-events-none z-0"></div>
        <div className="absolute top-[30%] left-[20%] w-[40%] h-[40%] rounded-full bg-[#1b4332]/20 blur-3xl pointer-events-none z-0"></div>

        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6 pt-16">
          <span className="inline-block bg-mint-green/15 text-mint-green rounded-full px-5 py-2 mb-2 font-semibold text-xs uppercase tracking-widest animate-pulse border border-mint-green/20 shadow-sm">
            Selamat Datang
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-montserrat font-bold tracking-tight text-white leading-tight">
            Efisiensi Tanpa Batas, <br/>
            <span className="text-mint-green drop-shadow-md">Inovasi Tiada Henti.</span>
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base md:text-lg text-gray-300 leading-relaxed font-light">
            Mewadahi aspirasi, mengembangkan kompetensi, dan mengaplikasikan ilmu logistik untuk masa depan yang lebih hijau dan ramah lingkungan.
          </p>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
            {user && (
              <Link 
                to={user.role === 'pengurus' ? '/admin/dashboard' : '/dashboard'} 
                className="w-full sm:w-auto px-8 py-3.5 bg-mint-green text-forest-green font-semibold rounded-full shadow-lg hover:bg-white hover:scale-105 transition-all duration-300 text-center cursor-pointer hover:shadow-mint-green/10"
              >
                <i className="bi bi-grid-1x2-fill mr-2"></i> Ke Dashboard Saya
              </Link>
            )}
          </div>
        </div>

        {/* Decorative Wave SVG (Jatiroyom Style) */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-[0] z-20">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-[calc(100%+1.3px)] h-[80px] rotate-180">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" fill="#F4F1DE"></path>
          </svg>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 space-y-20">
        
        {/* Visi & Misi Section (Bento-Grid) */}
        <section className="py-8 relative overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none opacity-40">
            <div className="absolute top-0 left-0 bg-mint-green/20 rounded-full w-[400px] h-[400px] blur-3xl"></div>
            <div className="absolute bottom-0 right-0 bg-sage-green/10 rounded-full w-[350px] h-[350px] blur-3xl"></div>
          </div>

          <div className="relative z-10">
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1.5 rounded-full bg-forest-green/5 text-forest-green font-bold text-xs uppercase tracking-widest shadow-sm mb-3">
                <i className="bi bi-shield-check mr-1.5 text-sage-green"></i> Komitmen Organisasi
              </span>
              <h2 className="text-3xl sm:text-4xl font-montserrat font-bold text-forest-green">
                Arah & Visi Teknik Logistik
              </h2>
              <div className="w-16 h-1 bg-sage-green mx-auto rounded-full mt-3"></div>
            </div>

            {/* Visi Card */}
            <div className="mb-12 w-full">
              <div className="bg-white p-8 md:p-10 rounded-2xl shadow-soft hover-lift transition-all duration-300 text-center relative overflow-hidden">
                {/* Subtle decorative background glows */}
                <div className="absolute top-0 left-0 w-24 h-24 bg-mint-green/10 rounded-br-full pointer-events-none"></div>
                <div className="absolute bottom-0 right-0 w-24 h-24 bg-sage-green/5 rounded-tl-full pointer-events-none"></div>
                
                <div className="space-y-4 relative z-10">
                  <span className="inline-block px-4 py-1.5 rounded-full bg-sage-green/5 text-sage-green font-bold text-xs uppercase tracking-widest shadow-sm mb-2">
                    Visi Utama
                  </span>
                  <p className="text-lg sm:text-xl md:text-2xl font-semibold text-forest-green leading-relaxed italic mx-auto">
                    "{visiMisi.visi}"
                  </p>
                  <div className="mt-6 mx-auto w-12 h-1 rounded bg-mint-green/50"></div>
                </div>
              </div>
            </div>


            {/* Misi Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {(visiMisi.misi || []).map((m, index) => {
                const deco = MISI_DECORATIONS[index % MISI_DECORATIONS.length];
                return (
                  <div key={index} className="bg-white p-6 rounded-2xl shadow-soft hover-lift transition-all duration-300 flex flex-col justify-between h-full text-center">
                    <div className="space-y-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mx-auto ${deco.color} text-xl shadow-sm`}>
                        <i className={`bi ${deco.icon}`}></i>
                      </div>
                      <h4 className="font-montserrat font-bold text-base text-forest-green">
                        <span className="text-xs font-mono font-bold text-mint-green mr-1.5">{m.num || `0${index + 1}`}</span>
                        {m.title}
                      </h4>
                      <p className="text-xs text-gray-500 leading-relaxed font-light">{m.desc}</p>
                    </div>
                    <div className="mt-6 mx-auto w-10 h-1 rounded bg-mint-green/50"></div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Latest News Section */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-gray-200/50 pb-4">
            <div>
              <span className="text-xs font-bold text-sage-green uppercase tracking-widest">Kabar & Kegiatan</span>
              <h2 className="text-3xl font-montserrat font-bold text-forest-green mt-1">Berita Terbaru</h2>
            </div>
            <Link to="/news" className="text-sage-green hover:text-forest-green font-semibold text-sm transition-colors mt-2 sm:mt-0 flex items-center gap-1 group">
              Lihat Semua Berita 
              <svg className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-3xl h-96 animate-pulse shadow-sm" />
              ))}
            </div>
          ) : news.length === 0 ? (
            <div className="text-center py-12 text-gray-400 bg-white rounded-2xl p-6 shadow-soft">Belum ada berita yang diterbitkan.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {news.map(item => (
                <article key={item.id} className="bg-white rounded-[24px] overflow-hidden shadow-soft hover:shadow-xl hover:-translate-y-2 transition-all duration-300 flex flex-col h-full group relative">
                  {/* Category Badge - Glassmorphism floating above image */}
                  <span className="absolute top-4 left-4 bg-white/95 backdrop-blur-md text-forest-green border border-forest-green/10 font-bold text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-full shadow-sm z-10 transition-colors duration-300 group-hover:bg-forest-green group-hover:text-white">
                    {item.category}
                  </span>
                  
                  {/* Card Image / Placeholder */}
                  <div className="overflow-hidden aspect-video relative">
                    {item.image_path ? (
                      <img 
                        src={item.image_path} 
                        alt={item.title} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-forest-green via-sage-green to-mint-green flex flex-col items-center justify-center p-6 text-center select-none">
                        <i className="bi bi-journal-text text-white/30 text-5xl mb-2"></i>
                        <span className="text-[10px] text-white/70 font-semibold tracking-widest uppercase">Teknik Logistik</span>
                      </div>
                    )}
                    {/* Shadow overlay inside image for better depth */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex flex-col flex-grow space-y-4">
                    {/* Metadata Header (Date & Read Time) */}
                    <div className="flex items-center justify-between text-[11px] font-medium text-gray-400">
                      <span className="flex items-center gap-1.5">
                        <i className="bi bi-calendar-event text-sage-green/70"></i>
                        {new Date(item.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </span>
                      <span className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">
                        <i className="bi bi-clock text-sage-green/70"></i>
                        {calculateReadTime(item.content)} mnt baca
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="font-montserrat font-bold text-base md:text-lg text-forest-green line-clamp-2 leading-snug group-hover:text-sage-green transition-colors duration-300">
                      <Link to={`/news/${item.slug}`}>{item.title}</Link>
                    </h3>

                    {/* Excerpt */}
                    <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed flex-grow font-light">
                      {item.content}
                    </p>

                    {/* Divider */}
                    <div className="border-t border-gray-100 pt-4 flex items-center justify-between mt-auto">
                      {/* Author Avatar & Info */}
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-forest-green to-sage-green flex items-center justify-center text-white text-[11px] font-bold shadow-sm border border-white">
                          {getInitials(item.author?.name)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[11px] font-bold text-forest-green leading-none">{item.author?.name || 'Humas TL'}</span>
                          <span className="text-[9px] text-gray-400 font-light mt-0.5">Penulis</span>
                        </div>
                      </div>

                      {/* Read More Link */}
                      <Link to={`/news/${item.slug}`} className="text-sage-green hover:text-forest-green font-bold text-xs flex items-center gap-1 transition-all duration-300 group/btn">
                        <span className="relative py-1">
                          Baca Selengkapnya
                          <span className="absolute bottom-0 left-0 w-full h-[2px] bg-sage-green scale-x-0 origin-left transition-transform duration-300 group-hover/btn:scale-x-100"></span>
                        </span>
                        <i className="bi bi-arrow-right transition-transform duration-300 group-hover/btn:translate-x-1"></i>
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Event Agenda & Gallery Split Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          
          {/* About Left (7 cols) */}
          <section className="lg:col-span-7 space-y-6 flex flex-col h-full">
            <div className="border-b border-gray-200/50 pb-4 flex justify-between items-end">
              <div>
                <span className="text-xs font-bold text-sage-green uppercase tracking-widest">Profil Program Studi</span>
                <h2 className="text-2xl font-montserrat font-bold text-forest-green mt-1">Tentang TeknikLogistik</h2>
              </div>
              <Link to="/about" className="text-sage-green hover:text-forest-green font-semibold text-xs transition-colors flex items-center gap-1 group">
                Selengkapnya
                <svg className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
              </Link>
            </div>

            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-soft hover-lift transition-all duration-300 flex flex-col justify-between flex-grow space-y-6">
              <div className="space-y-4">
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed font-light">
                  Program Studi **Teknik Logistik** merupakan prodi akademik tingkat sarjana yang membekali mahasiswa dengan keahlian perancangan, analisis, dan pengelolaan sistem logistik, pergudangan, serta rantai pasok berkelanjutan (green supply chain) dengan pendekatan teknologi mutakhir.
                </p>
                
                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="p-3 bg-gray-50 rounded-xl text-center">
                    <i className="bi bi-clock-history text-lg text-sage-green"></i>
                    <div className="font-bold text-[10px] text-forest-green mt-1">Kurikulum</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl text-center">
                    <i className="bi bi-eye-fill text-lg text-sage-green"></i>
                    <div className="font-bold text-[10px] text-forest-green mt-1">Visi Misi</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl text-center">
                    <i className="bi bi-diagram-3-fill text-lg text-sage-green"></i>
                    <div className="font-bold text-[10px] text-forest-green mt-1">Fasilitas</div>
                  </div>
                </div>
              </div>

              <Link 
                to="/about"
                className="w-full py-3 bg-forest-green text-white font-semibold rounded-full text-center hover:bg-sage-green transition-all shadow-md text-xs sm:text-sm"
              >
                Jelajahi Profil TeknikLogistik
              </Link>
            </div>
          </section>

          {/* Galleries Right (5 cols) */}
          <section className="lg:col-span-5 space-y-6">
            <div className="border-b border-gray-200/50 pb-4 flex justify-between items-end">
              <div>
                <span className="text-xs font-bold text-sage-green uppercase tracking-widest">Dokumentasi</span>
                <h2 className="text-2xl font-montserrat font-bold text-forest-green mt-1">Galeri Terkini</h2>
              </div>
              <Link to="/galleries" className="text-sage-green hover:text-forest-green font-semibold text-xs transition-colors flex items-center gap-1 group">
                Semua Galeri
                <svg className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 gap-4 h-56">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="bg-white rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : galleryImages.length === 0 ? (
              <div className="text-center py-12 text-gray-400 bg-white rounded-2xl p-6 shadow-soft">Belum ada foto galeri kegiatan.</div>
            ) : (
              <div className={`grid gap-4 w-full ${
                galleryImages.length === 1 ? 'grid-cols-1 max-w-md mx-auto' :
                galleryImages.length === 2 ? 'grid-cols-2 max-w-xl mx-auto' :
                galleryImages.length === 3 ? 'grid-cols-1 sm:grid-cols-3' :
                'grid-cols-2'
              }`}>
                {galleryImages.map(img => (
                  <div 
                    key={img.id} 
                    className={`relative rounded-2xl overflow-hidden shadow-soft hover-lift transition-all duration-300 group ${
                      galleryImages.length === 1 ? 'aspect-[16/10] sm:aspect-[16/9]' :
                      galleryImages.length === 2 ? 'aspect-[4/3] sm:aspect-[16/10]' :
                      galleryImages.length === 3 ? 'aspect-[16/10] sm:aspect-square' :
                      'aspect-square'
                    }`}
                  >
                    <img 
                      src={img.image_path} 
                      alt={img.caption || 'Galeri Foto'} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                      <p className="text-[10px] text-white font-medium line-clamp-2 leading-relaxed">{img.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

        </div>

      </div>
    </div>
  );
}
