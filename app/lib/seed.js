import bcrypt from 'bcrypt';

export async function runSeeders(pool) {
  const adminPasswordHash = await bcrypt.hash('000000', 12);

  // 1. Seed Users
  await pool.query(`
    INSERT INTO users (id, name, email, password, nim, angkatan, program_studi, phone, address, role, status, joined_at, created_at, updated_at)
    VALUES 
    (1, 'Hiu Kencana Widhi', 'admin@tekniklogistik.org', ?, '2212007', 2022, 'Teknik Logistik', '081234567000', 'Gedung Rektorat Lt. 1', 'admin', 'aktif', NOW(), NOW(), NOW())
    ON DUPLICATE KEY UPDATE id=id
  `, [adminPasswordHash]);

  // 2. Seed Inventory Items
  await pool.query(`
    INSERT INTO inventory_items (id, name, description, category, total_stock, available_stock, status, created_at, updated_at)
    VALUES 
    (1, 'Proyektor Epson EB-X05', 'Proyektor LCD dengan kecerahan 3300 lumens, resolusi XGA, cocok untuk presentasi rapat.', 'Elektronik', 3, 2, 'available', NOW(), NOW()),
    (2, 'Speaker Portable JBL PartyBox', 'Speaker aktif nirkabel dengan mikrofon, sangat berguna untuk acara luar ruangan / gathering.', 'Audio', 2, 2, 'available', NOW(), NOW()),
    (3, 'Kabel Roll 20 Meter', 'Kabel roll listrik panjang 20 meter dengan 4 lubang stopkontak.', 'Perlengkapan', 5, 5, 'available', NOW(), NOW()),
    (4, 'Laser Pointer Logitech R400', 'Presenter nirkabel dengan jangkauan 15 meter dan penunjuk laser merah.', 'Elektronik', 4, 4, 'available', NOW(), NOW())
    ON DUPLICATE KEY UPDATE id=id
  `);

  // 3. Seed Aspirations (Cleared for member security and consistency)


  // 5. Seed News (Cleared as requested by user)

  // 6. Seed Events
  const event1Date = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const event1EndDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000);
  const event2Date = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
  const event2EndDate = new Date(Date.now() + 16 * 24 * 60 * 60 * 1000);
  const event3Date = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const event3EndDate = new Date(Date.now() + 32 * 24 * 60 * 60 * 1000);

  await pool.query(`
    INSERT INTO events (id, title, description, start_datetime, end_datetime, location, poster_path, published, created_at, updated_at)
    VALUES 
    (1, 'Webinar Karir: Menjadi Supply Chain Analyst di Era Digital', 'Webinar interaktif bersama praktisi HR dan Direktur Logistik GoTo Group untuk membahas peluang karir, keahlian penting, serta sertifikasi profesional yang wajib dimiliki untuk sukses di bidang rantai pasok modern.', ?, ?, 'Zoom Meeting (Online)', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=60', 1, NOW(), NOW()),
    (2, 'Logistics Hackathon & Case Study HMTL 2026', 'Kompetisi memecahkan studi kasus optimasi logistik secara intensif selama 24 jam. Peserta dituntut merancang solusi rute, penempatan gudang, dan pengelolaan armada berkelanjutan.', ?, ?, 'Auditorium Utama Lantai 3', 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60', 1, NOW(), NOW()),
    (3, 'Latihan Dasar Kepemimpinan Organisasi (LDKO) HMTL', 'Kegiatan rutin kepemimpinan, kepengurusan, dan team building bagi seluruh mahasiswa aktif Teknik Logistik untuk menumbuhkan solidaritas serta melatih kemampuan kepemimpinan.', ?, ?, 'Camp Ground Sentul, Bogor', 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=800&auto=format&fit=crop&q=60', 1, NOW(), NOW())
    ON DUPLICATE KEY UPDATE id=id
  `, [event1Date, event1EndDate, event2Date, event2EndDate, event3Date, event3EndDate]);

  // 7. Seed Galleries (Cleared as requested by user)

  // 8. Seed Gallery Images (Cleared as requested by user)

  // 9. Seed Letter Templates (JenisSurat)
  const templateActiveHtml = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Surat Keterangan Aktif Anggota</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            font-size: 12pt;
            line-height: 1.6;
            margin: 2cm 2cm 2cm 2cm;
            color: #000;
        }
        .kop-surat {
            text-align: center;
            border-bottom: 3px double #123326;
            padding-bottom: 10px;
            margin-bottom: 25px;
        }
        .kop-logo {
            font-size: 20pt;
            font-weight: bold;
            color: #123326;
            letter-spacing: 1px;
            margin: 0;
        }
        .kop-logo-sub {
            font-size: 18pt;
            font-weight: bold;
            color: #123326;
            letter-spacing: 1px;
            margin-top: 3px;
        }
        .kop-sub {
            font-size: 10pt;
            color: #2D6A4F;
            margin: 5px 0 0 0;
            font-style: italic;
        }
        .kop-info {
            font-size: 8pt;
            color: #666;
            margin: 2px 0 0 0;
        }
        .judul-surat {
            text-align: center;
            font-weight: bold;
            font-size: 14pt;
            text-decoration: underline;
            text-transform: uppercase;
            margin-bottom: 5px;
        }
        .nomor-surat {
            text-align: center;
            font-size: 11pt;
            margin-bottom: 35px;
        }
        .paragraf-pembuka {
            text-align: justify;
            text-indent: 1cm;
            margin-bottom: 20px;
        }
        .data-table {
            width: 85%;
            margin: 0 auto 25px auto;
            border-collapse: collapse;
        }
        .data-table td {
            padding: 4px 8px;
            vertical-align: top;
        }
        .data-table td.label {
            width: 35%;
        }
        .data-table td.colon {
            width: 3%;
        }
        .data-table td.value {
            font-weight: bold;
        }
        .paragraf-isi {
            text-align: justify;
            text-indent: 1cm;
            margin-bottom: 30px;
        }
        .tanda-tangan-box {
            float: right;
            width: 50%;
            text-align: center;
            margin-top: 20px;
        }
        .ttd-tanggal {
            margin-bottom: 10px;
        }
        .ttd-jabatan {
            margin-bottom: 75px;
            font-weight: bold;
        }
        .ttd-nama {
            font-weight: bold;
            text-decoration: underline;
        }
        .ttd-nim {
            font-size: 10pt;
            color: #333;
        }
    </style>
