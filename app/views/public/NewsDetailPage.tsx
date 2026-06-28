import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import api from '../../api/axios';

export default function NewsDetailPage() {
  const { slug } = useParams();
  const [news, setNews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/news/${slug}`);
        setNews(response.data.data);
      } catch (err) {
        console.error('Error fetching news details:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cream">
        <div className="w-12 h-12 border-4 border-mint-green border-t-sage-green rounded-full animate-spin"></div>
        <p className="mt-4 text-sm font-medium text-forest-green font-mono">Memuat berita...</p>
      </div>
    );
  }

  if (error || !news) {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center bg-cream py-12 px-6 text-center">
        <svg className="w-16 h-16 text-soft-red mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <h2 className="text-2xl font-montserrat font-bold text-forest-green mb-2">Berita Tidak Ditemukan</h2>
        <p className="text-gray-500 text-sm max-w-sm mb-6">Berkas berita mungkin telah dihapus atau tautan yang Anda tuju salah.</p>
        <Link to="/news" className="px-6 py-2.5 bg-sage-green text-white font-semibold rounded-lg hover:bg-forest-green transition-colors text-sm shadow-sm">
          Kembali ke Daftar Berita
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-cream min-h-screen font-poppins">
      <article className="max-w-7xl mx-auto pt-[60px] px-4 md:px-6">
        <div className="bg-white rounded-3xl shadow-soft overflow-hidden mx-4 sm:mx-0 relative z-10">
          {news.image_path && (
            <div className="w-full relative overflow-hidden">
              <img
                src={news.image_path}
                alt={news.title}
                loading="lazy"
                decoding="async"
                className="w-full h-[300px] sm:h-[380px] md:h-[460px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-black/10 to-transparent" />
            </div>
          )}

          <div className="px-5 sm:px-8 md:px-12 py-8 md:py-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
            
            {/* Main News Content (Left Column) */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Header Metadata */}
              <div className="space-y-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-mint-green/10 text-forest-green text-[11px] font-semibold uppercase tracking-wider px-3.5 py-2">
                  <i className="bi bi-tag-fill text-sm"></i>
                  {news.category}
                </span>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-montserrat font-extrabold text-forest-green leading-tight">
                  {news.title}
                </h1>
                <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center text-xs sm:text-sm text-gray-500 border-b border-gray-100 pb-4 font-mono">
                  <span className="inline-flex items-center gap-2">
                    <i className="bi bi-calendar-event text-mint-green"></i>
                    {new Date(news.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <i className="bi bi-person-fill text-mint-green"></i>
                    {news.author?.name || 'Admin'}
                  </span>
                </div>
              </div>

              {/* Article Contents */}
              <div className="text-gray-700 sm:text-gray-800 text-sm sm:text-base leading-relaxed space-y-6 whitespace-pre-line font-normal">
                {news.content}
              </div>

              {/* Back button */}
              <div className="pt-8 border-t border-gray-100 flex justify-start">
                <Link to="/news" className="text-sage-green hover:text-forest-green font-bold text-sm flex items-center gap-2">
                  <i className="bi bi-arrow-left-short text-base"></i>
                  Kembali ke Daftar Berita
                </Link>
              </div>

            </div>

            {/* Sidebar (Right Column) */}
            <div className="lg:col-span-4 space-y-6 lg:border-l lg:border-gray-100 lg:pl-10">
              {/* Author Card */}
              <div className="bg-cream/40 p-5 rounded-2xl space-y-3">
                <h5 className="font-montserrat font-bold text-xs text-forest-green uppercase tracking-wider">Penulis</h5>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-tr from-forest-green to-sage-green flex items-center justify-center text-white text-xs font-bold shadow-sm shrink-0">
                    {news.author?.photo_path ? (
                      <img src={news.author.photo_path} alt={news.author.name} className="w-full h-full object-cover" />
                    ) : (
                      news.author?.name ? news.author.name.substring(0, 2).toUpperCase() : 'AD'
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-forest-green">{news.author?.name || 'Humas TL'}</p>
                    <p className="text-[10px] text-gray-400">Kontributor Berita</p>
                  </div>
                </div>
              </div>

              {/* Share Card */}
              <div className="bg-cream/40 p-5 rounded-2xl space-y-3">
                <h5 className="font-montserrat font-bold text-xs text-forest-green uppercase tracking-wider">Bagikan</h5>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    alert('Tautan berita disalin ke papan klip!');
                  }}
                  className="w-full py-2.5 px-3 bg-white hover:bg-forest-green hover:text-white border border-gray-200 text-gray-600 font-semibold text-xs rounded-xl shadow-sm transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <i className="bi bi-link-45deg text-sm"></i> Salin Tautan
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>

      </article>
      {/* Bottom spacing */}
      <div className="pb-16" />
    </div>
  );
}
