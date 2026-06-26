import React, { useState } from 'react';
import useAuth from '../../hooks/useAuth';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function ProfilePage() {
  const { user, dispatch } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    password: '',
    password_confirmation: '',
    ipk_terakhir: user?.ipk_terakhir !== null && user?.ipk_terakhir !== undefined ? String(user.ipk_terakhir) : '',
    social_instagram: user?.social_instagram || '',
    social_facebook: user?.social_facebook || '',
    social_threads: user?.social_threads || '',
    social_twitter: user?.social_twitter || '',
    social_github: user?.social_github || '',
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(user?.photo_path || null);
  
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: string }

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;
    if (name === 'password' || name === 'password_confirmation') {
      newValue = value.replace(/[^0-9]/g, '');
    }
    setFormData(prev => ({ ...prev, [name]: newValue }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    const submissionData = new FormData();
    submissionData.append('name', formData.name);
    submissionData.append('email', formData.email);
    submissionData.append('phone', formData.phone || '');
    submissionData.append('address', formData.address || '');
    submissionData.append('social_instagram', formData.social_instagram || '');
    submissionData.append('social_facebook', formData.social_facebook || '');
    submissionData.append('social_threads', formData.social_threads || '');
    submissionData.append('social_twitter', formData.social_twitter || '');
    submissionData.append('social_github', formData.social_github || '');
    
    if (user?.status !== 'alumni' && user?.role === 'anggota') {
      submissionData.append('ipk_terakhir', formData.ipk_terakhir);
    }
    
    if (formData.password) {
      submissionData.append('password', formData.password);
      submissionData.append('password_confirmation', formData.password_confirmation);
    }

    if (photoFile) {
      submissionData.append('photo', photoFile);
    }

    try {
      const response = await api.post('/profile', submissionData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Update global user context state
      dispatch({ type: 'SET_USER', payload: response.data.data });
      setStatusMessage({ type: 'success', text: response.data.message });
      playSuccessSound(); // Play audio feedback
      
      // Clear password fields
      setFormData(prev => ({ ...prev, password: '', password_confirmation: '' }));
      setPhotoFile(null);
    } catch (error) {
      console.error(error);
      const errors = error.response?.data?.errors;
      let errorText = error.response?.data?.message || 'Gagal memperbarui profil.';
      if (errors) {
        // Collect first error for each field
        errorText = Object.values(errors).map(arr => arr[0]).join(' ');
      }
      setStatusMessage({ type: 'error', text: errorText });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pt-2 font-poppins text-dark-text animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-forest-green to-sage-green p-8 rounded-3xl shadow-lg shadow-forest-green/10 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute left-1/3 bottom-0 w-24 h-24 bg-white/5 rounded-full blur-xl pointer-events-none"></div>
        <div className="space-y-1 z-10">
          <h2 className="text-2xl sm:text-3xl font-montserrat font-bold tracking-tight">Profil Saya</h2>
          <p className="text-white/85 text-xs font-medium">
            Perbarui informasi profil dan PIN akun Teknik Logistik Anda.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-3 animate-fade-in ${
          statusMessage.type === 'success' 
            ? 'bg-mint-green/20 text-forest-green border-sage-green/30' 
            : 'bg-soft-red/10 text-soft-red border-soft-red/20'
        }`}>
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Profile Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Avatar Panel */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-soft flex flex-col items-center justify-center text-center">
          <div className="relative mb-4 group cursor-pointer">
            {photoPreview ? (
              <img 
                src={photoPreview} 
                alt="Avatar" 
                className="w-36 h-36 rounded-full object-cover border-4 border-mint-green shadow-md"
              />
            ) : (
              <div className="w-36 h-36 rounded-full bg-mint-green/30 text-forest-green font-extrabold flex items-center justify-center border-4 border-white text-5xl shadow-md">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            )}
            <label className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <span>Ubah Foto</span>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange} 
                className="hidden" 
              />
            </label>
          </div>
          
          <h3 className="font-montserrat font-bold text-lg text-forest-green">{user?.name}</h3>
          <p className="text-xs font-mono text-gray-400 mt-0.5">{user?.nim}</p>
          <span className="mt-2.5 inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-mint-green/20 text-forest-green border border-mint-green/10">
            {user?.role}
          </span>
          <p className="text-[11px] text-gray-400 mt-4 leading-relaxed max-w-[200px]">
            Format gambar JPG, PNG, atau GIF. Ukuran file maksimum adalah 2MB.
          </p>
        </div>

        {/* Right Side: Form Panel */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-soft">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Read-Only Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">NIM (Nomor Induk Mahasiswa)</label>
                <input 
                  type="text" 
                  value={user?.nim || ''} 
                  disabled 
                  className="w-full px-4 py-2.5 bg-light-gray/40 border border-gray-100 text-gray-400 rounded-xl text-sm font-mono cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Angkatan</label>
                <input 
                  type="text" 
                  value={user?.angkatan || ''} 
                  disabled 
                  className="w-full px-4 py-2.5 bg-light-gray/40 border border-gray-100 text-gray-400 rounded-xl text-sm font-mono cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Program Studi</label>
                <input 
                  type="text" 
                  value={user?.program_studi || 'Teknik Logistik'} 
                  disabled 
                  className="w-full px-4 py-2.5 bg-light-gray/40 border border-gray-100 text-gray-400 rounded-xl text-sm cursor-not-allowed"
                />
              </div>
              {user?.status === 'alumni' && (
                <>
                  <div>
                    <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">IPK Kelulusan</label>
                    <input 
                      type="text" 
                      value={user?.ipk_lulus ? Number(user.ipk_lulus).toFixed(2) : '—'} 
                      disabled 
                      className="w-full px-4 py-2.5 bg-blue-50/10 border border-blue-100 text-blue-600 font-bold rounded-xl text-sm font-mono cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Predikat Kelulusan</label>
                    <input 
                      type="text" 
                      value={user?.predikat_kelulusan || '—'} 
                      disabled 
                      className="w-full px-4 py-2.5 bg-purple-50/10 border border-purple-100 text-purple-600 font-bold rounded-xl text-sm cursor-not-allowed"
                    />
                  </div>
                  {user?.keterangan_alumni && (
                    <div className="sm:col-span-2">
                      <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Keterangan Alumni</label>
                      <div className="w-full px-4 py-2.5 bg-amber-50/30 border border-amber-100 text-amber-700 font-medium rounded-xl text-sm leading-relaxed">
                        {user.keterangan_alumni}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <hr className="border-gray-100 my-2" />

            {/* Editable Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {user?.role === 'anggota' && user?.status !== 'alumni' && (
                <div className="sm:col-span-2">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">IPK Terakhir</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0.00"
                    max="4.00"
                    name="ipk_terakhir"
                    value={formData.ipk_terakhir}
                    onChange={handleChange}
                    placeholder="Masukkan IPK Terakhir (contoh: 3.75)"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
              )}
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Nama Lengkap</label>
                <input 
                  type="text" 
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Email</label>
                <input 
                  type="email" 
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Nomor Telepon</label>
                <input 
                  type="text" 
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Contoh: 08123456789"
                  className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Alamat Rumah</label>
                <input 
                  type="text" 
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Alamat lengkap tempat tinggal"
                  className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                />
              </div>
            </div>

            <hr className="border-gray-100 my-2" />

            {/* Social Media Fields */}
            <div>
              <h4 className="text-xs font-montserrat font-bold text-forest-green mb-3 uppercase tracking-wide">Media Sosial</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Instagram (Link/Username)</label>
                  <input 
                    type="text" 
                    name="social_instagram"
                    value={formData.social_instagram}
                    onChange={handleChange}
                    placeholder="https://instagram.com/username"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Facebook (Link)</label>
                  <input 
                    type="text" 
                    name="social_facebook"
                    value={formData.social_facebook}
                    onChange={handleChange}
                    placeholder="https://facebook.com/username"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Threads (Link)</label>
                  <input 
                    type="text" 
                    name="social_threads"
                    value={formData.social_threads}
                    onChange={handleChange}
                    placeholder="https://threads.net/@username"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Twitter/X (Link)</label>
                  <input 
                    type="text" 
                    name="social_twitter"
                    value={formData.social_twitter}
                    onChange={handleChange}
                    placeholder="https://twitter.com/username"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">GitHub (Link)</label>
                  <input 
                    type="text" 
                    name="social_github"
                    value={formData.social_github}
                    onChange={handleChange}
                    placeholder="https://github.com/username"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            <hr className="border-gray-100 my-2" />

            {/* Change Password Fields */}
            <div>
              <h4 className="text-xs font-montserrat font-bold text-forest-green mb-3 uppercase tracking-wide">Ubah PIN (Kosongkan jika tidak diganti)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">PIN Baru</label>
                  <input 
                    type="password" 
                    name="password"
                    maxLength={6}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="6 Digit Angka"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                    inputMode="numeric"
                    pattern="[0-9]*"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Konfirmasi PIN</label>
                  <input 
                    type="password" 
                    name="password_confirmation"
                    maxLength={6}
                    value={formData.password_confirmation}
                    onChange={handleChange}
                    placeholder="Ulangi PIN Baru"
                    className="w-full px-4 py-2.5 bg-light-gray/20 border border-gray-200 focus:border-sage-green focus:ring-2 focus:ring-mint-green/20 rounded-xl text-sm outline-none transition-all"
                    inputMode="numeric"
                    pattern="[0-9]*"
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2 flex justify-end">
              <button 
                type="submit" 
                disabled={loading}
                className="px-5 py-2.5 bg-sage-green hover:bg-forest-green text-white font-bold text-xs rounded-xl shadow-md hover:scale-[1.02] transition-all duration-200 cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {loading && (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                )}
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
