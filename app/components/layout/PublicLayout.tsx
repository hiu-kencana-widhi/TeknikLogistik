import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';
import api from '../../api/axios';
import ThemeToggle from '../common/ThemeToggle';

export default function PublicLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';
  // Pages that should use transparent navbar (overlay on hero/banner)
  const isTransparentPage = isHome ||
    location.pathname === '/news' ||
    location.pathname === '/galleries' ||
    location.pathname === '/portfolio' ||
    location.pathname === '/about';
  
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const { siteLogo } = useSiteSettings();
  const [footerPartners, setFooterPartners] = useState([]);
  const [footerContact, setFooterContact] = useState({ address: '', email: '' });
  const [footerSocials, setFooterSocials] = useState({ instagram: '', tiktok: '', facebook: '', whatsapp: '' });

  useEffect(() => {
    const fetchFooterData = async () => {
      try {
        const response = await api.get('/about');
        const data = response.data?.data || {};
        if (data.footer_partners) setFooterPartners(data.footer_partners);
        if (data.footer_contact) setFooterContact(data.footer_contact);
        if (data.footer_socials) setFooterSocials(data.footer_socials);
      } catch (err) {
        console.error('Failed to load footer settings:', err);
      }
    };
    fetchFooterData();
  }, []);

  useEffect(() => {
    if (!isTransparentPage) {
      setScrolled(true);
      setShowScrollTop(window.scrollY > 480);
      return;
    }

    setScrolled(false);
    setShowScrollTop(window.scrollY > 480);

    let latestScrollY = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      latestScrollY = window.scrollY;
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(() => {
          setScrolled(latestScrollY > 50);
          setShowScrollTop(latestScrollY > 480);
          ticking = false;
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname, isTransparentPage]);

  const isSolid = !isTransparentPage || scrolled || menuOpen;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const mainPaddingClass = menuOpen 
    ? (isHome ? 'pt-[400px]' : 'pt-[324px]') 
    : 'pt-0';

  return (
    <div className="flex flex-col min-h-screen bg-cream text-dark-text font-poppins overflow-x-hidden w-full">
      {/* Header */}
      <header className={`fixed top-0 left-0 w-full z-50 border-b transition-all duration-300 ease-in-out ${
        isSolid 
          ? 'backdrop-blur-md shadow-md text-dark-text' 
          : 'bg-transparent border-transparent shadow-none text-white'
      }`} style={isSolid ? { backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' } : {}}>
        <div className="h-[60px] px-4 md:px-8 lg:px-12 flex items-center justify-between w-full">
        
        {/* Logo */}
        <Link to="/" className="flex items-center gap-1.5 group">
          <img 
            src={siteLogo || '/image/logo.png'} 
            alt="Teknik Logistik" 
            className="w-8 h-8 object-contain transition-transform duration-300 group-hover:scale-105" 
          />
          <span className="font-montserrat font-bold text-lg sm:text-xl md:text-2xl tracking-wide">
            <span style={{ color: isSolid ? 'var(--theme-text)' : 'white' }} className="transition-colors duration-300">Teknik</span>
            <span className="text-mint-green">Logistik</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <Link 
            to="/" 
            className={`relative pb-1 font-medium transition-all duration-300 hover:-translate-y-0.5 ${
              location.pathname === '/' 
                ? (isSolid 
                  ? 'text-forest-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-forest-green after:rounded-full' 
                  : 'text-mint-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-mint-green after:rounded-full')
                : (isSolid ? 'text-gray-600 hover:text-forest-green' : 'text-white/80 hover:text-white')
            }`}
          >
            Beranda
          </Link>
          <Link 
            to="/news" 
            className={`relative pb-1 font-medium transition-all duration-300 hover:-translate-y-0.5 ${
              location.pathname.startsWith('/news') 
                ? (isSolid 
                  ? 'text-forest-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-forest-green after:rounded-full' 
                  : 'text-mint-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-mint-green after:rounded-full')
                : (isSolid ? 'text-gray-600 hover:text-forest-green' : 'text-white/80 hover:text-white')
            }`}
          >
            Berita
          </Link>
          <Link 
            to="/galleries" 
            className={`relative pb-1 font-medium transition-all duration-300 hover:-translate-y-0.5 ${
              location.pathname === '/galleries' 
                ? (isSolid 
                  ? 'text-forest-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-forest-green after:rounded-full' 
                  : 'text-mint-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-mint-green after:rounded-full')
                : (isSolid ? 'text-gray-600 hover:text-forest-green' : 'text-white/80 hover:text-white')
            }`}
          >
            Galeri
          </Link>
          <Link 
            to="/portfolio" 
            className={`relative pb-1 font-medium transition-all duration-300 hover:-translate-y-0.5 ${
              location.pathname === '/portfolio' 
                ? (isSolid 
                  ? 'text-forest-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-forest-green after:rounded-full' 
                  : 'text-mint-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-mint-green after:rounded-full')
                : (isSolid ? 'text-gray-600 hover:text-forest-green' : 'text-white/80 hover:text-white')
            }`}
          >
            Portfolio
          </Link>
          <Link 
            to="/about" 
            className={`relative pb-1 font-medium transition-all duration-300 hover:-translate-y-0.5 ${
              location.pathname === '/about' 
                ? (isSolid 
                  ? 'text-forest-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-forest-green after:rounded-full' 
                  : 'text-mint-green font-bold after:absolute after:bottom-0 after:left-1 after:right-1 after:h-0.5 after:bg-mint-green after:rounded-full')
                : (isSolid ? 'text-gray-600 hover:text-forest-green' : 'text-white/80 hover:text-white')
            }`}
          >
            Profile
          </Link>
        </nav>

        {/* Desktop User Actions */}
        <div className="hidden md:flex items-center gap-4">
          <ThemeToggle isSolid={isSolid} />
          {user ? (
            <div className="flex items-center gap-4">
              <Link 
                to={user.role === 'pengurus' ? '/admin/dashboard' : '/dashboard'} 
                className={`flex items-center gap-2 font-medium transition-all duration-300 hover:-translate-y-0.5 ${isSolid ? 'text-forest-green hover:text-sage-green' : 'text-white hover:text-mint-green'}`}
              >
                {user.photo_path ? (
                  <img 
                    src={user.photo_path} 
                    alt={user.name} 
                    className={`w-8 h-8 rounded-full object-cover border-2 shadow-sm transition-all duration-300 ${isSolid ? 'border-forest-green' : 'border-mint-green'}`}
                  />
                ) : (
                  <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center border-2 shadow-sm text-sm transition-all duration-300 ${isSolid ? 'bg-forest-green text-white border-forest-green' : 'bg-mint-green text-forest-green border-white'}`}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-sm">{user.name}</span>
              </Link>
              <button 
                onClick={logout}
                className={`px-4 py-1.5 font-semibold rounded-full text-xs transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer shadow-sm ${
                  isSolid 
                    ? 'border border-forest-green text-forest-green hover:bg-forest-green hover:text-white' 
                    : 'border border-mint-green text-mint-green hover:bg-mint-green hover:text-forest-green'
                }`}
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link 
                to="/login" 
                className={`px-4 py-1.5 border font-semibold rounded-full text-xs transition-all duration-300 transform hover:-translate-y-0.5 shadow-sm ${
                  isSolid 
                    ? 'border-forest-green text-forest-green hover:bg-forest-green hover:text-white' 
                    : 'border-white text-white hover:bg-white hover:text-forest-green'
                }`}
              >
                Masuk
              </Link>
              <Link 
                to="/register" 
                className={`px-4 py-1.5 font-semibold rounded-full text-xs transition-all duration-300 transform hover:-translate-y-0.5 shadow-md ${
                  isSolid 
                    ? 'bg-forest-green text-white hover:bg-sage-green' 
                    : 'bg-mint-green text-forest-green hover:bg-white hover:text-forest-green'
                }`}
              >
                Daftar
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Menu Button */}
        <div className="flex items-center gap-3 md:hidden">
          <ThemeToggle isSolid={isSolid} />
          {user && (
            <Link to={user.role === 'pengurus' ? '/admin/dashboard' : '/dashboard'}>
              {user.photo_path ? (
                <img 
                  src={user.photo_path} 
                  alt={user.name} 
                  className={`w-8 h-8 rounded-full object-cover border-2 transition-all duration-300 ${isSolid ? 'border-forest-green' : 'border-mint-green'}`}
                />
              ) : (
                <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center border-2 text-xs transition-all duration-300 ${isSolid ? 'bg-forest-green text-white border-forest-green' : 'bg-mint-green text-forest-green border-white'}`}>
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
            </Link>
          )}

          <button 
            onClick={() => setMenuOpen(!menuOpen)}
            className={`p-2 rounded-xl focus:outline-none transition-colors duration-300 ${isSolid ? 'text-forest-green hover:bg-forest-green/10' : 'text-white hover:bg-white/10'}`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu Panel */}
      <div className={`md:hidden overflow-hidden grid transition-all duration-300 ease-in-out ${
        menuOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      }`} style={{ backgroundColor: isSolid ? 'var(--theme-surface)' : 'rgba(6, 17, 13, 0.96)', backdropFilter: 'blur(12px)' }}>
        <div className="overflow-hidden">
          <div className="w-full px-6 pb-6 pt-2 flex flex-col items-center text-center gap-4" style={{ borderTop: '1px solid var(--theme-border)' }}>
            <Link 
              to="/" 
              onClick={() => setMenuOpen(false)}
              className={`font-semibold py-1.5 transition-colors duration-250 ${
                location.pathname === '/' 
                  ? 'font-bold' 
                  : 'hover:opacity-80'
              }`}
              style={{ color: location.pathname === '/' ? 'var(--theme-accent)' : 'var(--theme-text-muted)' }}
            >
              Beranda
            </Link>
            <Link 
              to="/news" 
              onClick={() => setMenuOpen(false)}
              className={`font-semibold py-1.5 transition-colors duration-250 ${
                location.pathname.startsWith('/news') 
                  ? 'font-bold' 
                  : 'hover:opacity-80'
              }`}
              style={{ color: location.pathname.startsWith('/news') ? 'var(--theme-accent)' : 'var(--theme-text-muted)' }}
            >
              Berita
            </Link>
            <Link 
              to="/galleries" 
              onClick={() => setMenuOpen(false)}
              className={`font-semibold py-1.5 transition-colors duration-250 ${
                location.pathname === '/galleries' 
                  ? 'font-bold' 
                  : 'hover:opacity-80'
              }`}
              style={{ color: location.pathname === '/galleries' ? 'var(--theme-accent)' : 'var(--theme-text-muted)' }}
            >
              Galeri
            </Link>
            <Link 
              to="/portfolio" 
              onClick={() => setMenuOpen(false)}
              className={`font-semibold py-1.5 transition-colors duration-250 ${
                location.pathname === '/portfolio' 
                  ? 'font-bold' 
                  : 'hover:opacity-80'
              }`}
              style={{ color: location.pathname === '/portfolio' ? 'var(--theme-accent)' : 'var(--theme-text-muted)' }}
            >
              Portfolio
            </Link>
            <Link 
              to="/about" 
              onClick={() => setMenuOpen(false)}
              className={`font-semibold py-1.5 transition-colors duration-250 ${
                location.pathname === '/about' 
                  ? 'font-bold' 
                  : 'hover:opacity-80'
              }`}
              style={{ color: location.pathname === '/about' ? 'var(--theme-accent)' : 'var(--theme-text-muted)' }}
            >
              Profile
            </Link>
            
            <div className="pt-2 w-full flex flex-col items-center gap-3">
              {user ? (
                <>
                  <Link 
                    to={user.role === 'pengurus' ? '/admin/dashboard' : '/dashboard'}
                    onClick={() => setMenuOpen(false)}
                    className="w-full max-w-[240px] py-2.5 bg-forest-green text-white font-semibold rounded-full text-center shadow-md hover:bg-sage-green hover:scale-[1.02] transition-all duration-300"
                  >
                    Dashboard
                  </Link>
                  <button 
                    onClick={() => { logout(); setMenuOpen(false); }}
                    className="w-full max-w-[240px] py-2.5 border border-red-500 text-red-500 font-semibold rounded-full text-center hover:bg-red-50 hover:scale-[1.02] transition-all duration-300 cursor-pointer"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    to="/login" 
                    onClick={() => setMenuOpen(false)}
                    className="w-full max-w-[240px] py-2.5 border border-forest-green text-forest-green font-semibold rounded-full text-center hover:bg-forest-green hover:text-white hover:scale-[1.02] transition-all duration-300"
                  >
                    Masuk
                  </Link>
                  <Link 
                    to="/register" 
                    onClick={() => setMenuOpen(false)}
                    className="w-full max-w-[240px] py-2.5 bg-mint-green text-forest-green hover:bg-[#46a378] hover:text-white font-semibold rounded-full text-center shadow-md hover:scale-[1.02] transition-all duration-300"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>

      {/* Main Content */}
      <main 
               className={`flex-grow relative ${
          isTransparentPage 
            ? (menuOpen ? 'pt-[400px] md:pt-0' : 'pt-0 md:pt-0')
            : (menuOpen ? 'pt-[324px] md:pt-[60px]' : 'pt-[60px] md:pt-[60px]')
        }`}
      >
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Kembali ke atas"
          className={`fixed bottom-6 right-6 z-[60] flex h-12 w-12 items-center justify-center rounded-full border shadow-lg transition-all duration-300 hover:-translate-y-1 hover:scale-105 ${
            showScrollTop ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
          }`}
          style={{
            backgroundColor: 'var(--theme-surface-raised)',
            color: 'var(--theme-accent)',
            borderColor: 'var(--theme-border-strong)',
            boxShadow: '0 16px 30px -12px rgba(18, 51, 38, 0.28)'
          }}
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5" />
            <path d="M5 12l7-7 7 7" />
          </svg>
        </button>
        {/* Background Glows */}
        <div className="liquid-glow-right"></div>
        <div className="liquid-glow-left"></div>

        <div key={location.pathname} className="page-fadein relative z-10">
          <Outlet />
        </div>
      </main>

      {/* Premium Footer */}
      <footer className="bg-[#0b1a13] text-white py-14 border-t border-[#143224]">

        <div className="max-w-7xl mx-auto px-4 md:px-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
          {/* Col 1: About & Socials */}
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <img 
                src={siteLogo || '/image/logo.png'} 
                alt="Teknik Logistik" 
                className="w-9 h-9 object-contain" 
              />
              <h4 className="font-montserrat font-bold text-xl tracking-wide">
                Teknik<span className="text-mint-green">Logistik</span>
              </h4>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
              Portal informasi dan portofolio akademik Program Studi Teknik Logistik yang berfokus pada sistem rantai pasok ramah lingkungan dan keberlanjutan global.
            </p>
            <div className="flex gap-3">
              {footerSocials.instagram && (
                <a href={footerSocials.instagram} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-xl bg-white/5 hover:bg-mint-green hover:text-forest-green flex items-center justify-center transition-all duration-300 hover:-translate-y-1 shadow-sm">
                  <i className="bi bi-instagram"></i>
                </a>
              )}
              {footerSocials.tiktok && (
                <a href={footerSocials.tiktok} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-xl bg-white/5 hover:bg-mint-green hover:text-forest-green flex items-center justify-center transition-all duration-300 hover:-translate-y-1 shadow-sm">
                  <i className="bi bi-tiktok"></i>
                </a>
              )}
              {footerSocials.facebook && (
                <a href={footerSocials.facebook} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-xl bg-white/5 hover:bg-mint-green hover:text-forest-green flex items-center justify-center transition-all duration-300 hover:-translate-y-1 shadow-sm">
                  <i className="bi bi-facebook"></i>
                </a>
              )}
              {footerSocials.whatsapp && (
                <a href={footerSocials.whatsapp} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-xl bg-white/5 hover:bg-mint-green hover:text-forest-green flex items-center justify-center transition-all duration-300 hover:-translate-y-1 shadow-sm">
                  <i className="bi bi-whatsapp"></i>
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-4">
            <h5 className="font-montserrat font-bold text-sm text-mint-green uppercase tracking-wider relative pb-2 after:absolute after:bottom-0 after:left-0 after:w-8 after:h-0.5 after:bg-mint-green after:rounded-full">
              Tautan Cepat
            </h5>
            <ul className="space-y-3 text-sm text-gray-400">
              <li>
                <Link to="/" className="hover:text-white hover:translate-x-2 transition-transform duration-250 block">Beranda</Link>
              </li>
              <li>
                <Link to="/news" className="hover:text-white hover:translate-x-2 transition-transform duration-250 block">Berita & Informasi</Link>
              </li>
              <li>
                <Link to="/galleries" className="hover:text-white hover:translate-x-2 transition-transform duration-250 block">Galeri Dokumentasi</Link>
              </li>
              <li>
                <Link to="/portfolio" className="hover:text-white hover:translate-x-2 transition-transform duration-250 block">Portfolio</Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white hover:translate-x-2 transition-transform duration-250 block">Profile</Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Partner Kami */}
          <div className="space-y-4">
            <h5 className="font-montserrat font-bold text-sm text-mint-green uppercase tracking-wider relative pb-2 after:absolute after:bottom-0 after:left-0 after:w-8 after:h-0.5 after:bg-mint-green after:rounded-full">
              Partner Kami
            </h5>
            <ul className="space-y-4 text-xs text-gray-400">
              {footerPartners.map((partner, idx) => {
                const innerContent = (
                  <>
                    {partner.logo_path && (
                      <img src={partner.logo_path} alt={partner.name} className="w-8 h-8 object-contain shrink-0 bg-white/10 p-1 rounded-lg" />
                    )}
                    <span className="font-semibold text-gray-400 group-hover:text-white transition-colors duration-250 leading-tight">
                      {partner.name}
                    </span>
                  </>
                );
                return (
                  <li key={idx}>
                    {partner.url ? (
                      <a 
                        href={partner.url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="flex items-center gap-3 group hover:opacity-90 transition-opacity"
                      >
                        {innerContent}
                      </a>
                    ) : (
                      <div className="flex items-center gap-3 group">
                        {innerContent}
                      </div>
                    )}
                  </li>
                );
              })}
              {footerPartners.length === 0 && (
                <li className="text-gray-500 italic">Belum ada partner.</li>
              )}
            </ul>
          </div>

          {/* Col 4: Contact */}
          <div className="space-y-4">
            <h5 className="font-montserrat font-bold text-sm text-mint-green uppercase tracking-wider relative pb-2 after:absolute after:bottom-0 after:left-0 after:w-8 after:h-0.5 after:bg-mint-green after:rounded-full">
              Hubungi Kami
            </h5>
            <div className="space-y-3 text-sm text-gray-400 leading-relaxed">
              {footerContact.address && (
                <div className="flex items-start gap-3">
                  <i className="bi bi-geo-alt-fill text-mint-green mt-1 text-base"></i>
                  <span>{footerContact.address}</span>
                </div>
              )}
              {footerContact.email && (
                <div className="flex items-center gap-3">
                  <i className="bi bi-envelope-fill text-mint-green text-base"></i>
                  <span className="hover:text-white cursor-pointer transition-colors">{footerContact.email}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="max-w-7xl mx-auto px-4 md:px-6 mt-12 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500 gap-4">
          <p>&copy; {new Date().getFullYear()} Teknik Logistik. All Rights Reserved.</p>
          <p className="flex items-center gap-1">
            Made with <span className="text-red-500">💚</span> by 
            <span className="font-bold text-mint-green cursor-pointer hover:underline">Teknik Logistik Dev Team</span>
            <span className="text-[10px] text-gray-600 px-2 py-0.5 bg-white/5 rounded-full ml-1">ByHiu</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