</head>
<body>
    <div class="kop-surat">
        <div class="kop-logo">HIMPUNAN MAHASISWA TEKNIK LOGISTIK</div>
        <div class="kop-logo-sub">Teknik Logistik</div>
        <div class="kop-sub">Kabinet Kolaborasi Hijau Berkelanjutan</div>
        <div class="kop-info">Sekretariat: Gedung Kemahasiswaan Lt. 2, Kampus Utama Politeknik | Email: info@tekniklogistik.org</div>
    </div>

    <div class="judul-surat">SURAT KETERANGAN AKTIF ANGGOTA</div>
    <div class="nomor-surat">Nomor: {{nomor_surat}}</div>

    <div class="paragraf-pembuka">
        Yang bertanda tangan di bawah ini, Pengurus Himpunan Mahasiswa Teknik Logistik menerangkan dengan sebenarnya bahwa:
    </div>

    <table class="data-table">
        <tr>
            <td class="label">Nama Lengkap</td>
            <td class="colon">:</td>
            <td class="value">{{nama_lengkap}}</td>
        </tr>
        <tr>
            <td class="label">NIM</td>
            <td class="colon">:</td>
            <td class="value">{{nim}}</td>
        </tr>
        <tr>
            <td class="label">Program Studi</td>
            <td class="colon">:</td>
            <td class="value">{{program_studi}}</td>
        </tr>
        <tr>
            <td class="label">Angkatan</td>
            <td class="colon">:</td>
            <td class="value">20{{angkatan}}</td>
        </tr>
    </table>

    <div class="paragraf-isi">
        Mahasiswa tersebut di atas adalah benar merupakan anggota aktif Himpunan Mahasiswa Teknik Logistik periode kepengurusan saat ini. Surat keterangan ini diterbitkan guna keperluan pengajuan <strong>{{keperluan}}</strong> pada instansi/badan <strong>{{nama_instansi}}</strong>.
    </div>

    <div class="paragraf-isi" style="text-indent: 0cm; margin-bottom: 45px;">
        Demikian surat keterangan ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.
    </div>

    <div class="tanda-tangan-box">
        <div class="ttd-tanggal">Semarang, {{tanggal_surat}}</div>
        <div class="ttd-jabatan">Ketua Himpunan Mahasiswa Teknik Logistik</div>
        <div class="ttd-nama">Aldi Pratama</div>
        <div class="ttd-nim">NIM. 21090120140120</div>
    </div>
