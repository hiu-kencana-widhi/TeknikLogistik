import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api from '../../api/axios';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    nim: '',
    angkatan: '',
    program_studi: 'Teknik Logistik',
    password: '',
    password_confirmation: '',
    role: 'anggota',
  });

  const [errors, setErrors] = useState<any>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    let value = e.target.value;
    if (e.target.name === 'password' || e.target.name === 'password_confirmation') {
      value = value.replace(/[^0-9]/g, '');
    }
    if (e.target.name === 'role') {
      setFormData({
        ...formData,
        role: value,
        angkatan: value === 'dosen' ? '' : formData.angkatan,
      });
    } else {
      setFormData({
        ...formData,
        [e.target.name]: value,
      });
    }
  };

  const validate = () => {
    const tempErrors = {};
    if (!formData.name) tempErrors.name = 'Nama lengkap wajib diisi.';
    if (!formData.email) tempErrors.email = 'Alamat email wajib diisi.';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) tempErrors.email = 'Format email tidak valid.';
    
    if (!formData.nim) {
      tempErrors.nim = formData.role === 'dosen' ? 'NIDN / NIP wajib diisi.' : 'NIM wajib diisi.';
    }
    if (formData.role !== 'dosen' && !formData.angkatan) {
      tempErrors.angkatan = 'Tahun angkatan wajib dipilih.';
    }
    if (!formData.password) tempErrors.password = 'PIN wajib diisi.';
    else if (!/^\d{6}$/.test(formData.password)) tempErrors.password = 'PIN wajib berupa 6 digit angka.';
    
    if (formData.password !== formData.password_confirmation) {
      tempErrors.password_confirmation = 'Konfirmasi PIN tidak cocok.';
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setErrors({});

    if (!validate()) return;

    setIsLoading(true);

    try {
      const response = await api.post('/register', formData);
      setIsLoading(false);
      
      // Redirect to login page with success state
      navigate('/login', { 
        state: { 
          message: response.data.message || 'Pendaftaran berhasil! Akun Anda akan diaktivasi oleh pengurus. Silakan tunggu konfirmasi.' 
        } 
      });
    } catch (error) {
      setIsLoading(false);
      if (error.response && error.response.status === 422) {
        // Field validation errors from backend Laravel
        setErrors(error.response.data.errors || {});
      } else {
        setErrorMsg(error.response?.data?.message || 'Terjadi kesalahan saat melakukan registrasi.');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-6 bg-gradient-to-br from-forest-green via-[#0a1f15] to-[#040e0a] relative overflow-hidden font-poppins">
      {/* Background Glows */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-mint-green/20 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-sage-green/25 blur-3xl pointer-events-none"></div>

      <div className="max-w-xl w-full bg-white p-6 sm:p-8 md:p-10 rounded-[24px] shadow-soft hover-lift transition-all duration-300 z-10">
        
        {/* Header/Logo */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <img 
              src="/image/logo.png" 
              alt="Teknik Logistik Logo" 
              className="w-20 h-20 object-contain transition-transform duration-300 hover:rotate-12" 
            />
          </div>
          <h2 className="font-montserrat font-bold text-2xl text-dark-text tracking-tight">
            Daftar Anggota Teknik<span className="text-sage-green">Logistik</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1 font-medium">Daftarkan diri Anda untuk menjadi bagian dari Teknik Logistik</p>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-soft-red/10 border-l-4 border-soft-red text-soft-red text-xs rounded-xl font-medium">
            {errorMsg}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Nama Lengkap */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Nama Lengkap</label>
              <input
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-light-gray/40 border-2 ${errors.name ? 'border-soft-red' : 'border-gray-200/80'} rounded-xl text-sm text-dark-text focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-200`}
                placeholder="Nama Lengkap Anda"
              />
              {errors.name && <p className="mt-1 text-xs text-soft-red">{errors.name}</p>}
            </div>

            {/* Daftar Sebagai */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Daftar Sebagai</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-light-gray/40 border-2 border-gray-200/80 rounded-xl text-sm text-dark-text focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-200 cursor-pointer font-medium"
              >
                <option value="anggota">Mahasiswa</option>
                <option value="dosen">Dosen</option>
              </select>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Alamat Email</label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-light-gray/40 border-2 ${errors.email ? 'border-soft-red' : 'border-gray-200/80'} rounded-xl text-sm text-dark-text focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-200`}
                placeholder="name@email.com"
              />
              {errors.email && <p className="mt-1 text-xs text-soft-red">{errors.email}</p>}
            </div>

            {/* NIM / NIDN */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                {formData.role === 'dosen' ? 'NIDN / NIP / Kode Dosen' : 'NIM'}
              </label>
              <input
                name="nim"
                type="text"
                value={formData.nim}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-light-gray/40 border-2 ${errors.nim ? 'border-soft-red' : 'border-gray-200/80'} rounded-xl text-sm text-dark-text focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-200`}
                placeholder={formData.role === 'dosen' ? 'Masukkan NIDN / NIP' : 'Contoh: 120122001'}
              />
              {errors.nim && <p className="mt-1 text-xs text-soft-red">{errors.nim}</p>}
            </div>

            {/* Angkatan */}
            {formData.role !== 'dosen' && (
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Angkatan</label>
                <select
                  name="angkatan"
                  value={formData.angkatan}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 bg-light-gray/40 border-2 ${errors.angkatan ? 'border-soft-red' : 'border-gray-200/80'} rounded-xl text-sm text-dark-text focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-200 cursor-pointer`}
                >
                  <option value="">Pilih Angkatan</option>
                  {Array.from({ length: 7 }, (_, i) => 2020 + i).map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                {errors.angkatan && <p className="mt-1 text-xs text-soft-red">{errors.angkatan}</p>}
              </div>
            )}

            {/* Program Studi */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Program Studi</label>
              <input
                name="program_studi"
                type="text"
                value={formData.program_studi}
                readOnly
                className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 cursor-not-allowed focus:outline-none"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">PIN Baru (6 Digit)</label>
              <input
                name="password"
                type="password"
                maxLength={6}
                value={formData.password}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-light-gray/40 border-2 ${errors.password ? 'border-soft-red' : 'border-gray-200/80'} rounded-xl text-sm text-dark-text focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-200`}
                placeholder="6 Digit Angka"
              />
              {errors.password && <p className="mt-1 text-xs text-soft-red">{errors.password}</p>}
            </div>

            {/* Konfirmasi Password */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Konfirmasi PIN</label>
              <input
                name="password_confirmation"
                type="password"
                maxLength={6}
                value={formData.password_confirmation}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-light-gray/40 border-2 ${errors.password_confirmation ? 'border-soft-red' : 'border-gray-200/80'} rounded-xl text-sm text-dark-text focus:outline-none focus:bg-white focus:border-sage-green focus:ring-4 focus:ring-sage-green/20 transition-all duration-200`}
                placeholder="Ulangi PIN Baru"
              />
              {errors.password_confirmation && <p className="mt-1 text-xs text-soft-red">{errors.password_confirmation}</p>}
            </div>

          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-2xl text-sm font-bold text-white bg-sage-green hover:bg-forest-green focus:outline-none focus:ring-4 focus:ring-sage-green/20 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-300 cursor-pointer shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Daftar'
              )}
            </button>
          </div>
        </form>

        <div className="text-center mt-6">
          <p className="text-xs text-gray-500">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-bold text-sage-green hover:text-forest-green transition-colors">
              Masuk di sini
            </Link>
          </p>
        </div>

        {/* Back Link */}
        <Link 
          to="/" 
          className="text-[11px] font-semibold text-gray-400 hover:text-forest-green transition-colors mt-8 block text-center"
        >
          &larr; Kembali ke Halaman Utama
        </Link>
      </div>
    </div>
  );
}
