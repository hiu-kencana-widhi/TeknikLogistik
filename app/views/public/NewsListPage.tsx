import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import api from '../../api/axios';

const CATEGORIES = [
  { value: '', label: 'Semua Berita' },
  { value: 'akademik', label: 'Akademik' },
  { value: 'event', label: 'Kegiatan' },
  { value: 'industri', label: 'Industri' },
  { value: 'prestasi', label: 'Prestasi' },
  { value: 'pengumuman', label: 'Pengumuman' },
];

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

export default function NewsListPage() {
  const [news, setNews] = useState([]);
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannerImage, setBannerImage] = useState('');

  useEffect(() => {
    // Fetch page banner setting
    api.get('/about').then(res => {
      const banners = res.data?.data?.page_banners || {};
      if (banners.news) setBannerImage(banners.news);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const fetchNews = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/news?category=${category}&page=${page}&limit=6`);
        setNews(response.data?.data || []);
        setMeta(response.data?.meta || null);
      } catch (error) {
        console.error('Error fetching news:', error);
        setNews([]);
        setMeta(null);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [category, page]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    setPage(1); // Reset page to 1 on category change
  };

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
        <div className="absolute inset-0 bg-gradient-to-br from-forest-green via-[#1a4a2e] to-[#0b2e1a]" style={{ opacity: bannerImage ? 0.82 : 1 }} />
        {/* Decorative blobs */}
        <div className="absolute top-[-20%] right-[-10%] w-[400px] h-[400px] rounded-full bg-mint-green/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-30%] left-[-10%] w-[350px] h-[350px] rounded-full bg-sage-green/10 blur-3xl pointer-events-none" />

        {/* Hero Content */}
        <div className="relative z-10 text-center px-6 space-y-4 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-montserrat font-bold text-white tracking-tight leading-tight drop-shadow-md">
            Berita &amp; Informasi
          </h1>
          <div className="w-20 h-1 bg-mint-green mx-auto rounded-full" />
          <p className="text-sm text-white/70 max-w-xl mx-auto leading-relaxed">
            Ikuti perkembangan terbaru akademik, liputan kegiatan kemahasiswaan, pengumuman penting, dan catatan prestasi prodi Teknik Logistik.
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

        {/* Category Navigation Tabs */}
        <div className="flex flex-wrap justify-center pb-1 max-w-3xl mx-auto gap-4 md:gap-8">
          {CATEGORIES.map((cat) => {
            const isActive = category === cat.value;
            return (
              <button
                key={cat.value}
                onClick={() => handleCategoryChange(cat.value)}
                className={`pb-3 font-semibold text-sm transition-all relative cursor-pointer border-0 bg-transparent outline-none ${
                  isActive ? 'text-forest-green font-bold' : 'text-gray-400 hover:text-forest-green'
                }`}
              >
                {cat.label}
                {isActive && (
                  <span className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-forest-green rounded-full"></span>
                )}
              </button>
            );
          })}
        </div>

        {/* News Content Display */}
        {loading ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 bg-white rounded-3xl h-[450px] animate-pulse shadow-soft" />
              <div className="lg:col-span-4 bg-white rounded-3xl h-[450px] animate-pulse shadow-soft" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-3xl h-96 animate-pulse shadow-soft" />
              ))}
            </div>
          </div>
        ) : news.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-soft max-w-md mx-auto space-y-4">
            <div className="w-16 h-16 bg-cream rounded-full flex items-center justify-center mx-auto text-gray-300">
              <i className="bi bi-journal-x text-3xl"></i>
            </div>
            <h3 className="font-montserrat font-bold text-base text-forest-green">Tidak Ada Berita</h3>
            <p className="text-xs text-gray-400 max-w-xs mx-auto">
              Belum ada artikel yang diterbitkan untuk kategori ini. Silakan pilih kategori lain.
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            
            {/* Page 1 Magazine Hero Section (Featured + Recent Vertical List) */}
            {page === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Side: Large Featured Article Card (Span 8) */}
                <div className="lg:col-span-8">
                  <article className="flex flex-col bg-white rounded-3xl overflow-hidden shadow-soft hover:shadow-md hover:-translate-y-1.5 transition-all duration-300 group h-full">
                    {/* Featured Image */}
                    <div className="overflow-hidden aspect-video relative shrink-0">
                      {news[0].image_path ? (
                        <img 
                          src={news[0].image_path} 
                          alt={news[0].title} 
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-forest-green via-sage-green to-mint-green flex flex-col items-center justify-center p-8 text-center select-none">
                          <i className="bi bi-journal-text text-white/35 text-7xl mb-2"></i>
                        </div>
                      )}
                      <span className="absolute top-4 left-4 bg-forest-green text-white font-bold text-[9px] uppercase tracking-widest px-3.5 py-1.5 rounded-md shadow-md z-10">
                        Sorotan Utama
                      </span>
                    </div>

                    {/* Featured Body */}
                    <div className="p-6 md:p-8 flex flex-col justify-between flex-grow space-y-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-400">
                          <span className="flex items-center gap-1">
                            <i className="bi bi-calendar3 text-mint-green text-xs"></i>
                            {new Date(news[0].published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </span>
                          <span className="flex items-center gap-1 bg-mint-green/10 text-forest-green px-2 py-0.5 rounded">
                            {calculateReadTime(news[0].content)} mnt baca
                          </span>
                          <span className="bg-cream text-forest-green px-2 py-0.5 rounded uppercase font-bold text-[8px] tracking-wider">
                            {news[0].category}
                          </span>
                        </div>

                        <h2 className="font-montserrat font-bold text-xl md:text-2xl text-forest-green leading-snug group-hover:text-sage-green transition-colors duration-300">
                          <Link to={`/news/${news[0].slug}`}>{news[0].title}</Link>
                        </h2>

                        <p className="text-xs text-gray-500 leading-relaxed font-light line-clamp-3">
                          {news[0].content}
                        </p>
                      </div>

                      {/* Author & Button Footer */}
                      <div className="border-t border-gray-100 pt-5 flex items-center justify-between gap-4 mt-auto">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-tr from-forest-green to-sage-green flex items-center justify-center text-white text-[10px] font-bold shadow-sm border border-white shrink-0">
                            {news[0].author?.photo_path ? (
                              <img src={news[0].author.photo_path} alt={news[0].author.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                            ) : (
                              getInitials(news[0].author?.name)
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-forest-green leading-tight">{news[0].author?.name || 'Humas TL'}</span>
                            <span className="text-[8px] text-gray-400 font-light">Penulis</span>
                          </div>
                        </div>

                        <Link 
                          to={`/news/${news[0].slug}`}
                          className="px-4.5 py-2.5 bg-forest-green text-white font-bold text-[10px] uppercase tracking-wider rounded-xl hover:bg-sage-green transition-colors shadow-sm flex items-center gap-1.5"
                        >
                          <span>Baca Berita</span>
                          <i className="bi bi-arrow-right"></i>
                        </Link>
                      </div>
                    </div>
                  </article>
                </div>

                {/* Right Side: Editorial Recent News Feed (Span 4) */}
                <div className="lg:col-span-4 flex flex-col justify-between bg-white rounded-3xl p-6 shadow-soft h-full">
                  <div className="space-y-5">
                    <h3 className="font-montserrat font-bold text-xs uppercase tracking-wider text-slate-400 border-b border-gray-100 pb-3 flex items-center gap-1.5">
                      <i className="bi bi-lightning-charge-fill text-mint-green text-sm"></i> Berita Terkini
                    </h3>

                    {/* Vertical Feed items (news[1, 2, 3]) */}
                    <div className="divide-y divide-gray-100">
                      {news.slice(1, 4).map((item, idx) => (
                        <div key={item.id} className={`flex items-start gap-4 py-4 ${idx === 0 ? 'pt-0' : ''} ${idx === 2 ? 'pb-0' : ''} group`}>
                          {/* Mini Image */}
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-50 flex-shrink-0 relative">
                            {item.image_path ? (
                              <img src={item.image_path} alt={item.title} loading="lazy" decoding="async" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-tr from-forest-green/10 to-sage-green/10 text-forest-green flex items-center justify-center font-bold text-[10px]">
                                TL
                              </div>
                            )}
                          </div>
                          
                          {/* Mini Details */}
                          <div className="space-y-1">
                            <span className="text-[8px] font-bold text-mint-green uppercase tracking-wider bg-mint-green/10 px-1.5 py-0.5 rounded">
                              {item.category}
                            </span>
                            <h4 className="font-montserrat font-bold text-xs text-forest-green leading-snug line-clamp-2 group-hover:text-sage-green transition-colors">
                              <Link to={`/news/${item.slug}`}>{item.title}</Link>
                            </h4>
                            <span className="text-[9px] text-gray-400 font-light block">
                              {new Date(item.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                            </span>
                          </div>
                        </div>
                      ))}
                      {news.length <= 1 && (
                        <p className="text-xs text-gray-400 italic text-center py-10">Belum ada berita terkini lainnya.</p>
                      )}
                    </div>
                  </div>
                  
                  {/* Quick stats / note */}
                  <div className="pt-4 border-t border-gray-100 text-[9px] text-gray-400 leading-normal font-light italic mt-6">
                    *Kabar dan info terbaru seputar Teknik Logistik diperbarui secara berkala oleh Humas Program Studi.
                  </div>
                </div>

              </div>
            )}

            {/* Sub-grid of remaining news (news.slice(4) on page 1, all news on page > 1) */}
            {((page === 1 ? news.slice(4) : news).length > 0) && (
              <div className="space-y-6">
                {page === 1 && (
                  <h3 className="font-montserrat font-bold text-sm text-forest-green border-b border-gray-100 pb-3 flex items-center gap-1.5">
                    <i className="bi bi-grid-fill text-mint-green"></i> Arsip Berita Lainnya
                  </h3>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(page === 1 ? news.slice(4) : news).map((item) => (
                    <article key={item.id} className="bg-white rounded-2xl overflow-hidden shadow-soft hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col h-full group">
                      
                      {/* Image container */}
                      <div className="aspect-[16/10] overflow-hidden bg-gray-50 relative shrink-0">
                        {item.image_path ? (
                          <img 
                            src={item.image_path} 
                            alt={item.title} 
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-forest-green/10 to-sage-green/10 text-forest-green flex flex-col items-center justify-center p-6 text-center select-none">
                            <i className="bi bi-journal-text text-forest-green/20 text-4xl mb-1"></i>
                          </div>
                        )}
                        <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-md text-forest-green border border-forest-green/10 font-bold text-[8px] uppercase tracking-wider px-2.5 py-1 rounded shadow-sm z-10 transition-colors group-hover:bg-forest-green group-hover:text-white">
                          {item.category}
                        </span>
                      </div>

                      {/* Content Body */}
                      <div className="p-5 flex flex-col justify-between flex-grow space-y-4">
                        <div className="space-y-2">
                          {/* Metadata */}
                          <div className="flex items-center justify-between text-[9px] font-semibold text-gray-400">
                            <span className="flex items-center gap-1">
                              <i className="bi bi-calendar-event text-mint-green text-[10px]"></i>
                              {new Date(item.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            <span>{calculateReadTime(item.content)} mnt baca</span>
                          </div>

                          {/* Title */}
                          <h4 className="font-montserrat font-bold text-sm md:text-base text-forest-green line-clamp-2 leading-snug group-hover:text-sage-green transition-colors duration-300">
                            <Link to={`/news/${item.slug}`}>{item.title}</Link>
                          </h4>

                          {/* Excerpt */}
                          <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed font-light">
                            {item.content}
                          </p>
                        </div>

                        {/* Footer (Author + Read Link) */}
                        <div className="border-t border-gray-100 pt-4 flex items-center justify-between mt-auto">
                          <div className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded-full overflow-hidden bg-gradient-to-tr from-forest-green to-sage-green flex items-center justify-center text-white text-[9px] font-bold shadow-sm border border-white shrink-0">
                              {item.author?.photo_path ? (
                                <img src={item.author.photo_path} alt={item.author.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                              ) : (
                                getInitials(item.author?.name)
                              )}
                            </div>
                            <span className="text-[9px] font-bold text-forest-green truncate max-w-[80px]" title={item.author?.name}>
                              {item.author?.name || 'Humas'}
                            </span>
                          </div>

                          <Link 
                            to={`/news/${item.slug}`} 
                            className="text-sage-green hover:text-forest-green font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 transition-colors group/btn"
                          >
                            <span>Detail</span>
                            <i className="bi bi-arrow-right transition-transform group-hover/btn:translate-x-0.5"></i>
                          </Link>
                        </div>
                      </div>

                    </article>
                  ))}
                </div>
              </div>
            )}
            
          </div>
        )}

        {/* Pagination Controls */}
        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-center gap-4 pt-6">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-white border border-gray-200 text-xs font-semibold rounded-xl text-gray-600 hover:bg-gray-50 hover:text-forest-green transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-soft flex items-center gap-1"
            >
              <i className="bi bi-chevron-left"></i>
              <span>Sebelumnya</span>
            </button>
            <span className="text-xs font-bold font-mono text-gray-400 bg-white border border-gray-100 rounded-lg px-3 py-1.5 shadow-soft">
              Halaman {page} dari {meta.last_page}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, meta.last_page))}
              disabled={page === meta.last_page}
              className="px-4 py-2 bg-white border border-gray-200 text-xs font-semibold rounded-xl text-gray-600 hover:bg-gray-50 hover:text-forest-green transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-soft flex items-center gap-1"
            >
              <span>Selanjutnya</span>
              <i className="bi bi-chevron-right"></i>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
