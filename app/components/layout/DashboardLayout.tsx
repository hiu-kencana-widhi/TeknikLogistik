import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';
import { playSuccessSound } from '../../utils/sound';
import ThemeToggle from '../common/ThemeToggle';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { siteLogo } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Desktop sidebar collapse state (persisted in localStorage)
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('sidebar-collapsed') === 'true';
      setIsCollapsed(stored);
    }
  }, []);
  
  // Mobile sidebar open state
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Dropdown profile open state
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Click outside to close dropdown
  useEffect(() => {
    const closeDropdown = () => setIsDropdownOpen(false);
    window.addEventListener('click', closeDropdown);
    return () => window.removeEventListener('click', closeDropdown);
  }, []);

  // Watermark Guardian Effect (Ported from JatiroyomOnline)
  useEffect(() => {
    const verifyWatermark = () => {
      const footerTexts = Array.from(document.querySelectorAll('footer')).map(f => f.textContent).join(' ');
      const hasText = footerTexts.includes('ByHiu');
      const wmElement = document.getElementById('hiuPermanentGuardian');
      
      if (!hasText && !wmElement) {
        const persistentWm = document.createElement('div');
        persistentWm.id = 'hiuPermanentGuardian';
        persistentWm.className = 'watermark-hiu';
        persistentWm.innerHTML = 'ByHiu & Teknik Logistik Dev Team';
        persistentWm.style.cssText = 
          'position: fixed !important; bottom: 10px !important; right: 15px !important; z-index: 2147483647 !important; ' +
          'background: rgba(255, 255, 255, 0.95) !important; backdrop-filter: blur(4px) !important; ' +
          'padding: 4px 10px !important; border-radius: 8px !important; font-weight: 800 !important; ' +
          'font-size: 10px !important; color: #1B4332 !important; border: 1px solid rgba(27, 67, 50, 0.2) !important; ' +
          'box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08) !important; pointer-events: none !important; ' +
          'user-select: none !important; font-family: monospace !important; letter-spacing: 0.5px !important;';
        document.body.appendChild(persistentWm);
      }
    };

    verifyWatermark();

    const observer = new MutationObserver(() => {
      verifyWatermark();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      const wmElement = document.getElementById('hiuPermanentGuardian');
      if (wmElement) wmElement.remove();
    };
  }, []);

  const handleLogout = async () => {
    navigate('/');
    await logout();
    playSuccessSound(); // Play success auditory feedback
  };

  const toggleSidebar = () => {
    if (window.innerWidth >= 992) {
      const nextCollapsed = !isCollapsed;
      setIsCollapsed(nextCollapsed);
      localStorage.setItem('sidebar-collapsed', String(nextCollapsed));
    } else {
      setIsMobileOpen(!isMobileOpen);
    }
  };

  const isAnggota = user?.role === 'anggota';
  const isPengurus = user?.role === 'pengurus';
  const isAdmin = user?.role === 'admin';
  const isDosen = user?.role === 'dosen';
  const sidebarStyle = { '--sidebar-width': isAnggota ? '260px' : '280px' } as React.CSSProperties;
  const profilePhoto = user?.photo_path;

  // Menu items based on role
  const userMenuItems = [
    { label: 'Dashboard', path: '/dashboard', icon: 'bi bi-house-door-fill' },
    { label: 'Buat Surat', path: '/surat/pilih', icon: 'bi bi-file-earmark-plus-fill' },
    { label: 'Riwayat Surat', path: '/surat/riwayat', icon: 'bi bi-clock-history' },
    { label: 'Direktori Anggota', path: '/members', icon: 'bi bi-people-fill' },
    { label: 'Referensi Digital', path: '/references', icon: 'bi bi-journal-bookmark-fill' },
  ];

  const adminMenuItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'bi bi-grid-1x2-fill' },
    { label: 'Verifikasi Anggota', path: '/admin/members', icon: 'bi bi-shield-fill-check', visible: isAdmin },
    { label: 'Verifikasi Referensi', path: '/admin/references', icon: 'bi bi-bookmark-star-fill', visible: !isDosen },
    { label: 'Kelola Berita', path: '/admin/news', icon: 'bi bi-newspaper', visible: !isDosen },
    { label: 'Kelola Galeri', path: '/admin/galleries', icon: 'bi bi-images', visible: !isDosen },
    { label: 'Kelola Portfolio', path: '/admin/portfolio', icon: 'bi bi-collection-fill', visible: !isDosen },
    { label: 'Kelola Profil Prodi', path: '/admin/about', icon: 'bi bi-info-circle-fill', visible: !isDosen },
    { label: 'Kelola Template Surat', path: '/admin/jenis-surat', icon: 'bi bi-file-earmark-medical-fill', visible: !isDosen },
    { label: 'Permohonan Surat', path: '/admin/surat', icon: 'bi bi-file-earmark-check-fill' },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#f8fafc] text-[#1e293b] font-outfit">
      
      {/* Sidebar Overlay for Mobile */}
      <div 
        onClick={() => setIsMobileOpen(false)}
        className={`jy-sidebar-overlay ${isMobileOpen ? 'show' : ''}`}
      />

      {/* Sidebar Container */}
      <aside 
        style={sidebarStyle}
        className={`jy-sidebar ${isAnggota ? 'jy-sidebar-user' : 'jy-sidebar-admin'} ${
          isCollapsed ? 'collapsed' : ''
        } ${isMobileOpen ? 'show' : ''}`}
      >
        {/* Sidebar Header Brand */}
        {isAnggota ? (
          <div className="jy-brand-header p-4 mb-3 flex items-center border-b border-slate-800 border-opacity-30 shrink-0">
            <img 
              src={siteLogo || '/image/logo.png'} 
              alt="Logo" 
              className="me-2" 
              style={{ height: '35px', width: 'auto', objectFit: 'contain' }} 
            />
            <span className="fw-bold fs-5 tracking-tight jy-hide-on-collapsed text-white font-bold text-lg">
              Panel<span className="text-[#52B788]">Anggota</span>
            </span>
          </div>
        ) : (
          <div className="jy-brand-header p-4 mb-3 flex items-center border-b border-slate-800 border-opacity-30 shrink-0">
            <img 
              src={siteLogo || '/image/logo.png'} 
              alt="Logo" 
              className="me-2" 
              style={{ height: '35px', width: 'auto', objectFit: 'contain' }} 
            />
            <span className="fw-bold fs-5 tracking-tight jy-hide-on-collapsed text-white font-bold text-lg">
              TEKLOG<span className="text-[#52B788]">{isDosen ? 'Dosen' : 'Admin'}</span>
            </span>
          </div>
        )}

        {/* Sidebar Navigation */}
        <nav className="nav-sidebar">
          {isAnggota ? (
            userMenuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileOpen(false)}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                  title={isCollapsed ? item.label : ""}
                >
                  <i className={item.icon}></i>
                  <span className="jy-hide-on-collapsed">{item.label}</span>
                </Link>
              );
            })
          ) : (
            adminMenuItems.map((item, idx) => {
              if (item.visible === false) return null;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileOpen(false)}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                  title={isCollapsed ? item.label : ""}
                >
                  <i className={item.icon}></i>
                  <span className="jy-hide-on-collapsed">{item.label}</span>
                </Link>
              );
            })
          )}

        </nav>
      </aside>

      {/* Main Wrapper */}
      <div 
        style={sidebarStyle}
        className={`jy-main-wrapper ${isAnggota ? 'jy-member-wrapper' : 'jy-admin-wrapper'} flex-grow flex flex-col h-screen overflow-hidden ${
          isCollapsed ? 'expanded' : ''
        }`}
      >
        {/* Top Navbar */}
        <div className="jy-top-bar flex justify-between items-center py-3 px-4 md:px-6 sticky top-0 z-30">
          <div className="flex items-center">
            <button 
              onClick={toggleSidebar} 
              className="jy-sidebar-toggle p-1.5 rounded-full text-slate-600 cursor-pointer w-8 h-8 flex items-center justify-center border-0 bg-[#f1f5f9]"
              title="Toggle Sidebar"
            >
              <i className={`bi ${isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left'} fs-5`}></i>
            </button>
            {isAnggota && (
              <h6 className="mb-0 font-bold hidden md:block text-slate-700 text-sm" style={{ color: 'var(--theme-text)' }}>
                Layanan Mandiri Teknik Logistik
              </h6>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <ThemeToggle className="shrink-0" />

            {/* User Profile Dropdown */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <div 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center bg-[#f1f5f9] hover:bg-slate-200 transition-colors p-1 pr-3 rounded-full cursor-pointer"
                role="button"
              >
                {profilePhoto ? (
                  <img 
                    src={profilePhoto} 
                    alt={user.name} 
                    className="rounded-full object-cover mr-2 w-8 h-8 border border-white"
                  />
                ) : (
                  <div className="bg-[#2D6A4F] text-white rounded-full flex items-center justify-center mr-2 w-8 h-8 text-xs font-bold font-mono">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                <div className="text-xs font-bold" style={{ color: 'var(--theme-text)' }}>{user?.name?.split(' ')[0] || 'User'}</div>
                <i className="bi bi-chevron-down text-[10px] ml-2 text-slate-400"></i>
              </div>
              
              {isDropdownOpen && (
                <ul className="absolute right-0 mt-2 p-2 border shadow-lg rounded-xl z-50 min-w-[160px] animate-scale-in" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                  <li>
                    <Link 
                      to="/profile" 
                      onClick={() => setIsDropdownOpen(false)}
                      className="flex items-center gap-2 p-2 text-xs font-medium hover:bg-slate-50 rounded-lg no-underline" style={{ color: 'var(--theme-text-muted)' }}
                    >
                      <i className="bi bi-person me-2"></i> Profil Saya
                    </Link>
                  </li>
                  <li className="border-t my-1" style={{ borderColor: 'var(--theme-border)' }}></li>
                  <li>
                    <button 
                      onClick={() => { setIsDropdownOpen(false); handleLogout(); }}
                      className="flex items-center gap-2 p-2 w-full text-left text-xs font-bold text-red-500 hover:bg-red-50 rounded-lg border-0 bg-transparent cursor-pointer"
                    >
                      <i className="bi bi-box-arrow-left me-2"></i> Keluar
                    </button>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-grow flex flex-col p-4 sm:p-6 lg:p-8 w-full overflow-y-auto relative">
          {/* Background Glows */}
          <div className="liquid-glow-right"></div>
          <div className="liquid-glow-left"></div>

          <div key={location.pathname} className="flex-grow w-full pb-8 page-fadein relative z-10">
            <Outlet />
          </div>
          
          {/* Footer with Watermark for Guardian validation */}
          {isAnggota ? (
            <footer className="mt-auto py-4 px-5 border-t font-outfit text-xs w-full" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}>
              <div className="flex flex-col md:flex-row justify-between items-center gap-3">
                <div style={{ color: 'var(--theme-text-muted)' }}>
                  &copy; {new Date().getFullYear()} <span className="font-bold" style={{ color: 'var(--theme-accent)' }}>HIMATEG Mandiri</span>. Layanan Mandiri Warga. <span className="watermark-hiu font-bold ml-1" style={{ letterSpacing: '0.5px', color: 'var(--theme-accent)' }}>ByHiu</span>
                </div>
                <div className="flex gap-3">
                  <a href="https://wa.me/628123456789" target="_blank" rel="noreferrer" className="text-decoration-none hover:opacity-80" style={{ color: 'var(--theme-text-muted)' }}><i className="bi bi-whatsapp mr-1"></i> Bantuan</a>
                  <a href="#" className="text-decoration-none hover:opacity-80" style={{ color: 'var(--theme-text-muted)' }}>Panduan</a>
                </div>
              </div>
            </footer>
          ) : (
            <footer className="mt-auto py-4 px-5 border-t font-outfit text-xs w-full" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}>
              <div className="flex flex-col md:flex-row justify-between items-center gap-3">
                <div style={{ color: 'var(--theme-text-muted)' }}>
                  &copy; {new Date().getFullYear()} <span className="font-bold" style={{ color: 'var(--theme-text)' }}>Administrasi Teknik Logistik</span>. <span className="watermark-hiu font-bold ml-1" style={{ letterSpacing: '0.5px', color: 'var(--theme-accent)' }}>ByHiu</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="badge rounded-full px-3 py-1 text-[10px] font-medium" style={{ backgroundColor: 'var(--theme-surface-muted)', color: 'var(--theme-text-soft)', border: '1px solid var(--theme-border)' }}>v2.1.2</span>
                </div>
              </div>
            </footer>
          )}
        </main>
      </div>
    </div>
  );
}
