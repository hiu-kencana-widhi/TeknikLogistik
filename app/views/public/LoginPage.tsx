import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth';
import { useSiteSettings } from '../../contexts/SiteSettingsContext';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function LoginPage() {
  const { dispatch } = useAuth();
  const { siteLogo } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [nim, setNim] = useState('');
  const [pin, setPin] = useState('');
  const [userName, setUserName] = useState('');
  const [screen, setScreen] = useState('nim'); // 'nim' or 'pin'
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Success message passed from registration
  const successMsg = location.state?.message || '';

  const handleCheckNim = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    if (!nim) {
      setErrorMsg('NIM wajib diisi.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.post('/auth/check-nim', { nim });
      const { require_pin, user, token, name } = response.data;

      if (require_pin) {
        setUserName(name || '');
        setScreen('pin');
        setIsLoading(false);
      } else {
        // Direct login for Anggota
        dispatch({ type: 'LOGIN', payload: { user, token } });
        playSuccessSound();
        setIsLoading(false);
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      setIsLoading(false);
      const message = error.response?.data?.message || error.response?.data?.errors?.nim?.[0] || 'Terjadi kesalahan saat masuk.';
      setErrorMsg(message);
    }
  };

  const isVerifyingRef = useRef(false);

  const handleVerifyPin = async (currentPin) => {
    if (isVerifyingRef.current) return;
    isVerifyingRef.current = true;
    setErrorMsg('');
    setIsLoading(true);

    try {
      const response = await api.post('/auth/verify-pin', { nim, pin: currentPin });
      const { user, token } = response.data;

      dispatch({ type: 'LOGIN', payload: { user, token } });
      playSuccessSound();

      if (user.role === 'pengurus' || user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (error) {
      setIsLoading(false);
      isVerifyingRef.current = false;
      setPin('');
      const message = error.response?.data?.message || error.response?.data?.errors?.pin?.[0] || 'PIN salah!';
      setErrorMsg(message);
    }
  };

  useEffect(() => {
    if (screen === 'pin' && pin.length === 6) {
      handleVerifyPin(pin);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, screen]);

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-6 bg-gradient-to-br from-forest-green via-[#0a1f15] to-[#040e0a] relative overflow-hidden font-poppins">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-mint-green/20 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-sage-green/25 blur-3xl pointer-events-none"></div>

      <div className="max-w-[420px] w-full bg-white p-10 md:p-12 rounded-[24px] shadow-soft hover-lift transition-all duration-300 z-10">
        
        {/* Header/Logo */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <img 
              src={siteLogo || '/image/logo.png'} 
              alt="Teknik Logistik Logo" 
              className="w-20 h-20 object-contain transition-transform duration-300 hover:rotate-12" 
            />
          </div>
          <h3 className="font-montserrat font-bold text-2xl text-dark-text tracking-tight">
            Teknik<span className="text-sage-green">Logistik</span>
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-medium">Akses portal mahasiswa Teknik Logistik</p>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="mb-6 p-4 bg-mint-green/20 border-l-4 border-sage-green text-forest-green text-xs rounded-xl font-medium text-left">
            {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 bg-soft-red/10 border-l-4 border-soft-red text-soft-red text-xs rounded-xl font-medium text-left">
            {errorMsg}
          </div>
        )}

        {screen === 'nim' ? (
          <form className="space-y-5" onSubmit={handleCheckNim}>
            {/* NIM input */}
            <div className="space-y-2 text-left">
              <label htmlFor="nim" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                Nomor Induk Mahasiswa (NIM)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <input
                  id="nim"
                  name="nim"
                  type="text"
                  required
                  autoFocus
                  value={nim}
                  onChange={(e) => setNim(e.target.value.replace(/[^0-9]/g, ''))}
                  className="pl-11 w-full px-4 py-3.5 bg-light-gray/40 border-2 border-gray-200/80 rounded-2xl text-sm text-dark-text placeholder-gray-400 focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-250 font-medium"
                  placeholder="Contoh: 120120000"
                  inputMode="numeric"
                  pattern="[0-9]*"
                />
              </div>
            </div>

            {/* Submit button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-2xl text-sm font-bold text-white bg-sage-green hover:bg-forest-green focus:outline-none focus:ring-4 focus:ring-sage-green/20 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-300 cursor-pointer shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  'Login'
                )}
              </button>
            </div>

            <div className="text-center mt-6">
              <p className="text-xs text-gray-500">
                Belum punya akun?{' '}
                <Link to="/register" className="font-bold text-sage-green hover:text-forest-green transition-colors">
                  Daftar di sini
                </Link>
              </p>
            </div>

            <Link 
              to="/" 
              className="text-[11px] font-semibold text-gray-400 hover:text-forest-green transition-colors mt-8 block text-center"
            >
              &larr; Kembali ke Halaman Utama
            </Link>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="text-center mb-4">
              <p className="mb-0 text-dark-text text-sm font-semibold">Halo {userName || 'Pengguna'},</p>
              <small className="text-xs text-gray-400 font-medium">Masukkan PIN 6 digit Anda — otomatis terverifikasi.</small>
            </div>

            {/* PIN input */}
            <div className="space-y-2 text-left">
              <label htmlFor="pin" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider text-center">
                PIN Anda
              </label>
              <div className="relative">
                <input
                  id="pin"
                  name="pin"
                  type="password"
                  autoFocus
                  maxLength={6}
                  value={pin}
                  disabled={isLoading}
                  onChange={(e) => {
                    setErrorMsg('');
                    setPin(e.target.value.replace(/[^0-9]/g, ''));
                  }}
                  className="w-full px-4 py-3 bg-light-gray/40 border-2 border-gray-200/80 rounded-2xl text-center text-dark-text placeholder-gray-300 focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-250 font-bold disabled:opacity-60"
                  placeholder="••••••"
                  style={{ letterSpacing: '12px', fontSize: '1.5rem' }}
                  inputMode="numeric"
                  pattern="[0-9]*"
                />
              </div>
            </div>

            {/* PIN Progress dots */}
            <div className="flex justify-center gap-2 pt-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                    i < pin.length
                      ? 'bg-sage-green scale-110'
                      : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>

            {/* Loading indicator */}
            {isLoading && (
              <div className="flex justify-center items-center gap-2 text-sage-green text-xs font-medium">
                <div className="w-4 h-4 border-2 border-sage-green border-t-transparent rounded-full animate-spin"></div>
                Memverifikasi...
              </div>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setScreen('nim');
                setPin('');
                setUserName('');
                setErrorMsg('');
                isVerifyingRef.current = false;
              }}
              className="w-full text-center text-[11px] font-semibold text-gray-400 hover:text-forest-green transition-colors mt-2 block bg-transparent border-none cursor-pointer disabled:opacity-40"
            >
              &larr; Kembali ke Halaman Login
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