</body>
</html>`;

  const templateInternshipHtml = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Surat Pengantar Magang</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            font-size: 11pt;
            line-height: 1.5;
            margin: 2cm 2cm 2cm 2cm;
            color: #000;
        }
        .kop-surat {
            text-align: center;
            border-bottom: 3px double #123326;
            padding-bottom: 10px;
            margin-bottom: 25px;
        }
        .kop-logo {
            font-size: 18pt;
            font-weight: bold;
            color: #123326;
            letter-spacing: 1px;
            margin: 0;
        }
        .kop-logo-sub {
            font-size: 16pt;
            font-weight: bold;
            color: #123326;
            letter-spacing: 1px;
            margin-top: 2px;
        }
        .kop-sub {
            font-size: 9pt;
            color: #2D6A4F;
            margin: 5px 0 0 0;
            font-style: italic;
        }
        .kop-info {
            font-size: 8pt;
            color: #666;
            margin: 2px 0 0 0;
        }
        .meta-surat {
            margin-bottom: 20px;
        }
        .meta-row {
            margin-bottom: 3px;
        }
        .meta-label {
            display: inline-block;
            width: 80px;
        }
        .meta-colon {
            display: inline-block;
            width: 15px;
        }
        .alamat-tujuan {
            margin-top: 15px;
            margin-bottom: 25px;
            font-weight: bold;
        }
        .paragraf {
            text-align: justify;
            text-indent: 1cm;
            margin-bottom: 15px;
        }
        .data-table {
            width: 90%;
            margin: 15px auto;
            border-collapse: collapse;
        }
        .data-table td {
            padding: 5px 8px;
            vertical-align: top;
        }
        .data-table td.label {
            width: 30%;
        }
        .data-table td.colon {
            width: 3%;
        }
        .data-table td.value {
            font-weight: bold;
        }
        .tanda-tangan-box {
            float: right;
            width: 50%;
            text-align: center;
            margin-top: 30px;
        }
        .ttd-tanggal {
            margin-bottom: 5px;
        }
        .ttd-jabatan {
            margin-bottom: 80px;
            font-weight: bold;
        }
        .ttd-nama {
            font-weight: bold;
            text-decoration: underline;
        }
        .ttd-nim {
            font-size: 9pt;
        }
    </style>
</head>
<body>
    <div class="kop-surat">
        <div class="kop-logo">HIMPUNAN MAHASISWA TEKNIK LOGISTIK</div>
        <div class="kop-logo-sub">Teknik Logistik</div>
        <div class="kop-sub">Kabinet Kolaborasi Hijau Berkelanjutan</div>
        <div class="kop-info">Sekretariat: Gedung Kemahasiswaan Lt. 2, Kampus Utama Politeknik | Email: info@tekniklogistik.org</div>
    </div>

    <div class="meta-surat">
        <div class="meta-row"><span class="meta-label">Nomor</span><span class="meta-colon">:</span><span>{{nomor_surat}}</span></div>
        <div class="meta-row"><span class="meta-label">Lampiran</span><span class="meta-colon">:</span><span>-</span></div>
        <div class="meta-row"><span class="meta-label">Hal</span><span class="meta-colon">:</span><strong>Permohonan Pengantar Magang Mahasiswa</strong></div>
    </div>

    <div class="alamat-tujuan">
        Kepada Yth.<br>
        Pimpinan / HRD {{nama_perusahaan}}<br>
        di<br>
        {{alamat_perusahaan}}
    </div>

    <div class="paragraf" style="text-indent: 0cm;">
        Dengan hormat,
    </div>

    <div class="paragraf">
        Sehubungan dengan program peningkatan kompetensi praktis dan pengenalan dunia industri mahasiswa Program Studi Teknik Logistik, kami dari Himpunan Mahasiswa Teknik Logistik dengan ini bermaksud mengajukan permohonan pengantar pelaksanaan magang kerja mandiri untuk mahasiswa aktif kami:
    </div>

    <table class="data-table">
        <tr>
            <td class="label">Nama Lengkap</td>
            <td class="colon">:</td>
            <td class="value">{{nama_lengkap}}</td>
        </tr>
        <tr>
            <td class="label">NIM</td>
            <td class="colon">:</td>
            <td class="value">{{nim}}</td>
        </tr>
        <tr>
            <td class="label">Program Studi</td>
            <td class="colon">:</td>
            <td class="value">{{program_studi}}</td>
        </tr>
        <tr>
            <td class="label">Rencana Durasi</td>
            <td class="colon">:</td>
            <td>{{tanggal_mulai}} s.d. {{tanggal_selesai}}</td>
        </tr>
        <tr>
            <td class="label">Peminatan Posisi</td>
            <td class="colon">:</td>
            <td class="value" style="color: #2D6A4F;">{{posisi_magang}}</td>
        </tr>
    </table>

    <div class="paragraf">
        Besar harapan kami agar mahasiswa tersebut di atas diberikan kesempatan untuk belajar, magang, dan berkontribusi langsung pada departemen logistik/supply chain di instansi yang Bapak/Ibu pimpin. Kami berkomitmen bahwa mahasiswa bersangkutan akan mematuhi seluruh peraturan perusahaan dan menjaga nama baik himpunan maupun institusi pendidikan.
    </div>

    <div class="paragraf">
        Demikian surat pengantar ini kami sampaikan. Atas perhatian, bantuan, dan kerja samanya, kami ucapkan terima kasih yang sebesar-besarnya.
    </div>

    <div class="tanda-tangan-box">
        <div class="ttd-tanggal">Semarang, {{tanggal_surat}}</div>
        <div class="ttd-jabatan">Ketua Himpunan Mahasiswa Teknik Logistik</div>
        <div class="ttd-nama">Aldi Pratama</div>
        <div class="ttd-nim">NIM. 21090120140120</div>
    </div>
</body>
</html>`;

  const fieldsActive = JSON.stringify([
    { name: 'nama_lengkap', label: 'Nama Lengkap', type: 'text', required: true, default_user_field: 'name' },
    { name: 'nim', label: 'NIM (Nomor Induk Mahasiswa)', type: 'text', required: true, default_user_field: 'nim' },
    { name: 'angkatan', label: 'Angkatan', type: 'text', required: true, default_user_field: 'angkatan' },
    { name: 'program_studi', label: 'Program Studi', type: 'text', required: true, default_user_field: 'program_studi' },
    { name: 'keperluan', label: 'Keperluan Surat', type: 'text', required: true, placeholder: 'Contoh: Pengajuan Beasiswa PPA / Melamar Magang Mandiri' },
    { name: 'nama_instansi', label: 'Nama Instansi/Tujuan', type: 'text', required: true, placeholder: 'Contoh: Dinas Pendidikan dan Kebudayaan Provinsi' },
  ]);

  const fieldsInternship = JSON.stringify([
    { name: 'nama_lengkap', label: 'Nama Lengkap', type: 'text', required: true, default_user_field: 'name' },
    { name: 'nim', label: 'NIM', type: 'text', required: true, default_user_field: 'nim' },
    { name: 'program_studi', label: 'Program Studi', type: 'text', required: true, default_user_field: 'program_studi' },
    { name: 'nama_perusahaan', label: 'Nama Perusahaan/Instansi Penerima', type: 'text', required: true, placeholder: 'Contoh: PT Kereta Api Indonesia (Persero)' },
    { name: 'alamat_perusahaan', label: 'Alamat Lengkap Perusahaan', type: 'text', required: true, placeholder: 'Contoh: Jl. Perintis Kemerdekaan No. 1, Bandung' },
    { name: 'posisi_magang', label: 'Posisi Magang yang Diajukan', type: 'text', required: true, placeholder: 'Contoh: Staf Supply Chain & Warehouse Specialist' },
    { name: 'tanggal_mulai', label: 'Tanggal Mulai Magang', type: 'date', required: true },
    { name: 'tanggal_selesai', label: 'Tanggal Selesai Magang', type: 'date', required: true },
  ]);

  await pool.query(`
    INSERT INTO jenis_surat (id, kode_surat, nama_surat, deskripsi, template_html, field_diperlukan, is_aktif, created_at, updated_at)
    VALUES 
    (1, 'S-KET-AKTIF', 'Surat Keterangan Aktif Anggota', 'Surat resmi yang menerangkan bahwa mahasiswa terkait merupakan anggota aktif Himpunan Mahasiswa Teknik Logistik.', ?, ?, 1, NOW(), NOW()),
    (2, 'S-PENG-MAGANG', 'Surat Pengantar Magang', 'Surat pengantar resmi dari Teknik Logistik untuk pengajuan magang kerja mandiri mahasiswa ke perusahaan atau industri.', ?, ?, 1, NOW(), NOW())
    ON DUPLICATE KEY UPDATE id=id
  `, [templateActiveHtml, fieldsActive, templateInternshipHtml, fieldsInternship]);
}
