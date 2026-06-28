import React, { useState, useEffect } from 'react';
import useAuth from '../../hooks/useAuth';
import api from '../../api/axios';
import { playSuccessSound } from '../../utils/sound';

export default function AdminDashboard() {
  const { user } = useAuth();
  const isLecturer = user?.role === 'dosen';
  const isStaffOrAdmin = user?.role === 'admin' || user?.role === 'pengurus';

  const [stats, setStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    pendingMembers: 0,
    inactiveMembers: 0,
    newAspirations: 0,
    pendingLetters: 0,
    pendingDocs: 0,
    totalDocs: 0,
    totalNews: 0,
    totalPortfolios: 0,
  });

  const [pendingList, setPendingList] = useState([]);
  const [pendingLettersList, setPendingLettersList] = useState([]);
  const [pendingDocsList, setPendingDocsList] = useState([]);

  const [activeTab, setActiveTab] = useState('members'); // 'members', 'documents', 'letters'
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState(null); // Member action ID
  const [actionDocId, setActionDocId] = useState(null); // Reference action ID
  const [alertMsg, setAlertMsg] = useState(null);

  // Search filters
  const [memberSearch, setMemberSearch] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [letterSearch, setLetterSearch] = useState('');

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const promises: Promise<any>[] = [];

      // 1. Letters: always fetch (returns pending letters based on role filter)
      promises.push(
        api.get('/admin/surat', {
          params: { status: isLecturer ? 'menunggu_dosen' : 'menunggu' },
        })
      );

      // 2. Admin & Staff metrics
      if (isStaffOrAdmin) {
        promises.push(api.get('/admin/members'));
        promises.push(api.get('/aspirations'));
        promises.push(api.get('/admin/documents'));
        promises.push(api.get('/news?limit=100'));
        promises.push(api.get('/admin/portfolio'));
      }

      const results = await Promise.all(promises);

      const lettersRes = results[0];
      const membersRes = isStaffOrAdmin ? results[1] : null;
      const aspRes = isStaffOrAdmin ? results[2] : null;
      const docsRes = isStaffOrAdmin ? results[3] : null;
      const newsRes = isStaffOrAdmin ? results[4] : null;
      const portfolioRes = isStaffOrAdmin ? results[5] : null;

      const lettersList = lettersRes?.data?.data || [];
      const pendingLetters = lettersList.length;

      if (isStaffOrAdmin) {
        const membersList = membersRes?.data?.data || [];
        const aspirationsList = aspRes?.data?.data || [];
        const docsList = docsRes?.data?.data || [];
        const newsList = newsRes?.data?.data || [];
        const portfolioList = portfolioRes?.data?.data || [];

        const totalMem = membersList.length;
        const pendingMem = membersList.filter((m: any) => m.status === 'pending').length;
        const activeMem = membersList.filter((m: any) => m.status === 'aktif').length;
        const inactiveMem = membersList.filter((m: any) => m.status === 'nonaktif').length;

        const newAsp = aspirationsList.filter((a: any) => a.status === 'diterima').length;
        const pendingDocs = docsList.filter((d: any) => d.status === 'pending').length;

        setStats({
          totalMembers: totalMem,
          activeMembers: activeMem,
          pendingMembers: pendingMem,
          inactiveMembers: inactiveMem,
          newAspirations: newAsp,
          pendingLetters,
          pendingDocs,
          totalDocs: docsList.length,
          totalNews: newsList.length,
          totalPortfolios: portfolioList.length,
        });

        setPendingList(membersList.filter((m: any) => m.status === 'pending'));
        setPendingDocsList(docsList.filter((d: any) => d.status === 'pending'));
      } else {
        // Lecturer specific
        setStats({
          totalMembers: 0,
          activeMembers: 0,
          pendingMembers: 0,
          inactiveMembers: 0,
          newAspirations: 0,
          pendingLetters,
          pendingDocs: 0,
          totalDocs: 0,
          totalNews: 0,
          totalPortfolios: 0,
        });
      }

      setPendingLettersList(lettersList);
    } catch (error) {
      console.error('Error fetching admin dashboard statistics:', error);
      setAlertMsg({ type: 'error', text: 'Gagal memuat beberapa data dasbor.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Member Approvals
  const handleApprove = async (id: number, name: string) => {
    setActionId(id);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/members/${id}/status`, { status: 'aktif' });
      setAlertMsg({ type: 'success', text: response.data.message });
      playSuccessSound();
      fetchDashboardData();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menyetujui pendaftaran.' });
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id: number, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menolak pendaftaran ${name}?`)) return;
    setActionId(id);
    setAlertMsg(null);
    try {
      await api.patch(`/admin/members/${id}/status`, { status: 'nonaktif' });
      setAlertMsg({ type: 'success', text: `Pendaftaran ${name} berhasil ditolak (status dinonaktifkan).` });
      playSuccessSound();
      fetchDashboardData();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menolak pendaftaran.' });
    } finally {
      setActionId(null);
    }
  };

  // Reference/Documents Approvals
  const handleApproveDoc = async (id: number, title: string) => {
    setActionDocId(id);
    setAlertMsg(null);
    try {
      const response = await api.patch(`/admin/documents/${id}/status`, { status: 'disetujui' });
      setAlertMsg({ type: 'success', text: `Dokumen "${title}" berhasil disetujui.` });
      playSuccessSound();
      fetchDashboardData();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menyetujui dokumen referensi.' });
    } finally {
      setActionDocId(null);
    }
  };

  const handleRejectDoc = async (id: number, title: string) => {
    if (!confirm(`Apakah Anda yakin ingin menolak dokumen "${title}"?`)) return;
    setActionDocId(id);
    setAlertMsg(null);
    try {
      await api.patch(`/admin/documents/${id}/status`, { status: 'ditolak' });
      setAlertMsg({ type: 'success', text: `Dokumen "${title}" berhasil ditolak.` });
      playSuccessSound();
      fetchDashboardData();
      setTimeout(() => setAlertMsg(null), 5000);
    } catch (error) {
      console.error(error);
      setAlertMsg({ type: 'error', text: 'Gagal menolak dokumen referensi.' });
    } finally {
      setActionDocId(null);
    }
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 11) return 'Selamat Pagi';
    if (hours < 15) return 'Selamat Siang';
    if (hours < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  };

  const todayLabel = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calculate Metrix percentages
  const activeShare = stats.totalMembers
    ? Math.round((stats.activeMembers / stats.totalMembers) * 100)
    : 0;
  const docVerifyShare = stats.totalDocs
    ? Math.round(((stats.totalDocs - stats.pendingDocs) / stats.totalDocs) * 100)
    : 0;

  // Tabs definitions
  const tabs = [
    { id: 'members', label: 'Aktivasi Anggota', count: pendingList.length, icon: 'bi-person-plus-fill' },
    { id: 'documents', label: 'Verifikasi Referensi', count: pendingDocsList.length, icon: 'bi-bookmark-star-fill' },
    { id: 'letters', label: 'Permohonan Surat', count: pendingLettersList.length, icon: 'bi-file-earmark-check-fill' },
  ];

  // Quick action navigation based on role
  const getQuickActions = () => {
    if (isStaffOrAdmin) {
      return [
        { label: 'Kelola Permohonan Surat', path: '/admin/surat', icon: 'bi-file-earmark-check-fill' },
        { label: 'Verifikasi Anggota', path: '/admin/members', icon: 'bi-shield-fill-check', onlyAdmin: true },
        { label: 'Verifikasi Referensi Digital', path: '/admin/references', icon: 'bi-bookmark-star-fill' },
        { label: 'Kelola Berita & Informasi', path: '/admin/news', icon: 'bi-newspaper' },
        { label: 'Kelola Portofolio Karya', path: '/admin/portfolio', icon: 'bi-collection-fill' },
        { label: 'Pengaturan Profil & Banner', path: '/admin/about', icon: 'bi-info-circle-fill' },
        { label: 'Kelola Template Surat', path: '/admin/jenis-surat', icon: 'bi-file-earmark-medical-fill' },
      ];
    } else {
      return [
        { label: 'Permohonan Surat Masuk', path: '/admin/surat', icon: 'bi-file-earmark-check-fill' },
        { label: 'Edit Profil Saya', path: '/profile', icon: 'bi-person-fill-gear' },
        { label: 'Direktori Anggota', path: '/members', icon: 'bi-people-fill' },
      ];
    }
  };

  // Filters logic
  const filteredMembers = pendingList.filter(
    (m: any) =>
      m.name?.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.nim?.includes(memberSearch)
  );

  const filteredDocs = pendingDocsList.filter(
    (d: any) =>
      d.title?.toLowerCase().includes(docSearch.toLowerCase()) ||
      d.author?.toLowerCase().includes(docSearch.toLowerCase())
  );

  const filteredLetters = pendingLettersList.filter(
    (l: any) =>
      l.user?.name?.toLowerCase().includes(letterSearch.toLowerCase()) ||
      l.jenisSurat?.namaSurat?.toLowerCase().includes(letterSearch.toLowerCase()) ||
      l.user?.nim?.includes(letterSearch)
  );

  return (
    <div className="space-y-6 pt-2 font-poppins text-[var(--theme-text)] animate-fade-in pb-10">
      {/* Premium Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-forest-green to-sage-green p-6 text-white shadow-soft md:p-8">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 h-80 w-80 rounded-full bg-mint-green/10 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-60 w-60 rounded-full bg-white/5 blur-2xl"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-250 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Panel Kontrol {isLecturer ? 'Dosen' : 'Administrasi'}
            </div>
            <h1 className="mt-3 text-2xl font-bold font-montserrat tracking-tight md:text-3xl">
              {getGreeting()}, {user?.name}
            </h1>
            <p className="mt-2 text-sm text-cream/80 max-w-2xl font-light leading-relaxed">
              Selamat datang di pusat kendali Teknik Logistik. Kelola akun, verifikasi unggahan, dan tanda tangani dokumen mahasiswa dari dasbor terpadu.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs font-mono text-emerald-350">
              <i className="bi bi-calendar3"></i>
              <span>{todayLabel}</span>
            </div>
          </div>
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="self-start md:self-center inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-xs font-bold text-forest-green shadow-md transition-all hover:scale-105 active:scale-95 disabled:opacity-70 cursor-pointer"
          >
            <i className={`bi bi-arrow-clockwise ${loading ? 'animate-spin' : ''}`}></i>
            <span>Segarkan Dasbor</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {alertMsg && (
        <div
          className={`rounded-2xl border p-4 text-sm font-semibold flex items-center gap-3 animate-fade-in ${
            alertMsg.type === 'success'
              ? 'bg-mint-green/10 text-forest-green dark:text-emerald-400 border-mint-green/20'
              : 'bg-soft-red/10 text-soft-red border-soft-red/20'
          }`}
        >
          <i className={`bi ${alertMsg.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'}`}></i>
          <span>{alertMsg.text}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isStaffOrAdmin ? (
          <>
            {/* Card 1: Members */}
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1 duration-300">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-text-soft)] font-semibold">Anggota Aktif</p>
                  <p className="text-3xl font-bold font-montserrat text-forest-green dark:text-[var(--theme-accent-strong)] mt-2">
                    {stats.activeMembers}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-forest-green/5 text-forest-green dark:bg-[var(--theme-accent-soft)] dark:text-[var(--theme-accent)]">
                  <i className="bi bi-people-fill text-lg"></i>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-[var(--theme-text-muted)] border-t border-slate-100 dark:border-[var(--theme-border)] pt-3">
                <span>Total: {stats.totalMembers}</span>
                <span className="font-semibold text-amber-500 bg-amber-50 dark:bg-amber-950/20 px-2 py-0.5 rounded-lg">
                  {stats.pendingMembers} pending
                </span>
              </div>
            </div>

            {/* Card 2: Letters */}
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1 duration-300">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-text-soft)] font-semibold">Surat Pending</p>
                  <p className="text-3xl font-bold font-montserrat text-amber-500 mt-2">
                    {stats.pendingLetters}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-950/25">
                  <i className="bi bi-file-earmark-check-fill text-lg"></i>
                </div>
              </div>
              <div className="mt-4 text-xs text-[var(--theme-text-muted)] border-t border-slate-100 dark:border-[var(--theme-border)] pt-3">
                <span className="font-semibold text-amber-500">
                  <i className="bi bi-clock-history mr-1"></i> Menunggu persetujuan
                </span>
              </div>
            </div>

            {/* Card 3: Digital References */}
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1 duration-300">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-text-soft)] font-semibold">Referensi Pending</p>
                  <p className="text-3xl font-bold font-montserrat text-sage-green dark:text-[var(--theme-accent)] mt-2">
                    {stats.pendingDocs}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-sage-green/5 text-sage-green dark:bg-[var(--theme-accent-soft)]">
                  <i className="bi bi-bookmark-star-fill text-lg"></i>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-[var(--theme-text-muted)] border-t border-slate-100 dark:border-[var(--theme-border)] pt-3">
                <span>Total Unggahan: {stats.totalDocs}</span>
                <span className="font-semibold text-sage-green">
                  {docVerifyShare}% terverifikasi
                </span>
              </div>
            </div>

            {/* Card 4: Aspirations */}
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft transition-all hover:-translate-y-1 duration-300">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-text-soft)] font-semibold">Aspirasi Baru</p>
                  <p className="text-3xl font-bold font-montserrat text-rose-500 mt-2">
                    {stats.newAspirations}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-950/20">
                  <i className="bi bi-chat-left-heart-fill text-lg"></i>
                </div>
              </div>
              <div className="mt-4 text-xs text-[var(--theme-text-muted)] border-t border-slate-100 dark:border-[var(--theme-border)] pt-3">
                <span className="font-medium">Perlu tindak lanjut dari Prodi</span>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Lecturer KPI Layout (2 columns wide) */}
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft sm:col-span-2">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-text-soft)] font-semibold">Surat Menunggu Tanda Tangan</p>
                  <p className="text-4xl font-bold font-montserrat text-amber-500 mt-2">{stats.pendingLetters}</p>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1.5">Permohonan surat mahasiswa yang ditujukan untuk Anda.</p>
                </div>
                <div className="p-4 rounded-3xl bg-amber-50 text-amber-500 dark:bg-amber-950/25">
                  <i className="bi bi-file-earmark-check-fill text-2xl"></i>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft sm:col-span-2">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--theme-text-soft)] font-semibold">Identitas Akademis</p>
                  <p className="text-2xl font-bold font-montserrat text-forest-green dark:text-[var(--theme-accent-strong)] mt-2">{user?.nim || '-'}</p>
                  <p className="text-xs text-[var(--theme-text-muted)] mt-1.5">NIDN / NIP Anda yang aktif dan terdaftar.</p>
                </div>
                <div className="p-4 rounded-3xl bg-forest-green/5 text-forest-green dark:bg-[var(--theme-accent-soft)] dark:text-[var(--theme-accent)]">
                  <i className="bi bi-person-badge-fill text-2xl"></i>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Main Grid Content */}
      <div className="grid gap-6 xl:grid-cols-3">
        {/* Left Column (2/3 Width) - Tactic Task Center */}
        <div className="xl:col-span-2 space-y-6">
          {isStaffOrAdmin ? (
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft animate-scale-in">
              <div className="mb-4">
                <h2 className="text-lg font-bold font-montserrat text-forest-green dark:text-[var(--theme-accent-strong)]">
                  Pusat Tugas & Moderasi
                </h2>
                <p className="text-sm text-[var(--theme-text-muted)] mt-1">
                  Pilih tab di bawah untuk memproses permohonan anggota, dokumen referensi, atau surat aktif.
                </p>
              </div>

              {/* Tab Bar */}
              <div className="flex border-b border-slate-100 dark:border-[var(--theme-border)] mb-6 overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-5 py-3.5 border-b-2 font-montserrat text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      activeTab === tab.id
                        ? 'border-forest-green text-forest-green dark:border-[var(--theme-accent)] dark:text-[var(--theme-accent)]'
                        : 'border-transparent text-[var(--theme-text-muted)] hover:text-[var(--theme-text)]'
                    }`}
                  >
                    <i className={`bi ${tab.icon}`}></i>
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-bold rounded-full transition-all ${
                          activeTab === tab.id
                            ? 'bg-forest-green text-white dark:bg-[var(--theme-accent)] dark:text-forest-green'
                            : 'bg-slate-100 dark:bg-slate-800 text-[var(--theme-text-muted)]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Tab Contents */}
              <div className="min-h-[300px]">
                {/* 1. Aktivasi Anggota */}
                {activeTab === 'members' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-150 dark:border-[var(--theme-border)] bg-[var(--theme-surface)]/20 px-3.5 py-2.5">
                      <i className="bi bi-search text-slate-400"></i>
                      <input
                        type="text"
                        placeholder="Cari berdasarkan nama atau NIM..."
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        className="w-full bg-transparent text-sm focus:outline-none border-none text-[var(--theme-text)] placeholder-slate-400"
                      />
                      {memberSearch && (
                        <button onClick={() => setMemberSearch('')} className="text-slate-400 hover:text-slate-600">
                          <i className="bi bi-x-circle-fill"></i>
                        </button>
                      )}
                    </div>

                    {loading ? (
                      <div className="p-12 text-center text-xs text-slate-400 animate-pulse">Memuat data pengajuan...</div>
                    ) : filteredMembers.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-slate-200 dark:border-[var(--theme-border)] p-12 text-center text-sm text-[var(--theme-text-muted)] bg-[var(--theme-surface)]/10">
                        <i className="bi bi-person-check text-4xl text-sage-green mb-4 block"></i>
                        Tidak ada pendaftar baru yang cocok dengan pencarian Anda.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[500px]">
                          <thead>
                            <tr className="border-b border-slate-100 dark:border-[var(--theme-border)] text-xs font-bold text-[var(--theme-text-soft)] uppercase tracking-wider">
                              <th className="pb-3 px-2">Nama Lengkap</th>
                              <th className="pb-3 px-2">NIM</th>
                              <th className="pb-3 px-2">Angkatan</th>
                              <th className="pb-3 px-2 text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[var(--theme-border)] text-sm">
                            {filteredMembers.map((member: any) => (
                              <tr key={member.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors">
                                <td className="py-4 px-2">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sage-green/10 text-sage-green font-bold text-sm">
                                      {member.name?.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <div className="font-semibold text-forest-green dark:text-[var(--theme-accent-strong)]">{member.name}</div>
                                      <div className="text-xs text-[var(--theme-text-soft)]">{member.email || 'Tidak ada email'}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-2 text-[var(--theme-text-muted)] font-mono">{member.nim}</td>
                                <td className="py-4 px-2 text-[var(--theme-text-muted)]">{member.angkatan || '-'}</td>
                                <td className="py-4 px-2 text-right">
                                  <div className="inline-flex gap-2">
                                    <button
                                      onClick={() => handleApprove(member.id, member.name)}
                                      disabled={actionId === member.id}
                                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest-green hover:bg-sage-green dark:bg-[var(--theme-accent)] dark:hover:bg-mint-green dark:text-forest-green px-3.5 py-2 text-[11px] font-bold text-white transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
                                    >
                                      <i className="bi bi-check-lg"></i> Setujui
                                    </button>
                                    <button
                                      onClick={() => handleReject(member.id, member.name)}
                                      disabled={actionId === member.id}
                                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-transparent hover:border-soft-red/40 hover:text-soft-red px-3.5 py-2 text-[11px] font-bold text-[var(--theme-text-muted)] transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                    >
                                      <i className="bi bi-x-lg"></i> Tolak
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Verifikasi Dokumen Referensi */}
                {activeTab === 'documents' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-150 dark:border-[var(--theme-border)] bg-[var(--theme-surface)]/20 px-3.5 py-2.5">
                      <i className="bi bi-search text-slate-400"></i>
                      <input
                        type="text"
                        placeholder="Cari berdasarkan judul atau penulis..."
                        value={docSearch}
                        onChange={(e) => setDocSearch(e.target.value)}
                        className="w-full bg-transparent text-sm focus:outline-none border-none text-[var(--theme-text)] placeholder-slate-400"
                      />
                      {docSearch && (
                        <button onClick={() => setDocSearch('')} className="text-slate-400 hover:text-slate-600">
                          <i className="bi bi-x-circle-fill"></i>
                        </button>
                      )}
                    </div>

                    {loading ? (
                      <div className="p-12 text-center text-xs text-slate-400 animate-pulse">Memuat data referensi...</div>
                    ) : filteredDocs.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-slate-200 dark:border-[var(--theme-border)] p-12 text-center text-sm text-[var(--theme-text-muted)] bg-[var(--theme-surface)]/10">
                        <i className="bi bi-journal-check text-4xl text-sage-green mb-4 block"></i>
                        Tidak ada dokumen referensi tertunda yang cocok dengan pencarian Anda.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[650px]">
                          <thead>
                            <tr className="border-b border-slate-100 dark:border-[var(--theme-border)] text-xs font-bold text-[var(--theme-text-soft)] uppercase tracking-wider">
                              <th className="pb-3 px-2">Judul Referensi</th>
                              <th className="pb-3 px-2">Penulis & Tahun</th>
                              <th className="pb-3 px-2">Pengunggah</th>
                              <th className="pb-3 px-2 text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[var(--theme-border)] text-sm">
                            {filteredDocs.map((doc: any) => (
                              <tr key={doc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors">
                                <td className="py-4 px-2 max-w-xs sm:max-w-sm">
                                  <div className="flex gap-2.5 items-start">
                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sage-green/10 text-sage-green text-xs font-bold">
                                      <i className={`bi ${doc.type === 'jurnal' ? 'bi-journal-text' : 'bi-book-fill'}`}></i>
                                    </div>
                                    <div>
                                      <div className="font-semibold text-forest-green dark:text-[var(--theme-accent-strong)] line-clamp-2">{doc.title}</div>
                                      <div className="mt-1 flex items-center gap-2">
                                        <span className="inline-flex items-center px-1.5 py-0.5 text-[9px] font-bold rounded bg-[var(--theme-accent-soft)] text-sage-green capitalize border border-sage-green/10">
                                          {doc.type}
                                        </span>
                                        {doc.file_path && (
                                          <a
                                            href={doc.file_path}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-[10px] text-forest-green dark:text-[var(--theme-accent)] hover:underline font-semibold"
                                          >
                                            <i className="bi bi-file-earmark-pdf"></i> Buka PDF
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-2">
                                  <div className="text-[var(--theme-text)] font-semibold text-xs">{doc.author || '-'}</div>
                                  <div className="text-[10px] text-[var(--theme-text-soft)] mt-0.5">Tahun: {doc.year || '-'}</div>
                                </td>
                                <td className="py-4 px-2">
                                  <div className="text-[var(--theme-text)] text-xs font-medium">{doc.u_name || 'Mahasiswa'}</div>
                                  <div className="text-[10px] text-[var(--theme-text-soft)] font-mono mt-0.5">{doc.u_nim || '-'}</div>
                                </td>
                                <td className="py-4 px-2 text-right">
                                  <div className="inline-flex gap-2">
                                    <button
                                      onClick={() => handleApproveDoc(doc.id, doc.title)}
                                      disabled={actionDocId === doc.id}
                                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest-green hover:bg-sage-green dark:bg-[var(--theme-accent)] dark:hover:bg-mint-green dark:text-forest-green px-3.5 py-2 text-[11px] font-bold text-white transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
                                    >
                                      <i className="bi bi-check-lg"></i> Setuju
                                    </button>
                                    <button
                                      onClick={() => handleRejectDoc(doc.id, doc.title)}
                                      disabled={actionDocId === doc.id}
                                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[var(--theme-border)] bg-transparent hover:border-soft-red/40 hover:text-soft-red px-3.5 py-2 text-[11px] font-bold text-[var(--theme-text-muted)] transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                                    >
                                      <i className="bi bi-x-lg"></i> Tolak
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. Permohonan Surat */}
                {activeTab === 'letters' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-150 dark:border-[var(--theme-border)] bg-[var(--theme-surface)]/20 px-3.5 py-2.5">
                      <i className="bi bi-search text-slate-400"></i>
                      <input
                        type="text"
                        placeholder="Cari berdasarkan pengaju atau nama surat..."
                        value={letterSearch}
                        onChange={(e) => setLetterSearch(e.target.value)}
                        className="w-full bg-transparent text-sm focus:outline-none border-none text-[var(--theme-text)] placeholder-slate-400"
                      />
                      {letterSearch && (
                        <button onClick={() => setLetterSearch('')} className="text-slate-400 hover:text-slate-600">
                          <i className="bi bi-x-circle-fill"></i>
                        </button>
                      )}
                    </div>

                    {loading ? (
                      <div className="p-12 text-center text-xs text-slate-400 animate-pulse">Memuat data permohonan...</div>
                    ) : filteredLetters.length === 0 ? (
                      <div className="rounded-3xl border border-dashed border-slate-200 dark:border-[var(--theme-border)] p-12 text-center text-sm text-[var(--theme-text-muted)] bg-[var(--theme-surface)]/10">
                        <i className="bi bi-file-earmark-check text-4xl text-sage-green mb-4 block"></i>
                        Tidak ada permohonan surat tertunda yang cocok dengan pencarian Anda.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[550px]">
                          <thead>
                            <tr className="border-b border-slate-100 dark:border-[var(--theme-border)] text-xs font-bold text-[var(--theme-text-soft)] uppercase tracking-wider">
                              <th className="pb-3 px-2">Pengaju</th>
                              <th className="pb-3 px-2">Jenis Surat</th>
                              <th className="pb-3 px-2">Tanggal Pengajuan</th>
                              <th className="pb-3 px-2 text-right">Tindakan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-[var(--theme-border)] text-sm">
                            {filteredLetters.map((sub: any) => (
                              <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors">
                                <td className="py-4 px-2">
                                  <div className="font-semibold text-forest-green dark:text-[var(--theme-accent-strong)]">{sub.user?.name || 'Mahasiswa'}</div>
                                  <div className="text-xs text-[var(--theme-text-soft)] font-mono">{sub.user?.nim || '-'}</div>
                                </td>
                                <td className="py-4 px-2">
                                  <div className="text-[var(--theme-text)] font-semibold text-xs">{sub.jenisSurat?.namaSurat}</div>
                                  <div className="text-[10px] text-[var(--theme-text-soft)] font-mono mt-0.5">{sub.jenisSurat?.kodeSurat}</div>
                                </td>
                                <td className="py-4 px-2 text-[var(--theme-text-muted)] text-xs">
                                  {new Date(sub.created_at).toLocaleDateString('id-ID', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                  })}
                                </td>
                                <td className="py-4 px-2 text-right">
                                  <a
                                    href="/admin/surat"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest-green hover:bg-sage-green dark:bg-[var(--theme-accent)] dark:hover:bg-mint-green dark:text-forest-green px-4 py-2 text-[11px] font-bold text-white transition-all shadow-sm active:scale-95 cursor-pointer"
                                  >
                                    <i className="bi bi-box-arrow-up-right"></i> Proses Surat
                                  </a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Lecturer: Direct view of pending letters (No Tabs) */
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft animate-scale-in">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold font-montserrat text-forest-green dark:text-[var(--theme-accent-strong)]">
                    Daftar Permohonan Surat Menunggu Tanda Tangan Anda
                  </h2>
                  <p className="text-sm text-[var(--theme-text-muted)] mt-1">
                    Kelola dan tandatangani surat yang diajukan mahasiswa secara digital.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--theme-border)] bg-[var(--theme-surface)] px-4 py-2 text-xs font-semibold text-[var(--theme-text)]">
                  <i className="bi bi-file-earmark-check-fill text-sage-green"></i>
                  {pendingLettersList.length} Menunggu
                </div>
              </div>

              {loading ? (
                <div className="p-12 text-center text-xs text-slate-400 animate-pulse">Memuat daftar surat...</div>
              ) : pendingLettersList.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-200 dark:border-[var(--theme-border)] p-12 text-center text-sm text-[var(--theme-text-muted)] bg-[var(--theme-surface)]/10">
                  <i className="bi bi-shield-check text-5xl text-sage-green mb-4 block"></i>
                  Tidak ada permohonan surat tertunda untuk Anda saat ini.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[500px]">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-[var(--theme-border)] text-xs font-bold text-[var(--theme-text-soft)] uppercase tracking-wider">
                        <th className="pb-3 px-2">Mahasiswa</th>
                        <th className="pb-3 px-2">Jenis Surat</th>
                        <th className="pb-3 px-2">Tanggal Pengajuan</th>
                        <th className="pb-3 px-2 text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[var(--theme-border)] text-sm">
                      {pendingLettersList.map((sub: any) => (
                        <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10 transition-colors">
                          <td className="py-4 px-2">
                            <div className="font-semibold text-forest-green dark:text-[var(--theme-accent-strong)]">{sub.user?.name || 'Mahasiswa'}</div>
                            <div className="text-xs text-[var(--theme-text-soft)] font-mono">{sub.user?.nim || '-'}</div>
                          </td>
                          <td className="py-4 px-2">
                            <div className="text-[var(--theme-text)] font-semibold text-xs">{sub.jenisSurat?.namaSurat}</div>
                            <div className="text-[10px] text-[var(--theme-text-soft)] font-mono mt-0.5">{sub.jenisSurat?.kodeSurat}</div>
                          </td>
                          <td className="py-4 px-2 text-[var(--theme-text-muted)] text-xs">
                            {new Date(sub.created_at).toLocaleDateString('id-ID', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </td>
                          <td className="py-4 px-2 text-right">
                            <a
                              href="/admin/surat"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-green hover:bg-sage-green dark:bg-[var(--theme-accent)] dark:hover:bg-mint-green dark:text-forest-green px-4 py-2 text-xs font-bold text-white transition-all shadow-sm active:scale-95 cursor-pointer"
                            >
                              <i className="bi bi-file-earmark-check-fill"></i> Review & Tandatangan
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column (1/3 Width) - Stats, Session & Quick Actions */}
        <div className="space-y-6">
          {/* User Session Profile Card */}
          <div className="rounded-3xl bg-gradient-to-br from-forest-green to-sage-green p-6 text-white shadow-soft relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-10 -mt-10 h-32 w-32 rounded-full bg-white/10 blur-xl"></div>
            <div className="absolute bottom-0 left-0 -ml-10 -mb-10 h-24 w-24 rounded-full bg-white/5 blur-lg"></div>

            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-cream/80 font-bold">
                <i className="bi bi-person-badge-fill"></i>
                <span>Sesi Pengguna</span>
              </div>
              <div className="flex items-center gap-4 py-2">
                <div className="bg-white/10 h-12 w-12 rounded-2xl flex items-center justify-center font-bold font-montserrat text-lg text-emerald-250 border border-white/10 shrink-0">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="text-xs text-cream/70 font-poppins">Nama Lengkap</p>
                  <p className="text-base font-bold font-montserrat leading-tight">{user?.name}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-white/10 p-3 border border-white/5">
                  <p className="font-semibold text-emerald-250">NIDN / NIM</p>
                  <p className="font-mono mt-0.5 truncate">{user?.nim}</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3 border border-white/5">
                  <p className="font-semibold text-emerald-250">Role Akses</p>
                  <p className="capitalize mt-0.5 font-semibold text-emerald-200">{user?.role}</p>
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 text-xs flex items-center justify-between border border-white/5">
                <span className="text-cream/80">Status Sesi</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-350 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Terhubung
                </span>
              </div>
            </div>
          </div>

          {/* Visual System Metrics (Admin & Staff Only) */}
          {isStaffOrAdmin && (
            <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft">
              <h3 className="text-base font-bold font-montserrat text-forest-green dark:text-[var(--theme-accent-strong)] mb-4">
                Statistik & Metrik Sistem
              </h3>
              <div className="space-y-5">
                {/* Activation Ratio */}
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/10 p-4 border border-slate-100 dark:border-[var(--theme-border)]/50">
                  <div className="flex items-center justify-between text-xs text-[var(--theme-text-muted)] mb-2.5">
                    <span className="font-medium">Rasio Aktivasi Anggota</span>
                    <span className="font-bold text-forest-green dark:text-[var(--theme-accent)]">{activeShare}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-forest-green dark:bg-[var(--theme-accent)] transition-all duration-500"
                      style={{ width: `${activeShare}%` }}
                    ></div>
                  </div>
                  <p className="text-[10px] text-[var(--theme-text-soft)] mt-2">
                    {stats.activeMembers} dari {stats.totalMembers} pendaftar aktif.
                  </p>
                </div>

                {/* References verification ratio */}
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/10 p-4 border border-slate-100 dark:border-[var(--theme-border)]/50">
                  <div className="flex items-center justify-between text-xs text-[var(--theme-text-muted)] mb-2.5">
                    <span className="font-medium">Persetujuan Dokumen Referensi</span>
                    <span className="font-bold text-sage-green dark:text-[var(--theme-accent)]">{docVerifyShare}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-sage-green dark:bg-[var(--theme-accent)] transition-all duration-500"
                      style={{ width: `${docVerifyShare}%` }}
                    ></div>
                  </div>
                  <p className="text-[10px] text-[var(--theme-text-soft)] mt-2">
                    {stats.totalDocs - stats.pendingDocs} dari {stats.totalDocs} dokumen disetujui.
                  </p>
                </div>

                {/* System content counts */}
                <div className="pt-2 border-t border-slate-100 dark:border-[var(--theme-border)]">
                  <p className="text-xs font-semibold text-[var(--theme-text-muted)] mb-3">Konten Terbit Portal</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-50 dark:bg-slate-800/10 p-3 rounded-2xl border border-slate-100 dark:border-[var(--theme-border)]/50 text-center">
                      <p className="text-[10px] uppercase font-semibold text-[var(--theme-text-soft)]">Berita</p>
                      <p className="text-lg font-bold text-forest-green dark:text-[var(--theme-accent-strong)] mt-0.5">{stats.totalNews}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/10 p-3 rounded-2xl border border-slate-100 dark:border-[var(--theme-border)]/50 text-center">
                      <p className="text-[10px] uppercase font-semibold text-[var(--theme-text-soft)]">Portofolio</p>
                      <p className="text-lg font-bold text-forest-green dark:text-[var(--theme-accent-strong)] mt-0.5">{stats.totalPortfolios}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions Panel */}
          <div className="bg-white dark:bg-[var(--theme-surface-raised)] border border-slate-100 dark:border-[var(--theme-border)] rounded-3xl p-6 shadow-soft">
            <h3 className="text-base font-bold font-montserrat text-forest-green dark:text-[var(--theme-accent-strong)] mb-4">
              Navigasi Cepat
            </h3>
            <div className="space-y-2">
              {getQuickActions().map((action, idx) => (
                <a
                  key={idx}
                  href={action.path}
                  className="flex items-center justify-between rounded-2xl border border-slate-150 dark:border-[var(--theme-border)] hover:border-forest-green dark:hover:border-[var(--theme-accent)] bg-cream/15 dark:bg-slate-800/5 px-4 py-3.5 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <i className={`bi ${action.icon} text-forest-green dark:text-[var(--theme-accent)] group-hover:scale-110 transition-transform`}></i>
                    <span className="text-xs font-semibold text-[var(--theme-text)]">{action.label}</span>
                  </div>
                  <i className="bi bi-chevron-right text-[10px] text-slate-400 group-hover:translate-x-1 transition-transform"></i>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
