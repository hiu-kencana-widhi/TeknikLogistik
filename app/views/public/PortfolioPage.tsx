import React, { useEffect, useState } from 'react';
import api from '../../api/axios';

const fallbackImage = '/image/beranda.png';

const sectionCopy: any = {
  project: {
    eyebrow: 'Karya Mahasiswa',
    title: 'Project Mahasiswa',
    emptyTitle: 'Belum Ada Project',
    emptyText: 'Project mahasiswa yang diterbitkan admin akan tampil di bagian ini.',
    icon: 'bi-kanban-fill',
  },
  research: {
    eyebrow: 'Publikasi dan Kajian',
    title: 'Penelitian Teknik Logistik',
    emptyTitle: 'Belum Ada Penelitian',
    emptyText: 'Penelitian yang diterbitkan admin akan tampil di bagian ini.',
    icon: 'bi-journal-richtext',
  },
};

function PortfolioCard({ item }: any) {
  const images = item.images || [];
  const cover = images[0]?.image_path || fallbackImage;
  const thumbs = images.slice(1, 4);
  const moreCount = Math.max(images.length - 4, 0);

  return (
    <article className="bg-white/90 rounded-2xl overflow-hidden shadow-soft hover-lift transition-all duration-300 flex flex-col h-full group">
      <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
        <img
          src={cover}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-green/75 via-transparent to-transparent opacity-85" />
        <span className="absolute top-3 left-3 bg-white/95 text-forest-green border border-white/40 font-bold text-[9px] uppercase tracking-widest px-3 py-1.5 rounded-lg shadow-sm">
          {item.type === 'research' ? 'Penelitian' : 'Project'}
        </span>
        {images.length > 1 && (
          <span className="absolute bottom-3 right-3 bg-forest-green/90 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg flex items-center gap-1.5">
            <i className="bi bi-images"></i>
            {images.length} Foto
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col gap-4 flex-grow">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-bold uppercase tracking-wider text-sage-green">
            {item.author && (
              <div className="flex items-center gap-1.5 normal-case font-sans">
                {typeof item.author === 'object' && item.author.photo_path && (
                  <div className="w-7 h-7 rounded-full overflow-hidden shadow-sm border border-white shrink-0">
                    <img src={item.author.photo_path} alt={item.author.name} className="w-full h-full object-cover" />
                  </div>
                )}
                <span className="text-[10px] font-bold text-forest-green">
                  {typeof item.author === 'object' ? item.author.name : item.author}
                </span>
              </div>
            )}
            {item.year && (
              <span className="bg-mint-green/15 text-forest-green px-2 py-0.5 rounded-md font-mono">
                {item.year}
              </span>
            )}
          </div>
          <h3 className="font-montserrat font-bold text-lg text-forest-green leading-snug">{item.title}</h3>
          <p className="text-sm text-gray-500 leading-relaxed font-light line-clamp-3">{item.description}</p>
        </div>

        {thumbs.length > 0 && (
          <div className="grid grid-cols-3 gap-2 mt-auto pt-2">
            {thumbs.map((img: any, index: number) => (
              <div key={img.id || `${img.image_path}-${index}`} className="relative h-16 rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
                <img src={img.image_path} alt={img.caption || item.title} className="w-full h-full object-cover" />
                {index === thumbs.length - 1 && moreCount > 0 && (
                  <div className="absolute inset-0 bg-forest-green/80 text-white text-xs font-bold flex items-center justify-center">
                    +{moreCount}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function PortfolioSection({ type, items, loading }: any) {
  const copy = sectionCopy[type];

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-sage-green uppercase tracking-widest">{copy.eyebrow}</span>
          <h2 className="text-2xl font-montserrat font-bold text-forest-green mt-1">{copy.title}</h2>
        </div>
        <span className="hidden sm:flex items-center gap-1.5 text-[10px] font-bold text-forest-green bg-mint-green/15 px-3 py-1.5 rounded-lg">
          <i className={`bi ${copy.icon}`}></i>
          {items.length} Item
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <div key={item} className="bg-white/80 rounded-2xl h-[360px] animate-pulse shadow-soft" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white/85 rounded-2xl shadow-soft p-10 text-center">
          <div className="w-14 h-14 bg-mint-green/15 text-forest-green rounded-2xl flex items-center justify-center mx-auto mb-4">
            <i className={`bi ${copy.icon} text-2xl`}></i>
          </div>
          <h3 className="font-montserrat font-bold text-forest-green text-base">{copy.emptyTitle}</h3>
          <p className="text-xs text-gray-400 mt-1">{copy.emptyText}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {items.map((item: any) => (
            <PortfolioCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function PortfolioPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerImage, setBannerImage] = useState('');

  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        const response = await api.get('/portfolio');
        setItems(response.data?.data || []);
      } catch (error) {
        console.error('Error fetching portfolio:', error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPortfolio();

    api.get('/about').then((res) => {
      const banners = res.data?.data?.page_banners || {};
      if (banners.portfolio) setBannerImage(banners.portfolio);
    }).catch(() => {});
  }, []);

  const projects = items.filter((item) => item.type === 'project');
  const researches = items.filter((item) => item.type === 'research');

  return (
    <div className="bg-cream min-h-screen font-poppins text-dark-text">
      <section className="relative h-[300px] md:h-[360px] flex items-center justify-center" style={{ isolation: 'isolate' }}>
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none z-0"
          style={{ backgroundImage: `url('${bannerImage || fallbackImage}')`, backgroundAttachment: 'fixed' }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#071e0f]/90 via-forest-green/80 to-[#0b2e1a]/90" />
        <div className="relative z-10 text-center px-6 space-y-4">
          <h1 className="text-4xl md:text-5xl font-montserrat font-bold text-white tracking-tight">Portfolio</h1>
          <div className="w-20 h-1 bg-mint-green mx-auto rounded-full" />
          <p className="text-sm text-white/75 max-w-2xl mx-auto leading-relaxed">
            Kumpulan project mahasiswa, karya terapan, dan penelitian Teknik Logistik.
          </p>
        </div>
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-[0] z-20">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-[calc(100%+1.3px)] h-[70px] rotate-180">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" fill="#F4F1DE" />
          </svg>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 md:px-6 pt-8 pb-16 space-y-12">
        <PortfolioSection type="project" items={projects} loading={loading} />
        <PortfolioSection type="research" items={researches} loading={loading} />
      </main>
    </div>
  );
}
