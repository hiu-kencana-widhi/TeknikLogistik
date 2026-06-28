import React, { useState, useEffect } from 'react';
import api from '../../api/axios';

export default function GalleryPage() {
  const [galleries, setGalleries] = useState([]);
  const [selectedGallery, setSelectedGallery] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannerImage, setBannerImage] = useState('');
  const MAX_PREVIEW_IMAGES = 8;

  useEffect(() => {
    const fetchGalleries = async () => {
      try {
        const response = await api.get('/galleries');
        setGalleries(response.data?.data || []);
      } catch (error) {
        console.error('Error fetching galleries:', error);
        setGalleries([]);
      } finally {
        setLoading(false);
      }
    };

    fetchGalleries();

    // Fetch page banner setting
    api.get('/about').then(res => {
      const banners = res.data?.data?.page_banners || {};
      if (banners.gallery) setBannerImage(banners.gallery);
    }).catch(() => {});
  }, []);


  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  // Prevent scrolling on background when lightbox is open
  useEffect(() => {
    if (selectedGallery && activeImageIndex !== null) {
      document.body.style.overflow = 'hidden';
      document.body.classList.add('modal-open');
    } else {
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
    }
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
    };
  }, [selectedGallery, activeImageIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (!selectedGallery || activeImageIndex === null) return;
    
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        navigateImage(-1);
      } else if (e.key === 'ArrowRight') {
        navigateImage(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedGallery, activeImageIndex]);

  // Touch handlers for swipe navigation on mobile
  const handleTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const minSwipeDistance = 50;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    if (isLeftSwipe) {
      navigateImage(1);
    }
    if (isRightSwipe) {
      navigateImage(-1);
    }
  };

  const openLightbox = (gallery, imgIndex) => {
    setSelectedGallery(gallery);
    setActiveImageIndex(imgIndex);
  };

  const closeLightbox = () => {
    setSelectedGallery(null);
    setActiveImageIndex(null);
    setTouchStart(null);
    setTouchEnd(null);
  };

  const navigateImage = (direction) => {
    if (!selectedGallery) return;
    const imagesCount = selectedGallery.images.length;
    let nextIndex = activeImageIndex + direction;
    if (nextIndex < 0) nextIndex = imagesCount - 1;
    if (nextIndex >= imagesCount) nextIndex = 0;
    setActiveImageIndex(nextIndex);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <div className="bg-cream min-h-screen font-poppins relative overflow-hidden">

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
        <div className="absolute inset-0 bg-gradient-to-br from-[#0b2e1a] via-forest-green to-[#1e5c37]" style={{ opacity: bannerImage ? 0.82 : 1 }} />
        {/* Decorative blobs */}
        <div className="absolute top-[-20%] left-[-5%] w-[400px] h-[400px] rounded-full bg-mint-green/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-30%] right-[-10%] w-[350px] h-[350px] rounded-full bg-sage-green/15 blur-3xl pointer-events-none" />

        {/* Hero Content */}
        <div className="relative z-10 text-center px-6 space-y-4 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-montserrat font-bold text-white tracking-tight leading-tight drop-shadow-md">
            Galeri Teknik Logistik
          </h1>
          <div className="w-20 h-1 bg-mint-green mx-auto rounded-full" />
          <p className="text-sm text-white/70 max-w-2xl mx-auto leading-relaxed">
            Menelusuri jejak dokumentasi visual, kunjungan industri, pengabdian masyarakat, serta momen hangat kebersamaan civitas akademika Teknik Logistik.
          </p>
        </div>

        {/* Decorative Wave SVG — sama seperti di beranda */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-[0] z-20">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-[calc(100%+1.3px)] h-[70px] rotate-180">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" fill="#F4F1DE" />
          </svg>
        </div>
      </div>

      {/* Background decoration blobs for content area */}
      <div className="absolute top-[400px] left-[-10%] w-[35vw] h-[35vw] rounded-full bg-mint-green/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-[-10%] w-[35vw] h-[35vw] rounded-full bg-forest-green/5 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-12 px-4 md:px-6 pb-16 pt-8 relative z-10">

        {/* Galleries Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white/80 rounded-3xl h-[450px] animate-pulse shadow-soft" />
            ))}
          </div>
        ) : galleries.length === 0 ? (
          <div className="text-center py-20 bg-white/80 backdrop-blur-md rounded-3xl shadow-soft">
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <i className="bi bi-images text-3xl text-gray-300"></i>
            </div>
            <h3 className="text-forest-green font-bold text-lg">Belum Ada Galeri</h3>
            <p className="text-gray-400 font-light text-sm mt-1">Dokumentasi kegiatan prodi akan segera diterbitkan di sini.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {galleries.map((gallery) => (
              <div key={gallery.id} className="bg-white/85 backdrop-blur-md p-6 md:p-8 rounded-3xl shadow-soft hover-lift transition-all duration-300 space-y-6">
                
                {/* Album Title Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-4 gap-4">
                  <div className="space-y-1">
                    <h3 className="text-xl md:text-2xl font-montserrat font-bold text-forest-green">{gallery.title}</h3>
                    <div className="flex flex-wrap gap-2 items-center text-xs text-gray-400">
                      {gallery.created_at && (
                        <span className="flex items-center gap-1.5">
                          <i className="bi bi-calendar3 text-mint-green"></i>
                          {formatDate(gallery.created_at)}
                        </span>
                      )}
                      {gallery.event && (
                        <>
                          <span className="text-gray-200">•</span>
                          <span className="flex items-center gap-1 bg-forest-green/5 text-forest-green px-2 py-0.5 rounded-full font-medium">
                            <i className="bi bi-link-45deg text-mint-green"></i>
                            Dihubungkan: {gallery.event.title}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="bg-mint-green/15 text-forest-green border border-mint-green/20 font-bold text-[10px] tracking-widest px-4 py-1.5 rounded-full self-start sm:self-center font-mono shadow-sm flex items-center gap-1.5">
                    <i className="bi bi-image-fill"></i>
                    {gallery.images.length} FOTO
                  </span>
                </div>

                {/* Asymmetric Mosaic Grid inside Album */}
                <div className={`grid gap-4 ${
                  gallery.images.length === 1 ? 'grid-cols-1 max-w-3xl mx-auto' :
                  gallery.images.length === 2 ? 'grid-cols-1 sm:grid-cols-2 max-w-5xl mx-auto' :
                  'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 auto-rows-[140px] sm:auto-rows-[180px] md:auto-rows-[200px]'
                }`}>
                  {gallery.images.slice(0, MAX_PREVIEW_IMAGES).map((img, index) => {
                    const actualIndex = index;
                    const moreCount = gallery.images.length - MAX_PREVIEW_IMAGES;
                    // Decide spans dynamically based on index for asymmetric mosaic visual interest
                    let gridSpanClass = "";
                    if (gallery.images.length === 1) {
                      gridSpanClass = "h-[300px] sm:h-[450px]";
                    } else if (gallery.images.length === 2) {
                      gridSpanClass = "h-[220px] sm:h-[320px]";
                    } else {
                      if (index === 0) {
                        gridSpanClass = "col-span-2 row-span-2";
                      } else if (index === 1 && gallery.images.length > 2) {
                        gridSpanClass = "col-span-1 row-span-2";
                      } else if (index === 3 && gallery.images.length > 4) {
                        gridSpanClass = "col-span-2 row-span-1";
                      } else {
                        gridSpanClass = "col-span-1 row-span-1";
                      }
                    }

                    return (
                      <div 
                        key={img.id || `${gallery.id}-${index}`} 
                        onClick={() => openLightbox(gallery, actualIndex)}
                        className={`relative rounded-2xl overflow-hidden shadow-soft hover:shadow-xl group cursor-pointer transition-all duration-500 transform ${gridSpanClass}`}
                      >
                        <img 
                          src={img.image_path} 
                          alt={img.caption || 'Foto'} 
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                        />
                        {/* Elegant Glassy Hover Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-forest-green/85 via-forest-green/40 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-4 md:p-6 backdrop-blur-[2px]">
                          <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 ease-out flex items-center justify-between gap-4">
                            <div className="space-y-1 truncate">
                              <span className="text-white text-xs font-semibold block truncate">
                                {img.caption || gallery.title}
                              </span>
                              <span className="text-[9px] text-mint-green uppercase font-bold tracking-widest block">
                                Perbesar Foto
                              </span>
                            </div>
                            <div className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center backdrop-blur-md transition-colors shrink-0">
                              <i className="bi bi-zoom-in text-white text-base"></i>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>
            ))}
          </div>
        )}

      </div>

      {/* Lightbox Modal */}
      {selectedGallery && activeImageIndex !== null && (
        <div 
          onClick={closeLightbox}
          className="fixed inset-0 bg-black/95 backdrop-blur-md z-[110] flex flex-col items-center justify-between p-4 md:p-8 cursor-zoom-out animate-fade-in"
        >
          {/* Top Info Bar */}
          <div className="w-full flex items-center justify-between text-white z-50 py-2 border-b border-white/10">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-mint-green uppercase tracking-widest font-mono">
                Album Galeri
              </span>
              <h4 className="text-sm font-semibold truncate max-w-xs sm:max-w-md font-montserrat">
                {selectedGallery.title}
              </h4>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); closeLightbox(); }}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer border-0"
              aria-label="Tutup"
            >
              <i className="bi bi-x-lg text-lg"></i>
            </button>
          </div>

          {/* Main Carousel Area */}
          <div className="w-full max-w-5xl flex items-center justify-between flex-grow gap-4 relative">
            {/* Left Navigation Arrow */}
            <button 
              onClick={(e) => { e.stopPropagation(); navigateImage(-1); }}
              className="hidden sm:flex w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer z-40 border-0 shrink-0"
              aria-label="Foto Sebelumnya"
            >
              <i className="bi bi-chevron-left text-xl"></i>
            </button>

            {/* Image Containment */}
            <div 
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center relative space-y-4 py-8 cursor-default animate-scale-in"
            >
              <img 
                src={selectedGallery.images[activeImageIndex].image_path} 
                alt={selectedGallery.images[activeImageIndex].caption || 'Foto'} 
                loading="lazy"
                decoding="async"
                className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl transition-all duration-300 transform select-none"
              />
              
              {/* Caption Box */}
              {selectedGallery.images[activeImageIndex].caption && (
                <div className="bg-white/10 border border-white/10 backdrop-blur-md p-4 rounded-xl max-w-2xl w-full text-center">
                  <p className="text-white text-xs sm:text-sm font-light leading-relaxed select-none">
                    "{selectedGallery.images[activeImageIndex].caption}"
                  </p>
                </div>
              )}
            </div>

            {/* Right Navigation Arrow */}
            <button 
              onClick={(e) => { e.stopPropagation(); navigateImage(1); }}
              className="hidden sm:flex w-12 h-12 rounded-full bg-white/10 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer z-40 border-0 shrink-0"
              aria-label="Foto Berikutnya"
            >
              <i className="bi bi-chevron-right text-xl"></i>
            </button>
          </div>

          {/* Bottom Control Bar */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-between text-gray-400 text-xs font-mono py-2 border-t border-white/10 gap-3">
            <span>
              Foto {activeImageIndex + 1} dari {selectedGallery.images.length}
            </span>
            
            {/* Mobile swipe indicator / quick instructions */}
            <span className="text-[10px] text-gray-500 font-sans tracking-wide">
              Gunakan tombol panah ← → atau geser gambar untuk navigasi
            </span>

            {/* Pagination Dots */}
            <div className="flex items-center gap-1.5">
              {selectedGallery.images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={(e) => { e.stopPropagation(); setActiveImageIndex(idx); }}
                  className={`w-2 h-2 rounded-full transition-all border-0 ${
                    idx === activeImageIndex ? 'bg-mint-green w-4' : 'bg-white/20 hover:bg-white/40'
                  }`}
                  aria-label={`Ke foto ${idx + 1}`}
                />
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
