import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import { runSeeders } from './seed.js';

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'tekniklogistik',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export async function query(sql, params) {
  const [results] = await pool.execute(sql, params);
  return results;
}

let initialized = false;

export async function ensureDbInit() {
  if (initialized) return;
  initialized = true;

  try {
    // 1. Create tables if they do not exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        nim VARCHAR(255) NOT NULL UNIQUE,
        angkatan INT NOT NULL,
        program_studi VARCHAR(255) NOT NULL DEFAULT 'Teknik Logistik',
        phone VARCHAR(255) NULL,
        address TEXT NULL,
        photo_path VARCHAR(255) NULL,
        role ENUM('anggota', 'pengurus', 'admin') NOT NULL DEFAULT 'anggota',
        status ENUM('pending', 'aktif', 'nonaktif') NOT NULL DEFAULT 'pending',
        joined_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Alter table to support Dosen registration role and nullable angkatan
    try {
      await pool.query("ALTER TABLE users MODIFY COLUMN angkatan INT NULL");
    } catch (e) {
      console.warn("⚠️ Modify column angkatan to NULL warning:", e.message || e);
    }
    try {
      await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('anggota', 'dosen', 'pengurus', 'admin') NOT NULL DEFAULT 'anggota'");
    } catch (e) {
      console.warn("⚠️ Modify column role ENUM warning:", e.message || e);
    }
    try {
      await pool.query("ALTER TABLE pengajuan_surat ADD COLUMN dosen_id INT NULL");
    } catch (e) {
      // Ignored if column already exists
    }
    try {
      await pool.query("ALTER TABLE pengajuan_surat ADD CONSTRAINT fk_pengajuan_surat_dosen FOREIGN KEY (dosen_id) REFERENCES users(id) ON DELETE SET NULL");
    } catch (e) {
      // Ignored if constraint already exists
    }

    try {
      await pool.query("ALTER TABLE users MODIFY COLUMN status ENUM('pending', 'aktif', 'nonaktif', 'alumni') NOT NULL DEFAULT 'pending'");
    } catch (e) {
      console.warn("⚠️ Modify column status ENUM warning:", e.message || e);
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN ipk_terakhir DECIMAL(3,2) NULL");
    } catch (e) {
      // Ignored if column already exists
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN ipk_lulus DECIMAL(3,2) NULL");
    } catch (e) {
      // Ignored if column already exists
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN predikat_kelulusan VARCHAR(255) NULL");
    } catch (e) {
      // Ignored if column already exists
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN keterangan_alumni TEXT NULL");
    } catch (e) {
      // Ignored if column already exists
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN social_instagram VARCHAR(255) NULL");
    } catch (e) {
      // Ignored
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN social_facebook VARCHAR(255) NULL");
    } catch (e) {
      // Ignored
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN social_threads VARCHAR(255) NULL");
    } catch (e) {
      // Ignored
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN social_twitter VARCHAR(255) NULL");
    } catch (e) {
      // Ignored
    }

    try {
      await pool.query("ALTER TABLE users ADD COLUMN social_github VARCHAR(255) NULL");
    } catch (e) {
      // Ignored
    }


    await pool.query(`
      CREATE TABLE IF NOT EXISTS inventory_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NULL,
        category VARCHAR(255) NOT NULL,
        total_stock INT NOT NULL DEFAULT 0,
        available_stock INT NOT NULL DEFAULT 0,
        status VARCHAR(50) NOT NULL DEFAULT 'available',
        image_path VARCHAR(255) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS aspirations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tracking_number VARCHAR(255) NOT NULL UNIQUE,
        subject VARCHAR(255) NOT NULL,
        category ENUM('Akademik', 'Fasilitas', 'Kegiatan', 'Lainnya') NOT NULL,
        description TEXT NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'diterima',
        response_text TEXT NULL,
        responded_by INT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (responded_by) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        inventory_item_id INT NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        approved_by INT NULL,
        notes TEXT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE,
        FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS news (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        content TEXT NOT NULL,
        image_path VARCHAR(255) NULL,
        category VARCHAR(50) NOT NULL,
        published_at DATETIME NULL,
        author_id INT NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'draft',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        start_datetime DATETIME NOT NULL,
        end_datetime DATETIME NOT NULL,
        location VARCHAR(255) NOT NULL,
        poster_path VARCHAR(255) NULL,
        published TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS galleries (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        event_id INT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS gallery_images (
        id INT AUTO_INCREMENT PRIMARY KEY,
        gallery_id INT NOT NULL,
        image_path VARCHAR(255) NOT NULL,
        caption TEXT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (gallery_id) REFERENCES galleries(id) ON DELETE CASCADE
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS portfolio_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        type ENUM('project', 'research') NOT NULL DEFAULT 'project',
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        author VARCHAR(255) NULL,
        year INT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'published',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS portfolio_images (
        id INT AUTO_INCREMENT PRIMARY KEY,
        portfolio_item_id INT NOT NULL,
        image_path VARCHAR(500) NOT NULL,
        caption TEXT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (portfolio_item_id) REFERENCES portfolio_items(id) ON DELETE CASCADE
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS jenis_surat (
        id INT AUTO_INCREMENT PRIMARY KEY,
        kode_surat VARCHAR(255) NOT NULL UNIQUE,
        nama_surat VARCHAR(255) NOT NULL,
        deskripsi TEXT NULL,
        template_html TEXT NOT NULL,
        field_diperlukan TEXT NOT NULL,
        is_aktif TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS pengajuan_surat (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        jenis_surat_id INT NOT NULL,
        dosen_id INT NULL,
        nomor_surat VARCHAR(255) NULL UNIQUE,
        data_terisi TEXT NOT NULL,
        file_drive_url VARCHAR(255) NULL,
        catatan_admin TEXT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'menunggu',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (jenis_surat_id) REFERENCES jenis_surat(id) ON DELETE CASCADE,
        FOREIGN KEY (dosen_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(255) NOT NULL,
        year INT NOT NULL,
        type ENUM('jurnal', 'buku') NOT NULL,
        file_path VARCHAR(255) NOT NULL,
        status ENUM('pending', 'disetujui', 'ditolak') NOT NULL DEFAULT 'pending',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        \`key\` VARCHAR(255) PRIMARY KEY,
        \`value\` LONGTEXT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Seed default system settings if they don't exist
    const [settingRows] = await pool.query("SELECT COUNT(*) as count FROM system_settings WHERE `key` IN ('about_sejarah', 'about_visimisi', 'about_divisions', 'footer_partners', 'footer_contact', 'footer_socials', 'site_logo')");
    const settingsCount = settingRows[0]?.count ?? 0;
    
    const defaultStaff = [
      { 
        name: "Dr. Ir. Aldi Pratama, M.T.", 
        title: "Ketua Program Studi (Kaprodi)", 
        category: "Dosen", 
        s1: "Teknik Industri, Institut Teknologi Bandung (ITB)", 
        s2: "Teknik Logistik, Institut Teknologi Bandung (ITB)", 
        s3: "Rekayasa Rantai Pasok, Tokyo Institute of Technology", 
        pekerjaan: "Dosen & Konsultan Rantai Pasok Nasional", 
        deskripsi: "Ahli dalam pemodelan transportasi logistik dan optimasi rute distribusi komoditas pangan.", 
        photo_path: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400" 
      },
      { 
        name: "Siti Rahma, M.Sc.", 
        title: "Sekretaris Program Studi", 
        category: "Dosen", 
        s1: "Teknik Industri, Universitas Diponegoro", 
        s2: "Logistics & Operations Management, National Taiwan University (NTU)", 
        s3: "Delft University of Technology (Sedang Menempuh)", 
        pekerjaan: "Dosen & Peneliti Green Logistics", 
        deskripsi: "Fokus pada pengembangan rantai pasok hijau dan efisiensi energi pelabuhan.", 
        photo_path: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400" 
      },
      { 
        name: "Prof. Budi Santoso, Ph.D.", 
        title: "Guru Besar / Dosen Rantai Pasok", 
        category: "Dosen", 
        s1: "Teknik Mesin, Universitas Gadjah Mada", 
        s2: "Systems Engineering, Tokyo Institute of Technology", 
        s3: "Industrial Engineering & Logistics, Tokyo Institute of Technology", 
        pekerjaan: "Tenaga Ahli Kemenko Perekonomian & Ketua ALI", 
        deskripsi: "Pakar sistem logistik nasional dengan pengalaman riset industri global selama 20 tahun.", 
        photo_path: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400" 
      },
      { 
        name: "Dr. Ahmad Fauzi, M.T.", 
        title: "Dosen Logistik Ramah Lingkungan", 
        category: "Dosen", 
        s1: "Teknik Kimia, Universitas Gadjah Mada", 
        s2: "Teknik Lingkungan, Institut Teknologi Bandung (ITB)", 
        s3: "Rekayasa Lingkungan & Green Supply Chain, Kyoto University", 
        pekerjaan: "Penasihat Green Logistics Council Indonesia", 
        deskripsi: "Mengembangkan model rantai pasok karbon rendah untuk industri manufaktur.", 
        photo_path: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400" 
      },
      { 
        name: "Citra Amelia, M.Sc.", 
        title: "Dosen Manajemen Transportasi", 
        category: "Dosen", 
        s1: "Teknik Sipil, Institut Teknologi Sepuluh Nopember (ITS)", 
        s2: "Transport & Infrastructure, Delft University of Technology (TU Delft)", 
        s3: "", 
        pekerjaan: "Staf Ahli Kementerian Perhubungan RI", 
        deskripsi: "Spesialis perancangan infrastruktur multimoda dan sistem pergudangan maritim.", 
        photo_path: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400" 
      },
      { 
        name: "Rian Hidayat, A.Md.", 
        title: "Administrasi Akademik", 
        category: "Staf", 
        s1: "Administrasi Perkantoran, Universitas Diponegoro", 
        s2: "", 
        s3: "", 
        pekerjaan: "Staf Administrasi Sekretariat Prodi", 
        deskripsi: "Melayani administrasi surat-menyurat mahasiswa dan penjadwalan akademik prodi.", 
        photo_path: "" 
      },
      { 
        name: "Nabila Putri, S.E.", 
        title: "Keuangan & Sarana Prasarana", 
        category: "Staf", 
        s1: "Akuntansi, Universitas Negeri Semarang", 
        s2: "", 
        s3: "", 
        pekerjaan: "Bendahara Program Studi", 
        deskripsi: "Mengelola anggaran keuangan prodi serta sarana prasarana penunjang kegiatan perkuliahan.", 
        photo_path: "" 
      }
    ];

    if (settingsCount < 6) {
      const defaultSejarah = {
        heading: "Sejarah Program Studi",
        paragraphs: [
          "Program Studi Teknik Logistik didirikan untuk merespons kebutuhan mendesak industri nasional dan global akan tenaga ahli logistik yang andal, inovatif, serta sadar lingkungan.",
          "Sejak berdirinya, kami berkomitmen untuk tidak hanya menjadi wadah pengajaran teori perkuliahan, melainkan juga pusat penelitian terapan, pengembangan kepemimpinan, dan implementasi prinsip rekayasa rantai pasok berkelanjutan (*green logistics*).",
          "Kini, Teknik Logistik terus berkembang pesat, meluncurkan portal akademik mahasiswa digital, menjalin kemitraan strategis dengan korporasi logistik global, serta aktif berkontribusi kepada masyarakat demi mewujudkan visi logistik masa depan yang efisien."
        ],
        image_path: "/image/beranda.png",
        image_caption: "Dokumentasi Kegiatan Mahasiswa Teknik Logistik"
      };

      const defaultVisiMisi = {
        visi: "Menjadi Program Studi Teknik Logistik yang unggul secara nasional, berintegritas tinggi, terdepan dalam keilmuan rantai pasok, serta aktif berkontribusi dalam pembangunan logistik berkelanjutan.",
        misi: [
          {
            num: "01",
            title: "Pendidikan Sarjana Berkualitas Tinggi",
            desc: "Menyelenggarakan perkuliahan edukatif, kurikulum berbasis teknologi, dan praktik lapangan guna menghasilkan sarjana logistik yang kompeten dan siap kerja."
          },
          {
            num: "02",
            title: "Penelitian Inovatif Rantai Pasok",
            desc: "Melaksanakan penelitian terapan di bidang optimasi pergudangan, transportasi, rekayasa logistik berkelanjutan, serta komputasi rantai pasok."
          },
          {
            num: "03",
            title: "Sinergi Industri & Pengabdian",
            desc: "Membangun jejaring kerja sama dengan asosiasi logistik, korporasi nasional, alumni, serta BUMN dalam penyediaan program magang dan riset bersama."
          },
          {
            num: "04",
            title: "Implementasi Green Logistics",
            desc: "Penerapan konsep rantai pasok ramah lingkungan dalam pemecahan masalah riil masyarakat guna mengurangi jejak karbon sektor logistik."
          }
        ]
      };

      const defaultPartners = [
        {
          name: "Institut Teknologi Insan Cendekia Mandiri",
          logo_path: "/image/logo patner/iticm.png"
        },
        {
          name: "Asosiasi Logistik dan Forwarder Indonesia (ALFI)",
          logo_path: "/image/logo patner/alfiilfa.png"
        },
        {
          name: "Universitas Semen Gresik Indonesia",
          logo_path: "/image/logo patner/uisi.png"
        }
      ];

      const defaultContact = {
        address: "Gedung Teknik Logistik Lt. 2, Kampus Utama Politeknik Negeri",
        email: "info@tekniklogistik.org"
      };

      const defaultSocials = {
        instagram: "https://instagram.com/tekniklogistik",
        tiktok: "https://tiktok.com/@tekniklogistik",
        facebook: "https://facebook.com/tekniklogistik",
        whatsapp: "https://wa.me/628123456789"
      };

      await pool.query("INSERT IGNORE INTO system_settings (\`key\`, \`value\`) VALUES ('about_sejarah', ?), ('about_visimisi', ?), ('about_divisions', ?), ('footer_partners', ?), ('footer_contact', ?), ('footer_socials', ?)", [
        JSON.stringify(defaultSejarah),
        JSON.stringify(defaultVisiMisi),
        JSON.stringify(defaultStaff),
        JSON.stringify(defaultPartners),
        JSON.stringify(defaultContact),
        JSON.stringify(defaultSocials)
      ]);
      console.log('✅ Default profile and footer settings seeded successfully.');
    }

    // Force migration update to add lecturer details if missing or using old structure
    try {
      const [aboutDivRows] = await pool.query("SELECT `value` FROM system_settings WHERE `key` = 'about_divisions'");
      if (aboutDivRows && aboutDivRows.length > 0) {
        const valStr = aboutDivRows[0]?.value;
        // If it doesn't have "s1" (our new field) or has nested "roles" key (old structure), trigger migration
        if (valStr && (!valStr.includes('"s1"') || valStr.includes('"roles"'))) {
          console.log('🔄 Migrating about_divisions to new flat staff list format with detailed fields...');
          await pool.query("UPDATE system_settings SET `value` = ?, updated_at = NOW() WHERE `key` = 'about_divisions'", [
            JSON.stringify(defaultStaff)
          ]);
          console.log('✅ dynamic about_divisions successfully migrated to flat staff format.');
        }
      }
    } catch (migError) {
      console.warn('⚠️ Migration check skipped or failed:', migError.message || migError);
    }

    // Check if users table has any users
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM users');
    const count = rows[0]?.count ?? 0;

    if (count === 0) {
      console.log('🌱 Database is empty. Starting automatic database seeder...');
      await runSeeders(pool);
      console.log('✅ Database successfully seeded!');
    } else {
      // Force update the admin user requested by user
      const adminPasswordHash = await bcrypt.hash('000000', 12);
      await pool.query(
        `INSERT INTO users (id, name, email, password, nim, angkatan, program_studi, role, status, joined_at, created_at, updated_at) 
         VALUES (1, 'Hiu Kencana Widhi', 'admin@tekniklogistik.org', ?, '2212007', 2022, 'Teknik Logistik', 'admin', 'aktif', NOW(), NOW(), NOW())
         ON DUPLICATE KEY UPDATE 
         name = VALUES(name), email = VALUES(email), password = VALUES(password), 
         nim = VALUES(nim), angkatan = VALUES(angkatan), program_studi = VALUES(program_studi), 
         role = VALUES(role), status = VALUES(status), updated_at = NOW()`,
        [adminPasswordHash]
      );
      console.log('✅ Admin user configuration updated in database.');
    }
  } catch (error) {
    console.error('❌ Failed to initialize database seeding:', error);
  }
}

export default pool;
