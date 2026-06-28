import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import dbPool, { ensureDbInit, query as dbQuery } from '../lib/db.js';
import { authenticate, authorize, signToken } from '../lib/auth.js';
import bcrypt from 'bcrypt';
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

const pool = dbPool as any;
const query = async (sql: string, params?: any[]): Promise<any> => {
  return (await dbQuery(sql, params)) as any;
};

// Helper for responses
const json = (data: any, status = 200) => Response.json(data, { status });
const err = (message: string, errors = {}, status = 400) => Response.json({ message, errors }, { status });

async function formatPortfolioRows(rows: any[]) {
  const formatted = [];
  for (const item of rows) {
    const images = await query(
      'SELECT * FROM portfolio_images WHERE portfolio_item_id = ? ORDER BY sort_order ASC, id ASC',
      [item.id]
    );
    formatted.push({
      id: item.id,
      type: item.type,
      title: item.title,
      description: item.description,
      author: item.author,
      year: item.year,
      status: item.status,
      images: images.map((img: any) => ({
        id: img.id,
        image_path: img.image_path,
        caption: img.caption
      })),
      created_at: item.created_at
    });
  }
  return formatted;
}

// Format user object matching Laravel/NestJS formatting
function formatUser(currentUser: any, targetUser: any) {
  const showSensitive = !!currentUser;

  return {
    id: targetUser.id,
    name: targetUser.name,
    nim: targetUser.nim,
    angkatan: targetUser.angkatan,
    program_studi: targetUser.program_studi || targetUser.programStudi,
    photo_path: targetUser.photo_path || targetUser.photoPath,
    role: targetUser.role,
    ...(showSensitive ? {
      email: targetUser.email,
      phone: targetUser.phone,
      address: targetUser.address,
      status: targetUser.status,
      ipk_terakhir: targetUser.ipk_terakhir,
      ipk_lulus: targetUser.ipk_lulus,
      predikat_kelulusan: targetUser.predikat_kelulusan,
      keterangan_alumni: targetUser.keterangan_alumni,
      social_instagram: targetUser.social_instagram,
      social_facebook: targetUser.social_facebook,
      social_threads: targetUser.social_threads,
      social_twitter: targetUser.social_twitter,
      social_github: targetUser.social_github,
      joined_at: targetUser.joined_at || targetUser.joinedAt ? (targetUser.joined_at || targetUser.joinedAt) : null,
      created_at: targetUser.created_at || targetUser.createdAt ? (targetUser.created_at || targetUser.createdAt) : null,
    } : {})
  };
}

// ----------------------------------------------------
// GET Request router
// ----------------------------------------------------
async function GET(request: Request, { params }: any) {
  await ensureDbInit();
  const routeParams = await params;
  const route = routeParams.route || [];
  const url = new URL(request.url);

  // Authenticate user for private routes
  const user = await authenticate(request);

  // 1. GET /user -> Self Profile
  if (route.length === 1 && route[0] === 'user') {
    if (!user) return err('Unauthorized', {}, 401);
    return json({ data: formatUser(user, user) });
  }

  // 2. GET /jenis-surat/active -> Active Templates list (Member)
  if (route.length === 2 && route[0] === 'jenis-surat' && route[1] === 'active') {
    if (!user) return err('Unauthorized', {}, 401);
    const rows = await query('SELECT * FROM jenis_surat WHERE is_aktif = 1 ORDER BY nama_surat ASC');
    return json({ status: 'success', data: rows });
  }

  // 3. GET /jenis-surat/:id -> Template details
  if (route.length === 2 && route[0] === 'jenis-surat') {
    if (!user) return err('Unauthorized', {}, 401);
    const id = parseInt(route[1], 10);
    const rows = await query('SELECT * FROM jenis_surat WHERE id = ?', [id]);
    if (rows.length === 0) return err('Template surat tidak ditemukan.', {}, 404);
    return json({ status: 'success', data: rows[0] });
  }

  // 4. GET /surat/my -> User's own submissions
  if (route.length === 2 && route[0] === 'surat' && route[1] === 'my') {
    if (!user) return err('Unauthorized', {}, 401);
    const rows = await query(
      `SELECT ps.*, js.kode_surat as jenis_surat_kode, js.nama_surat as jenis_surat_nama 
       FROM pengajuan_surat ps
       LEFT JOIN jenis_surat js ON ps.jenis_surat_id = js.id
       WHERE ps.user_id = ? 
       ORDER BY ps.created_at DESC`,
      [user.id]
    );

    // Map nested object matching TypeORM format
    const formatted = rows.map((r: any) => ({
      ...r,
      jenisSurat: { id: r.jenis_surat_id, kodeSurat: r.jenis_surat_kode, namaSurat: r.jenis_surat_nama }
    }));
    return json({ status: 'success', data: formatted });
  }

  // 5. GET /surat/:id/download -> Download Letter PDF (Puppeteer)
  if (route.length === 3 && route[0] === 'surat' && route[2] === 'download') {
    if (!user) return err('Unauthorized', {}, 401);
    const id = parseInt(route[1], 10);
    const submissions = await query(
      `SELECT ps.*, js.template_html, js.kode_surat 
       FROM pengajuan_surat ps 
       LEFT JOIN jenis_surat js ON ps.jenis_surat_id = js.id 
       WHERE ps.id = ?`,
      [id]
    );
    const sub = submissions[0];
    if (!sub) return err('Permohonan surat tidak ditemukan.', {}, 404);
    if (sub.user_id !== user.id && user.role !== 'admin' && user.role !== 'pengurus') {
      return err('Akses ditolak.', {}, 403);
    }
    if (!sub.nomor_surat) return err('Nomor surat belum diterbitkan.', {}, 400);

    const pdfBuffer = await generatePdfBuffer({
      templateHtml: sub.template_html,
      dataTerisi: JSON.parse(sub.data_terisi || '{}'),
      nomorSurat: sub.nomor_surat,
      updatedAt: sub.updated_at
    });

    const fileName = `surat-${sub.nomor_surat.replace(/[\/\\]/g, '-')}.pdf`;
    return new Response(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      }
    });
  }

  // 6. GET /surat/:id -> View Single Submission Details
  if (route.length === 2 && route[0] === 'surat') {
    if (!user) return err('Unauthorized', {}, 401);
    const id = parseInt(route[1], 10);
    const rows = await query(
      `SELECT ps.*, js.kode_surat as js_kode, js.nama_surat as js_nama, 
              u.name as u_name, u.nim as u_nim, u.role as u_role,
              d.name as d_name, d.nim as d_nim
       FROM pengajuan_surat ps
       LEFT JOIN jenis_surat js ON ps.jenis_surat_id = js.id
       LEFT JOIN users u ON ps.user_id = u.id
       LEFT JOIN users d ON ps.dosen_id = d.id
       WHERE ps.id = ?`,
      [id]
    );
    const row = rows[0];
    if (!row) return err('Permohonan surat tidak ditemukan.', {}, 404);
    
    const isOwner = row.user_id === user.id;
    const isStaff = user.role === 'pengurus' || user.role === 'admin';
    const isTargetLecturer = user.role === 'dosen' && row.dosen_id === user.id;
    
    if (!isOwner && !isStaff && !isTargetLecturer) {
      return err('Anda tidak memiliki hak akses untuk permohonan ini.', {}, 403);
    }

    const formatted = {
      ...row,
      jenisSurat: { id: row.jenis_surat_id, kodeSurat: row.js_kode, namaSurat: row.js_nama },
      user: { id: row.user_id, name: row.u_name, nim: row.u_nim, role: row.u_role },
      dosen: row.dosen_id ? { id: row.dosen_id, name: row.d_name, nim: row.d_nim } : null
    };
    return json({ status: 'success', data: formatted });
  }

  // 7. GET /members/search -> Public Directory search (debounced)
  if (route.length === 2 && route[0] === 'members' && route[1] === 'search') {
    if (!user) return err('Unauthorized', {}, 401);
    const keyword = url.searchParams.get('keyword') || '';
    const angkatanStr = url.searchParams.get('angkatan') || '';
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '12', 10);
    const offset = (page - 1) * limit;

    let sql = `SELECT * FROM users WHERE status IN ('aktif', 'alumni')`;
    const paramsList = [];

    if (keyword) {
      sql += ` AND (name LIKE ? OR nim LIKE ? OR CAST(angkatan AS CHAR) LIKE ?)`;
      const kw = `%${keyword}%`;
      paramsList.push(kw, kw, kw);
    }

    if (angkatanStr) {
      sql += ` AND angkatan = ?`;
      paramsList.push(parseInt(angkatanStr, 10));
    }

    // Count total matches
    const [countRows]: any = await pool.query(sql.replace('SELECT *', 'SELECT COUNT(*) as count'), paramsList);
    const total = countRows[0]?.count ?? 0;

    sql += ` ORDER BY name ASC LIMIT ? OFFSET ?`;
    paramsList.push(limit, offset);

    const rows = await query(sql, paramsList);

    return json({
      data: rows.map((r: any) => formatUser(user, r)), // Show details to authenticated users
      meta: {
        current_page: page,
        last_page: Math.ceil(total / limit),
        per_page: limit,
        total
      }
    });
  }

  // 8. GET /members/:id -> Show Member details (Modal)
  if (route.length === 2 && route[0] === 'members') {
    if (!user) return err('Unauthorized', {}, 401);
    const id = parseInt(route[1], 10);
    const rows = await query('SELECT * FROM users WHERE id = ?', [id]);
    const target = rows[0];
    if (!target) return err('Anggota tidak ditemukan.', {}, 404);
    return json({ data: formatUser(user, target) });
  }

  // 9. GET /admin/members -> Admin view of members list
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'members') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const status = url.searchParams.get('status') || '';
    const angkatanStr = url.searchParams.get('angkatan') || '';
    const keyword = url.searchParams.get('keyword') || '';

    let sql = `SELECT * FROM users WHERE 1=1`;
    const paramsList = [];

    if (status) {
      sql += ` AND status = ?`;
      paramsList.push(status);
    }
    if (angkatanStr) {
      sql += ` AND angkatan = ?`;
      paramsList.push(parseInt(angkatanStr, 10));
    }
    if (keyword) {
      sql += ` AND (name LIKE ? OR nim LIKE ? OR CAST(angkatan AS CHAR) LIKE ?)`;
      const kw = `%${keyword}%`;
      paramsList.push(kw, kw, kw);
    }

    sql += ` ORDER BY name ASC`;
    const rows = await query(sql, paramsList);
    return json({ data: rows.map((r: any) => formatUser(user, r)) });
  }

  // 10. GET /aspirations -> Member's own or Admin all list
  if (route.length === 1 && route[0] === 'aspirations') {
    if (!user) return err('Unauthorized', {}, 401);
    let rows;
    if (user.role === 'pengurus' || user.role === 'admin') {
      rows = await query(
        `SELECT a.*, u.name as u_name, u.nim as u_nim, u.role as u_role 
         FROM aspirations a
         LEFT JOIN users u ON a.user_id = u.id
         ORDER BY a.created_at DESC`
      );
      rows = rows.map((r: any) => ({
        ...r,
        user: { id: r.user_id, name: r.u_name, nim: r.u_nim, role: r.u_role }
      }));
    } else {
      rows = await query('SELECT * FROM aspirations WHERE user_id = ? ORDER BY created_at DESC', [user.id]);
    }
    return json({ data: rows });
  }

  // 11. GET /aspirations/:id -> Aspiration details
  if (route.length === 2 && route[0] === 'aspirations') {
    if (!user) return err('Unauthorized', {}, 401);
    const id = parseInt(route[1], 10);
    const rows = await query(
      `SELECT a.*, u.name as u_name, u.nim as u_nim, 
              r.name as r_name, r.nim as r_nim
       FROM aspirations a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN users r ON a.responded_by = r.id
       WHERE a.id = ?`,
      [id]
    );
    const row = rows[0];
    if (!row) return err('Aspirasi tidak ditemukan.', {}, 404);
    if (user.role !== 'pengurus' && user.role !== 'admin' && row.user_id !== user.id) {
      return err('Akses ditolak. Anda tidak berhak melihat detail aduan ini.', {}, 403);
    }

    const formatted = {
      ...row,
      user: { id: row.user_id, name: row.u_name, nim: row.u_nim },
      responder: row.responded_by ? { id: row.responded_by, name: row.r_name, nim: row.r_nim } : null
    };
    return json({ data: formatted });
  }

  // 14. GET /admin/jenis-surat -> Admin Templates list
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'jenis-surat') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const rows = await query('SELECT * FROM jenis_surat ORDER BY nama_surat ASC');
    return json({ status: 'success', data: rows });
  }

  // 15. GET /admin/surat -> Admin/Lecturer Letter submissions
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'surat') {
    const authCheck = await authorize(request, ['dosen', 'pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const status = url.searchParams.get('status') || 'menunggu';
    
    let sql = `SELECT ps.*, js.kode_surat as js_kode, js.nama_surat as js_nama, 
              u.name as u_name, u.nim as u_nim, u.role as u_role,
              d.name as d_name, d.nim as d_nim
       FROM pengajuan_surat ps
       LEFT JOIN jenis_surat js ON ps.jenis_surat_id = js.id
       LEFT JOIN users u ON ps.user_id = u.id
       LEFT JOIN users d ON ps.dosen_id = d.id
       WHERE 1=1`;
    const paramsList = [];

    if (authCheck.user.role === 'dosen') {
      sql += ` AND ps.dosen_id = ?`;
      paramsList.push(authCheck.user.id);
    }

    if (status) {
      sql += ` AND ps.status = ?`;
      paramsList.push(status);
    }

    sql += ` ORDER BY ps.created_at DESC`;
    const rows = await query(sql, paramsList);

    const formatted = rows.map((r: any) => ({
      ...r,
      jenisSurat: { id: r.jenis_surat_id, kodeSurat: r.js_kode, namaSurat: r.js_nama },
      user: { id: r.user_id, name: r.u_name, nim: r.u_nim, role: r.u_role },
      dosen: r.dosen_id ? { id: r.dosen_id, name: r.d_name, nim: r.d_nim } : null
    }));
    return json({ status: 'success', data: formatted });
  }

  // 16. GET /events -> Public Events list
  if (route.length === 1 && route[0] === 'events') {
    const limitStr = url.searchParams.get('limit');
    let sql = `SELECT * FROM events WHERE published = 1 ORDER BY start_datetime ASC`;
    const paramsList = [];
    if (limitStr) {
      sql += ` LIMIT ?`;
      paramsList.push(parseInt(limitStr, 10));
    }
    const rows = await query(sql, paramsList);
    const formatted = rows.map((e: any) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      start_datetime: e.start_datetime || e.startDatetime,
      end_datetime: e.end_datetime || e.endDatetime,
      location: e.location,
      poster_path: e.poster_path || e.posterPath,
      published: e.published,
      created_at: e.created_at
    }));
    return json({ data: formatted });
  }

  // 17. GET /news -> Public News list (Paginated)
  if (route.length === 1 && route[0] === 'news') {
    const category = url.searchParams.get('category') || '';
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '10', 10);
    const offset = (page - 1) * limit;

    let sql = `SELECT news.*, users.name as author_name, users.id as author_id, users.photo_path as author_photo 
               FROM news 
               LEFT JOIN users ON news.author_id = users.id 
               WHERE news.status = 'published'`;
    const paramsList = [];

    if (category) {
      sql += ` AND news.category = ?`;
      paramsList.push(category);
    }

    // Get count
    const [countRows]: any = await pool.query(sql.replace('news.*, users.name as author_name, users.id as author_id, users.photo_path as author_photo', 'COUNT(*) as count'), paramsList);
    const total = countRows[0]?.count ?? 0;

    sql += ` ORDER BY news.published_at DESC LIMIT ? OFFSET ?`;
    paramsList.push(limit, offset);

    const rows = await query(sql, paramsList);
    const data = rows.map((n: any) => ({
      id: n.id,
      title: n.title,
      slug: n.slug,
      content: n.content,
      image_path: n.image_path || n.imagePath,
      category: n.category,
      published_at: n.published_at || n.publishedAt,
      status: n.status,
      author: { id: n.author_id, name: n.author_name, photo_path: n.author_photo },
      created_at: n.created_at
    }));

    return json({
      data,
      meta: {
        current_page: page,
        last_page: Math.ceil(total / limit),
        per_page: limit,
        total
      }
    });
  }

  // 18. GET /news/:slug -> Public News detail
  if (route.length === 2 && route[0] === 'news') {
    const slug = route[1];
    const rows = await query(
      `SELECT news.*, users.name as author_name, users.id as author_id, users.photo_path as author_photo 
       FROM news 
       LEFT JOIN users ON news.author_id = users.id 
       WHERE news.slug = ? AND news.status = 'published'`,
      [slug]
    );
    const news = rows[0];
    if (!news) return err('Berita tidak ditemukan.', {}, 404);

    const formatted = {
      id: news.id,
      title: news.title,
      slug: news.slug,
      content: news.content,
      image_path: news.image_path || news.imagePath,
      category: news.category,
      published_at: news.published_at || news.publishedAt,
      status: news.status,
      author: { id: news.author_id, name: news.author_name, photo_path: news.author_photo },
      created_at: news.created_at
    };
    return json({ data: formatted });
  }

  // 19. GET /galleries -> Public Galleries list
  if (route.length === 1 && route[0] === 'galleries') {
    const rows = await query(
      `SELECT g.*, e.title as event_title 
       FROM galleries g
       LEFT JOIN events e ON g.event_id = e.id
       ORDER BY g.created_at DESC`
    );

    const formatted = [];
    for (const gallery of rows) {
      const images = await query('SELECT * FROM gallery_images WHERE gallery_id = ?', [gallery.id]);
      formatted.push({
        id: gallery.id,
        title: gallery.title,
        event_id: gallery.event_id,
        event: { id: gallery.event_id, title: gallery.event_title },
        images: images.map((img: any) => ({
          id: img.id,
          image_path: img.image_path || img.imagePath,
          caption: img.caption
        })),
        created_at: gallery.created_at
      });
    }

    return json({ data: formatted });
  }

  // 20. GET /about -> Public About page settings
  if (route.length === 1 && route[0] === 'about') {
    const rows = await query("SELECT `key`, `value` FROM system_settings WHERE `key` IN ('about_sejarah', 'about_visimisi', 'about_divisions', 'footer_partners', 'footer_contact', 'footer_socials', 'page_banners', 'site_logo')");
    const formatted: any = {};
    for (const r of rows) {
      try {
        formatted[r.key] = JSON.parse(r.value);
      } catch (e) {
        formatted[r.key] = r.value;
      }
    }
    return json({ status: 'success', data: formatted });
  }

  // 21. GET /portfolio -> Public Portfolio items
  if (route.length === 1 && route[0] === 'portfolio') {
    const rows = await query("SELECT * FROM portfolio_items WHERE status = 'published' ORDER BY created_at DESC");
    return json({ status: 'success', data: await formatPortfolioRows(rows) });
  }

  // 22. GET /admin/portfolio -> Admin Portfolio list
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'portfolio') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const rows = await query('SELECT * FROM portfolio_items ORDER BY created_at DESC');
    return json({ status: 'success', data: await formatPortfolioRows(rows) });
  }

  // 21. GET /documents -> Get verified reference documents (student/dosen catalog)
  if (route.length === 1 && route[0] === 'documents') {
    if (!user) return err('Unauthorized', {}, 401);
    const keyword = url.searchParams.get('keyword') || '';
    const type = url.searchParams.get('type') || ''; // 'jurnal' or 'buku'
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '8', 10);
    const offset = (page - 1) * limit;

    let sql = `SELECT d.*, u.name as u_name, u.nim as u_nim 
               FROM documents d
               LEFT JOIN users u ON d.user_id = u.id
               WHERE d.status = 'disetujui'`;
    const paramsList = [];

    if (keyword) {
      sql += ` AND (d.title LIKE ? OR d.author LIKE ? OR CAST(d.year AS CHAR) LIKE ?)`;
      const kw = `%${keyword}%`;
      paramsList.push(kw, kw, kw);
    }

    if (type) {
      sql += ` AND d.type = ?`;
      paramsList.push(type);
    }

    // Count total matches
    const [countRows]: any = await pool.query(sql.replace('d.*, u.name as u_name, u.nim as u_nim', 'COUNT(*) as count'), paramsList);
    const total = countRows[0]?.count ?? 0;

    sql += ` ORDER BY d.created_at DESC LIMIT ? OFFSET ?`;
    paramsList.push(limit, offset);

    const rows = await query(sql, paramsList);

    return json({
      data: rows,
      meta: {
        current_page: page,
        last_page: Math.ceil(total / limit),
        per_page: limit,
        total
      }
    });
  }

  // 22. GET /documents/my -> Get user's own uploaded documents
  if (route.length === 2 && route[0] === 'documents' && route[1] === 'my') {
    if (!user) return err('Unauthorized', {}, 401);
    const rows = await query(
      `SELECT * FROM documents WHERE user_id = ? ORDER BY created_at DESC`,
      [user.id]
    );
    return json({ data: rows });
  }

  // 23. GET /admin/documents -> Admin view of documents
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'documents') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const status = url.searchParams.get('status') || '';
    let sql = `SELECT d.*, u.name as u_name, u.nim as u_nim 
               FROM documents d
               LEFT JOIN users u ON d.user_id = u.id`;
    const paramsList = [];

    if (status) {
      sql += ` WHERE d.status = ?`;
      paramsList.push(status);
    }

    sql += ` ORDER BY d.created_at DESC`;
    const rows = await query(sql, paramsList);
    return json({ data: rows });
  }

  // 24. GET /lecturers -> List active lecturers (accessible by all authenticated users)
  if (route.length === 1 && route[0] === 'lecturers') {
    if (!user) return err('Unauthorized', {}, 401);
    const rows = await query("SELECT id, name, nim, role FROM users WHERE role = 'dosen' AND status = 'aktif' ORDER BY name ASC");
    return json({ data: rows });
  }

  return err('Route not found', {}, 404);
}

// ----------------------------------------------------
// POST Request router
// ----------------------------------------------------
async function POST(request: Request, { params }: any) {
  await ensureDbInit();
  const routeParams = await params;
  const route = routeParams.route || [];

  // Authenticate user for private routes
  const user = await authenticate(request);

  // 0. POST /admin/upload -> Reusable File Upload (Admin/Pengurus)
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'upload') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    try {
      const formData = await request.formData();
      const file = formData.get('file') as File;
      if (!file) return err('Berkas wajib diunggah.', {}, 400);

      // Max size: 10MB
      if (file.size > 10 * 1024 * 1024) {
        return err('Ukuran berkas melebihi batas maksimal 10MB.', {}, 400);
      }

      // Check mime type is image
      if (!file.type || !file.type.startsWith('image/')) {
        return err('Berkas harus berupa gambar.', {}, 400);
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'news_galleries');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, filename), buffer);

      const host = request.headers.get('host');
      const protocol = request.headers.get('x-forwarded-proto') || 'http';
      const fileUrl = `${protocol}://${host}/uploads/news_galleries/${filename}`;
      return json({ file_url: fileUrl });
    } catch (uploadError) {
      console.error('File upload failed:', uploadError);
      return err('Gagal mengunggah berkas.', {}, 500);
    }
  }

  // 1. POST /register -> New User Registration
  if (route.length === 1 && route[0] === 'register') {
    const body = await request.json();
    const { name, email, password, password_confirmation, nim, angkatan, program_studi, role } = body;

    // Validation
    if (!name) return err('Validation failed', { name: ['Nama lengkap wajib diisi.'] }, 422);
    if (!email) return err('Validation failed', { email: ['Email wajib diisi.'] }, 422);
    if (!password) return err('Validation failed', { password: ['PIN wajib diisi.'] }, 422);
    if (!/^\d{6}$/.test(password)) return err('Validation failed', { password: ['PIN wajib berupa 6 digit angka.'] }, 422);
    if (password !== password_confirmation) return err('Validation failed', { password: ['Konfirmasi PIN tidak cocok.'] }, 422);

    const userRole = role === 'dosen' ? 'dosen' : 'anggota';

    if (!nim) {
      return err('Validation failed', { nim: [userRole === 'dosen' ? 'NIDN/NIP wajib diisi.' : 'NIM wajib diisi.'] }, 422);
    }
    if (userRole === 'anggota' && !angkatan) {
      return err('Validation failed', { angkatan: ['Angkatan wajib diisi.'] }, 422);
    }

    // Check email unique
    const existingEmail = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingEmail.length > 0) return err('Validation failed', { email: ['Email ini sudah digunakan oleh akun lain.'] }, 422);

    // Check nim unique
    const existingNim = await query('SELECT id FROM users WHERE nim = ?', [nim]);
    if (existingNim.length > 0) {
      return err('Validation failed', { nim: [userRole === 'dosen' ? 'NIDN/NIP ini sudah terdaftar.' : 'NIM ini sudah terdaftar.'] }, 422);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const progStudi = program_studi || 'Teknik Logistik';

    const insertResult = await query(
      `INSERT INTO users (name, email, password, nim, angkatan, program_studi, role, status, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
      [name, email, passwordHash, nim, userRole === 'anggota' ? parseInt(angkatan, 10) : null, progStudi, userRole]
    );

    const [newRows]: any = await pool.query('SELECT * FROM users WHERE id = ?', [insertResult.insertId]);
    return json({
      message: 'Pendaftaran berhasil! Akun Anda akan diaktivasi oleh pengurus. Silakan tunggu konfirmasi.',
      user: formatUser(newRows[0], newRows[0])
    });
  }

  // 2. POST /login -> User Login (Email / Password)
  if (route.length === 1 && route[0] === 'login') {
    const body = await request.json();
    const { email, password } = body;

    const rows = await query('SELECT * FROM users WHERE email = ?', [email]);
    const target = rows[0];

    if (!target || !(await bcrypt.compare(password, target.password))) {
      return Response.json({ message: 'Kredensial yang Anda masukkan salah.' }, { status: 401 });
    }

    if (target.status === 'pending') {
      return Response.json({ message: 'Akun Anda sedang dalam antrian aktivasi oleh pengurus. Silakan hubungi pengurus.' }, { status: 403 });
    }
    if (target.status === 'nonaktif') {
      return Response.json({ message: 'Akun Anda dinonaktifkan. Silakan hubungi pengurus.' }, { status: 403 });
    }

    const token = signToken(target);
    return json({
      message: 'Login berhasil.',
      user: formatUser(target, target),
      token
    });
  }

  // 3. POST /auth/check-nim -> Step 1 Login (Verify NIM)
  if (route.length === 2 && route[0] === 'auth' && route[1] === 'check-nim') {
    const body = await request.json();
    const { nim } = body;

    if (!nim) return err('Validation failed', { nim: ['NIM wajib diisi.'] });

    const rows = await query('SELECT * FROM users WHERE nim = ?', [nim]);
    const target = rows[0];

    if (!target) return err('Validation failed', { nim: ['NIM tidak ditemukan atau belum terdaftar.'] });

    if (target.status === 'pending') {
      return Response.json({ message: 'Akun Anda sedang dalam antrian aktivasi oleh pengurus. Silakan hubungi pengurus.' }, { status: 403 });
    }
    if (target.status === 'nonaktif') {
      return Response.json({ message: 'Akun Anda dinonaktifkan. Silakan hubungi pengurus.' }, { status: 403 });
    }

    return json({
      require_pin: true,
      name: target.name
    });
  }

  // 4. POST /auth/verify-pin -> Step 2 Login (Verify PIN)
  if (route.length === 2 && route[0] === 'auth' && route[1] === 'verify-pin') {
    const body = await request.json();
    const { nim, pin } = body;

    if (!nim) return err('Validation failed', { nim: ['NIM wajib diisi.'] });
    if (!pin) return err('Validation failed', { pin: ['PIN wajib diisi.'] });

    const rows = await query('SELECT * FROM users WHERE nim = ?', [nim]);
    const target = rows[0];

    if (!target) return err('Validation failed', { nim: ['NIM tidak ditemukan atau belum terdaftar.'] });



    if (!(await bcrypt.compare(pin, target.password))) {
      return Response.json({ message: 'PIN salah!' }, { status: 401 });
    }

    const token = signToken(target);
    return json({
      message: 'Login berhasil.',
      user: formatUser(target, target),
      token
    });
  }

  // 5. POST /logout
  if (route.length === 1 && route[0] === 'logout') {
    if (!user) return err('Unauthorized', {}, 401);
    return json({ message: 'Logout berhasil.' });
  }

  // 6. POST /profile -> Profile photo and profile data update
  if (route.length === 1 && route[0] === 'profile') {
    if (!user) return err('Unauthorized', {}, 401);

    // Parse Multipart Form Data
    const formData = await request.formData();
    const name = formData.get('name') as string | null;
    const email = formData.get('email') as string | null;
    const phone = formData.get('phone') as string | null;
    const address = formData.get('address') as string | null;
    const password = formData.get('password') as string | null;
    const password_confirmation = formData.get('password_confirmation') as string | null;
    const ipk_terakhir = formData.get('ipk_terakhir') as string | null;
    const social_instagram = formData.get('social_instagram') as string | null;
    const social_facebook = formData.get('social_facebook') as string | null;
    const social_threads = formData.get('social_threads') as string | null;
    const social_twitter = formData.get('social_twitter') as string | null;
    const social_github = formData.get('social_github') as string | null;
    const file = formData.get('photo');

    // Email unique check
    if (email && email !== user.email) {
      const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return err('Email ini sudah digunakan oleh akun lain.', { email: ['Email ini sudah digunakan oleh akun lain.'] }, 422);
      }
    }

    const updateData: any = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone !== null && phone !== undefined) updateData.phone = phone;
    if (address !== null && address !== undefined) updateData.address = address;

    if (ipk_terakhir !== null && ipk_terakhir !== undefined && user.status !== 'alumni') {
      const parsedIpk = parseFloat(ipk_terakhir);
      updateData.ipk_terakhir = isNaN(parsedIpk) ? null : parsedIpk;
    }

    if (social_instagram !== null && social_instagram !== undefined) updateData.social_instagram = social_instagram;
    if (social_facebook !== null && social_facebook !== undefined) updateData.social_facebook = social_facebook;
    if (social_threads !== null && social_threads !== undefined) updateData.social_threads = social_threads;
    if (social_twitter !== null && social_twitter !== undefined) updateData.social_twitter = social_twitter;
    if (social_github !== null && social_github !== undefined) updateData.social_github = social_github;

    if (password) {
      if (!/^\d{6}$/.test(password)) return err('Validation failed', { password: ['PIN wajib berupa 6 digit angka.'] }, 422);
      if (password !== password_confirmation) return err('Validation failed', { password: ['Konfirmasi PIN tidak cocok.'] }, 422);
      updateData.password = await bcrypt.hash(password, 12);
    }

    // Photo file upload processing
    if (file && typeof file !== 'string') {
      const photoFile = file as File;
      const bytes = await photoFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `${Date.now()}_${photoFile.name.replace(/\s+/g, '_')}`;
      const photosDir = path.join(process.cwd(), 'public', 'uploads', 'photos');
      if (!fs.existsSync(photosDir)) {
        fs.mkdirSync(photosDir, { recursive: true });
      }
      fs.writeFileSync(path.join(photosDir, filename), buffer);

      const host = request.headers.get('host');
      const protocol = request.headers.get('x-forwarded-proto') || 'http';
      updateData.photo_path = `${protocol}://${host}/uploads/photos/${filename}`;
    }

    // Build update SQL dynamically
    const fields = Object.keys(updateData);
    if (fields.length > 0) {
      const setClause = fields.map(f => `${f} = ?`).join(', ');
      const values = fields.map(f => updateData[f]);
      values.push(user.id);
      await query(`UPDATE users SET ${setClause}, updated_at = NOW() WHERE id = ?`, values);
    }

    const [updatedRows]: any = await pool.query('SELECT * FROM users WHERE id = ?', [user.id]);
    return json({
      message: 'Profil Anda berhasil diperbarui.',
      data: formatUser(updatedRows[0], updatedRows[0])
    });
  }

  // 7. POST /aspirations -> Add Aspiration
  if (route.length === 1 && route[0] === 'aspirations') {
    if (!user) return err('Unauthorized', {}, 401);
    const body = await request.json();
    const { subject, category, description } = body;

    // Validations
    if (!subject) return err('Validation failed', { subject: ['Subjek aspirasi wajib diisi.'] });
    if (!category || !['Akademik', 'Fasilitas', 'Kegiatan', 'Lainnya'].includes(category)) {
      return err('Validation failed', { category: ['Kategori wajib dipilih.'] });
    }
    if (!description) return err('Validation failed', { description: ['Deskripsi aspirasi wajib diisi.'] });
    if (description.length < 15) {
      return err('Validation failed', { description: ['Deskripsi minimal berisi 15 karakter agar jelas.'] });
    }

    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const trackingNumber = `ASP-${dateStr}-${randSuffix}`;

    const insertResult = await query(
      `INSERT INTO aspirations (user_id, tracking_number, subject, category, description, status, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, 'diterima', NOW(), NOW())`,
      [user.id, trackingNumber, subject, category, description]
    );

    const newRows = await query('SELECT * FROM aspirations WHERE id = ?', [insertResult.insertId]);
    return json({
      message: `Aspirasi berhasil diajukan dengan Nomor Resi: ${trackingNumber}`,
      data: newRows[0]
    });
  }

  // 10. POST /surat -> Create Letter Request (Member)
  if (route.length === 1 && route[0] === 'surat') {
    if (!user) return err('Unauthorized', {}, 401);
    const body = await request.json();
    const { jenis_surat_id, data, action, dosen_id } = body;

    if (!jenis_surat_id) return err('jenis_surat_id wajib diisi.', {}, 400);
    if (!data) return err('data wajib diisi.', {}, 400);
    if (!action || !['draft', 'submit'].includes(action)) return err('action tidak valid.', {}, 400);

    const status = action === 'draft' ? 'draft' : 'menunggu';

    const insertResult = await query(
      `INSERT INTO pengajuan_surat (user_id, jenis_surat_id, dosen_id, data_terisi, status, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [user.id, parseInt(jenis_surat_id, 10), dosen_id ? parseInt(dosen_id, 10) : null, JSON.stringify(data), status]
    );

    const newRows = await query('SELECT * FROM pengajuan_surat WHERE id = ?', [insertResult.insertId]);
    return json({
      status: 'success',
      message: status === 'draft' 
        ? 'Draf permohonan berhasil disimpan.' 
        : 'Permohonan surat berhasil dikirim dan sedang menunggu persetujuan.',
      data: newRows[0]
    });
  }

  // 11. POST /admin/jenis-surat -> Create Template (Admin)
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'jenis-surat') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const body = await request.json();
    const { kode_surat, nama_surat, deskripsi, template_html, field_diperlukan, is_aktif } = body;

    // Check code unique
    const existing = await query('SELECT id FROM jenis_surat WHERE kode_surat = ?', [kode_surat]);
    if (existing.length > 0) return err('Kode surat sudah digunakan.', {}, 400);

    const insertResult = await query(
      `INSERT INTO jenis_surat (kode_surat, nama_surat, deskripsi, template_html, field_diperlukan, is_aktif, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [kode_surat, nama_surat, deskripsi || null, template_html, JSON.stringify(field_diperlukan), is_aktif ? 1 : 0]
    );

    const newRows = await query('SELECT * FROM jenis_surat WHERE id = ?', [insertResult.insertId]);
    return json({
      status: 'success',
      message: 'Template surat berhasil ditambahkan.',
      data: newRows[0]
    });
  }

  // 12. POST /admin/news -> Create news (Admin)
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'news') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const body = await request.json();
    const { title, content, category, image_path, status } = body;
    if (!title) return err('Validation failed', { title: ['Judul wajib diisi.'] });
    if (!content) return err('Validation failed', { content: ['Konten wajib diisi.'] });
    if (!category) return err('Validation failed', { category: ['Kategori wajib diisi.'] });
    const slug = title.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/[\s-]+/g, '-');
    const insertResult = await query(
      `INSERT INTO news (title, slug, content, image_path, category, published_at, author_id, status, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, NOW(), ?, ?, NOW(), NOW())`,
      [title, slug, content, image_path || null, category, authCheck.user.id, status || 'published']
    );
    const newRows = await query('SELECT * FROM news WHERE id = ?', [insertResult.insertId]);
    return json({ status: 'success', message: 'Berita berhasil ditambahkan.', data: newRows[0] });
  }

  // 13. POST /admin/galleries -> Create gallery (Admin)
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'galleries') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const body = await request.json();
    const { title, event_id, images } = body;
    if (!title) return err('Validation failed', { title: ['Judul galeri wajib diisi.'] });

    const validImages = (images || []).filter((img: any) => img.image_path && img.image_path.trim() !== '');
    if (validImages.length < 4) {
      return err('Validation failed', { images: ['Galeri kegiatan wajib memiliki minimal 4 foto.'] });
    }

    const insertResult = await query(
      `INSERT INTO galleries (title, event_id, created_at, updated_at) VALUES (?, ?, NOW(), NOW())`,
      [title, event_id || null]
    );
    const galleryId = insertResult.insertId;
    for (const img of validImages) {
      await query(
        `INSERT INTO gallery_images (gallery_id, image_path, caption, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())`,
        [galleryId, img.image_path, img.caption || '']
      );
    }
    return json({ status: 'success', message: 'Galeri berhasil dibuat.', data: { id: galleryId, title } });
  }

  // 14. POST /documents/upload -> Upload journal / book document
  if (route.length === 2 && route[0] === 'documents' && route[1] === 'upload') {
    if (!user) return err('Unauthorized', {}, 401);

    try {
      const formData = await request.formData();
      const file = formData.get('file') as File;
      const title = formData.get('title') as string | null;
      const author = formData.get('author') as string | null;
      const yearStr = formData.get('year') as string | null;
      const type = formData.get('type') as string | null;

      if (!file) return err('Validation failed', { file: ['Berkas dokumen wajib diunggah.'] }, 422);
      if (!title) return err('Validation failed', { title: ['Judul wajib diisi.'] }, 422);
      if (!author) return err('Validation failed', { author: ['Penulis wajib diisi.'] }, 422);
      if (!yearStr) return err('Validation failed', { year: ['Tahun wajib diisi.'] }, 422);
      if (!type || !['jurnal', 'buku'].includes(type)) return err('Validation failed', { type: ['Jenis dokumen tidak valid.'] }, 422);

      const year = parseInt(yearStr, 10);
      if (isNaN(year) || year < 1900 || year > new Date().getFullYear() + 2) {
        return err('Validation failed', { year: ['Tahun terbit tidak valid.'] }, 422);
      }

      // Max size: 15MB
      if (file.size > 15 * 1024 * 1024) {
        return err('Validation failed', { file: ['Ukuran berkas melebihi batas maksimal 15MB.'] }, 422);
      }

      // Check PDF extension/mimetype
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        return err('Validation failed', { file: ['Berkas harus berupa dokumen PDF.'] }, 422);
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'documents');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, filename), buffer);

      const host = request.headers.get('host');
      const protocol = request.headers.get('x-forwarded-proto') || 'http';
      const fileUrl = `${protocol}://${host}/uploads/documents/${filename}`;

      await query(
        `INSERT INTO documents (user_id, title, author, year, type, file_path, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
        [user.id, title, author, year, type, fileUrl]
      );

      return json({
        message: 'Dokumen berhasil diunggah dan sedang menunggu konfirmasi admin.'
      });
    } catch (uploadError) {
      console.error('Document upload failed:', uploadError);
      return err('Gagal mengunggah dokumen referensi.', {}, 500);
    }
  }

  // 15. POST /admin/portfolio -> Create portfolio item
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'portfolio') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const body = await request.json();
    const { type, title, description, author, year, status, images } = body;
    if (!['project', 'research'].includes(type)) return err('Validation failed', { type: ['Jenis portfolio tidak valid.'] });
    if (!title) return err('Validation failed', { title: ['Judul wajib diisi.'] });
    if (!description) return err('Validation failed', { description: ['Deskripsi wajib diisi.'] });
    const validImages = (images || []).filter((img: any) => img.image_path && img.image_path.trim() !== '');
    if (validImages.length < 1) return err('Validation failed', { images: ['Minimal satu gambar wajib diunggah.'] });

    const insertResult = await query(
      `INSERT INTO portfolio_items (type, title, description, author, year, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [type, title, description, author || null, year || null, status || 'published']
    );
    for (const [index, img] of validImages.entries()) {
      await query(
        `INSERT INTO portfolio_images (portfolio_item_id, image_path, caption, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [insertResult.insertId, img.image_path, img.caption || '', index]
      );
    }
    return json({ status: 'success', message: 'Portfolio berhasil ditambahkan.' });
  }

  return err('Route not found', {}, 404);
}

// ----------------------------------------------------
// PUT Request router
// ----------------------------------------------------
async function PUT(request: Request, { params }: any) {
  await ensureDbInit();
  const routeParams = await params;
  const route = routeParams.route || [];

  // 2. PUT /admin/jenis-surat/:id -> Update Template (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'jenis-surat') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const body = await request.json();
    const { kode_surat, nama_surat, deskripsi, template_html, field_diperlukan, is_aktif } = body;

    const existing = await query('SELECT id FROM jenis_surat WHERE id = ?', [id]);
    if (existing.length === 0) return err('Template surat tidak ditemukan.', {}, 404);

    await query(
      `UPDATE jenis_surat 
       SET kode_surat = ?, nama_surat = ?, deskripsi = ?, template_html = ?, field_diperlukan = ?, is_aktif = ?, updated_at = NOW() 
       WHERE id = ?`,
      [kode_surat, nama_surat, deskripsi || null, template_html, JSON.stringify(field_diperlukan), is_aktif ? 1 : 0, id]
    );

    const updatedRows = await query('SELECT * FROM jenis_surat WHERE id = ?', [id]);
    return json({
      status: 'success',
      message: 'Template surat berhasil diperbarui.',
      data: updatedRows[0]
    });
  }

  // 3. PUT /admin/news/:id -> Update news (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'news') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const id = parseInt(route[2], 10);
    const body = await request.json();
    const { title, content, category, image_path, status } = body;
    const existing = await query('SELECT id FROM news WHERE id = ?', [id]);
    if (existing.length === 0) return err('Berita tidak ditemukan.', {}, 404);
    const slug = title ? title.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/[\s-]+/g, '-') : undefined;
    await query(
      `UPDATE news 
       SET title = COALESCE(?, title), 
           slug = COALESCE(?, slug), 
           content = COALESCE(?, content), 
           category = COALESCE(?, category), 
           image_path = ?, 
           status = COALESCE(?, status), 
           updated_at = NOW() 
       WHERE id = ?`,
      [title, slug, content, category, image_path || null, status, id]
    );
    const updated = (await query('SELECT * FROM news WHERE id = ?', [id]))[0];
    return json({ status: 'success', message: 'Berita berhasil diperbarui.', data: updated });
  }

  // 4. PUT /admin/galleries/:id -> Update gallery (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'galleries') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const id = parseInt(route[2], 10);
    const body = await request.json();
    const { title, event_id, images } = body;
    const existing = await query('SELECT id FROM galleries WHERE id = ?', [id]);
    if (existing.length === 0) return err('Galeri tidak ditemukan.', {}, 404);

    const validImages = (images || []).filter((img: any) => img.image_path && img.image_path.trim() !== '');
    if (validImages.length < 4) {
      return err('Validation failed', { images: ['Galeri kegiatan wajib memiliki minimal 4 foto.'] });
    }

    await query(
      `UPDATE galleries SET title = COALESCE(?, title), event_id = ?, updated_at = NOW() WHERE id = ?`,
      [title, event_id || null, id]
    );
    await query('DELETE FROM gallery_images WHERE gallery_id = ?', [id]);
    for (const img of validImages) {
      await query(
        `INSERT INTO gallery_images (gallery_id, image_path, caption, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())`,
        [id, img.image_path, img.caption || '']
      );
    }
    return json({ status: 'success', message: 'Galeri berhasil diperbarui.' });
  }

  // 5. PUT /admin/about -> Update dynamic About settings (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'portfolio') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const body = await request.json();
    const { type, title, description, author, year, status, images } = body;

    const existing = await query('SELECT id FROM portfolio_items WHERE id = ?', [id]);
    if (existing.length === 0) return err('Portfolio tidak ditemukan.', {}, 404);
    if (!['project', 'research'].includes(type)) return err('Validation failed', { type: ['Jenis portfolio tidak valid.'] });
    if (!title) return err('Validation failed', { title: ['Judul wajib diisi.'] });
    if (!description) return err('Validation failed', { description: ['Deskripsi wajib diisi.'] });

    const validImages = (images || []).filter((img: any) => img.image_path && img.image_path.trim() !== '');
    if (validImages.length < 1) return err('Validation failed', { images: ['Minimal satu gambar wajib diunggah.'] });

    await query(
      `UPDATE portfolio_items 
       SET type = ?, title = ?, description = ?, author = ?, year = ?, status = ?, updated_at = NOW()
       WHERE id = ?`,
      [type, title, description, author || null, year || null, status || 'published', id]
    );

    await query('DELETE FROM portfolio_images WHERE portfolio_item_id = ?', [id]);
    for (const [index, img] of validImages.entries()) {
      await query(
        `INSERT INTO portfolio_images (portfolio_item_id, image_path, caption, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [id, img.image_path, img.caption || '', index]
      );
    }

    return json({ status: 'success', message: 'Portfolio berhasil diperbarui.' });
  }

  // 6. PUT /admin/about -> Update dynamic About settings (Admin)
  if (route.length === 2 && route[0] === 'admin' && route[1] === 'about') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const body = await request.json();
    const { about_sejarah, about_visimisi, about_divisions, footer_partners, footer_contact, footer_socials, page_banners, site_logo } = body;

    if (about_sejarah) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('about_sejarah', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        JSON.stringify(about_sejarah),
        JSON.stringify(about_sejarah)
      ]);
    }
    if (about_visimisi) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('about_visimisi', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        JSON.stringify(about_visimisi),
        JSON.stringify(about_visimisi)
      ]);
    }
    if (about_divisions) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('about_divisions', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        JSON.stringify(about_divisions),
        JSON.stringify(about_divisions)
      ]);
    }
    if (footer_partners) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('footer_partners', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        JSON.stringify(footer_partners),
        JSON.stringify(footer_partners)
      ]);
    }
    if (footer_contact) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('footer_contact', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        JSON.stringify(footer_contact),
        JSON.stringify(footer_contact)
      ]);
    }
    if (footer_socials) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('footer_socials', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        JSON.stringify(footer_socials),
        JSON.stringify(footer_socials)
      ]);
    }
    if (site_logo !== undefined) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('site_logo', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        site_logo,
        site_logo
      ]);
    }
    if (page_banners) {
      await query("INSERT INTO system_settings (`key`, `value`) VALUES ('page_banners', ?) ON DUPLICATE KEY UPDATE `value` = ?, updated_at = NOW()", [
        JSON.stringify(page_banners),
        JSON.stringify(page_banners)
      ]);
    }

    return json({
      status: 'success',
      message: 'Profil dan pengaturan footer berhasil diperbarui.'
    });
  }

  return err('Route not found', {}, 404);
}

// ----------------------------------------------------
// PATCH Request router
// ----------------------------------------------------
async function PATCH(request: Request, { params }: any) {
  await ensureDbInit();
  const routeParams = await params;
  const route = routeParams.route || [];

  // 1. PATCH /admin/members/:id/status -> Toggle member status (Admin)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'members' && route[3] === 'status') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const body = await request.json();
    const status = body.status;

    if (!status || !['pending', 'aktif', 'nonaktif', 'alumni'].includes(status)) {
      return err('Status tidak valid.', {}, 400);
    }

    const targetRows = await query('SELECT * FROM users WHERE id = ?', [id]);
    const targetUser = targetRows[0];
    if (!targetUser) return err('Anggota tidak ditemukan.', {}, 404);

    // Prevent non-admin from changing admin status
    if (targetUser.role === 'admin' && authCheck.user.role !== 'admin') {
      return err('Anda tidak memiliki hak untuk mengubah status Administrator Utama.', {}, 403);
    }

    let joinedAtClause = '';
    if (status === 'aktif' && !targetUser.joined_at) {
      joinedAtClause = `, joined_at = NOW()`;
    }

    if (status === 'alumni') {
      const ipk_lulus = body.ipk_lulus !== undefined && body.ipk_lulus !== '' ? parseFloat(body.ipk_lulus) : null;
      const finalIpk = isNaN(ipk_lulus) ? null : ipk_lulus;
      const predikat_kelulusan = body.predikat_kelulusan !== undefined && body.predikat_kelulusan !== '' ? body.predikat_kelulusan : null;
      const keterangan_alumni = body.keterangan_alumni !== undefined && body.keterangan_alumni !== '' ? body.keterangan_alumni : null;

      await query(
        `UPDATE users SET status = ?, ipk_lulus = ?, predikat_kelulusan = ?, keterangan_alumni = ? ${joinedAtClause}, updated_at = NOW() WHERE id = ?`,
        [status, finalIpk, predikat_kelulusan, keterangan_alumni, id]
      );
    } else {
      await query(
        `UPDATE users SET status = ?, ipk_lulus = NULL, predikat_kelulusan = NULL, keterangan_alumni = NULL ${joinedAtClause}, updated_at = NOW() WHERE id = ?`,
        [status, id]
      );
    }

    const updatedRows = await query('SELECT * FROM users WHERE id = ?', [id]);
    return json({
      message: `Status akun "${updatedRows[0].name}" berhasil diubah menjadi ${status.toUpperCase()}.`,
      data: formatUser(authCheck.user, updatedRows[0])
    });
  }

  // 1b. PATCH /admin/members/:id/role -> Update member role (Admin)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'members' && route[3] === 'role') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const body = await request.json();
    const role = body.role;

    if (!role || !['anggota', 'dosen', 'pengurus', 'admin'].includes(role)) {
      return err('Role tidak valid.', {}, 400);
    }

    const targetRows = await query('SELECT * FROM users WHERE id = ?', [id]);
    const targetUser = targetRows[0];
    if (!targetUser) return err('Anggota tidak ditemukan.', {}, 404);

    // Prevent non-admin from changing admin status
    if (targetUser.role === 'admin' && authCheck.user.role !== 'admin') {
      return err('Anda tidak memiliki hak untuk mengubah role Administrator Utama.', {}, 403);
    }

    await query(`UPDATE users SET role = ?, updated_at = NOW() WHERE id = ?`, [role, id]);

    const updatedRows = await query('SELECT * FROM users WHERE id = ?', [id]);
    return json({
      message: `Role akun "${updatedRows[0].name}" berhasil diubah menjadi ${role.toUpperCase()}.`,
      data: formatUser(authCheck.user, updatedRows[0])
    });
  }

  // 2. PATCH /admin/aspirations/:id/status -> Update aspiration status
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'aspirations' && route[3] === 'status') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const body = await request.json();
    const { status, response_text } = body;

    if (!status || !['diterima', 'diproses', 'selesai', 'ditolak'].includes(status)) {
      return err('Validation failed', { status: ['Status wajib dipilih.'] });
    }

    if (['selesai', 'ditolak'].includes(status)) {
      if (!response_text) return err('Validation failed', { response_text: ['Tanggapan tertulis wajib diisi jika status diubah ke Selesai or Ditolak.'] });
      if (response_text.length < 5) return err('Validation failed', { response_text: ['Tanggapan minimal berisi 5 karakter.'] });
    }

    const aspRows = await query('SELECT * FROM aspirations WHERE id = ?', [id]);
    if (aspRows.length === 0) return err('Aspirasi tidak ditemukan.', {}, 404);

    await query(
      `UPDATE aspirations 
       SET status = ?, responded_by = ?, response_text = ?, updated_at = NOW() 
       WHERE id = ?`,
      [status, authCheck.user.id, response_text || null, id]
    );

    const updatedRows = await query('SELECT * FROM aspirations WHERE id = ?', [id]);
    return json({
      message: 'Status aspirasi berhasil diperbarui.',
      data: updatedRows[0]
    });
  }

  // 6. PATCH /admin/jenis-surat/:id/status -> Toggle status template (Admin)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'jenis-surat' && route[3] === 'status') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const tRows = await query('SELECT * FROM jenis_surat WHERE id = ?', [id]);
    const template = tRows[0];
    if (!template) return err('Template surat tidak ditemukan.', {}, 404);

    const newStatus = template.is_aktif ? 0 : 1;
    await query('UPDATE jenis_surat SET is_aktif = ?, updated_at = NOW() WHERE id = ?', [newStatus, id]);

    const updated = (await query('SELECT * FROM jenis_surat WHERE id = ?', [id]))[0];
    const statusText = updated.is_aktif ? 'diaktifkan' : 'dinonaktifkan';
    return json({
      status: 'success',
      message: `Template surat berhasil ${statusText}.`,
      data: updated
    });
  }

  // 7. PATCH /admin/surat/:id/confirm -> Approve request (Admin or Dosen)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'surat' && route[3] === 'confirm') {
    const authCheck = await authorize(request, ['dosen', 'pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const sRows = await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]);
    const sub = sRows[0];
    if (!sub) return err('Permohonan tidak ditemukan.', {}, 404);

    if (authCheck.user.role === 'dosen') {
      if (sub.dosen_id !== authCheck.user.id) {
        return err('Akses ditolak. Surat ini tidak ditujukan kepada Anda.', {}, 403);
      }
      if (sub.status !== 'menunggu_dosen') {
        return err('Status permohonan tidak valid untuk disetujui dosen.', {}, 400);
      }
      // Dosen approves, status becomes 'disetujui'
      await query('UPDATE pengajuan_surat SET status = "disetujui", updated_at = NOW() WHERE id = ?', [id]);
      const updated = (await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]))[0];
      return json({
        status: 'success',
        message: 'Permohonan surat berhasil disetujui.',
        data: updated
      });
    } else {
      // Admin/Pengurus confirms
      const nextStatus = sub.dosen_id ? 'menunggu_dosen' : 'disetujui';
      const msg = sub.dosen_id 
        ? 'Permohonan surat dikonfirmasi dan diteruskan ke Dosen yang dituju.' 
        : 'Permohonan surat berhasil disetujui.';
      await query('UPDATE pengajuan_surat SET status = ?, updated_at = NOW() WHERE id = ?', [nextStatus, id]);
      const updated = (await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]))[0];
      return json({
        status: 'success',
        message: msg,
        data: updated
      });
    }
  }

  // 8. PATCH /admin/surat/:id/issue-number -> Generate letter number (Admin)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'surat' && route[3] === 'issue-number') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const sRows = await query(
      `SELECT ps.*, js.kode_surat 
       FROM pengajuan_surat ps 
       LEFT JOIN jenis_surat js ON ps.jenis_surat_id = js.id 
       WHERE ps.id = ?`,
      [id]
    );
    const sub = sRows[0];
    if (!sub) return err('Permohonan surat tidak ditemukan.', {}, 404);

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const month = new Date().getMonth() + 1;
      const monthStr = month < 10 ? `0${month}` : `${month}`;
      const yearStr = new Date().getFullYear().toString();
      const kode = sub.kode_surat;

      // Select for update lock to prevent concurrent collisions
      const [lastRows]: any = await connection.query(
        `SELECT nomor_surat FROM pengajuan_surat 
         WHERE nomor_surat LIKE ? 
         ORDER BY nomor_surat DESC LIMIT 1 FOR UPDATE`,
        [`${kode}/%/${monthStr}${yearStr}`]
      );

      let nextNumber = 1;
      if (lastRows.length > 0 && lastRows[0].nomor_surat) {
        const parts = lastRows[0].nomor_surat.split('/');
        if (parts.length >= 2) {
          nextNumber = parseInt(parts[1], 10) + 1;
        }
      }

      const pad = (num: number, size: number) => {
        let s = num + '';
        while (s.length < size) s = '0' + s;
        return s;
      };

      const nomorSurat = `${kode}/${pad(nextNumber, 3)}/${monthStr}${yearStr}`;
      await connection.query('UPDATE pengajuan_surat SET nomor_surat = ?, updated_at = NOW() WHERE id = ?', [nomorSurat, id]);
      await connection.commit();

      const updated = (await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]))[0];
      return json({
        status: 'success',
        message: `Nomor surat berhasil diterbitkan: ${nomorSurat}`,
        data: updated
      });
    } catch (errCode) {
      await connection.rollback();
      throw errCode;
    } finally {
      connection.release();
    }
  }

  // 9. PATCH /admin/surat/:id/ready -> Compile HTML to PDF with Puppeteer (Admin)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'surat' && route[3] === 'ready') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const sRows = await query(
      `SELECT ps.*, js.template_html 
       FROM pengajuan_surat ps 
       LEFT JOIN jenis_surat js ON ps.jenis_surat_id = js.id 
       WHERE ps.id = ?`,
      [id]
    );
    const sub = sRows[0];
    if (!sub) return err('Permohonan surat tidak ditemukan.', {}, 404);
    if (!sub.nomor_surat) return err('Gagal: Nomor surat belum diterbitkan.', {}, 400);

    const pdfBuffer = await generatePdfBuffer({
      templateHtml: sub.template_html,
      dataTerisi: JSON.parse(sub.data_terisi || '{}'),
      nomorSurat: sub.nomor_surat,
      updatedAt: sub.updated_at
    });

    const fileName = `surat-${sub.nomor_surat.replace(/[\/\\]/g, '-')}.pdf`;
    const pdfDir = path.join(process.cwd(), 'public', 'storage', 'surat_terbit');
    if (!fs.existsSync(pdfDir)) {
      fs.mkdirSync(pdfDir, { recursive: true });
    }
    fs.writeFileSync(path.join(pdfDir, fileName), pdfBuffer);

    const host = request.headers.get('host');
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const fileDriveUrl = `${protocol}://${host}/storage/surat_terbit/${fileName}`;

    await query('UPDATE pengajuan_surat SET file_drive_url = ?, status = "siap_diambil", updated_at = NOW() WHERE id = ?', [fileDriveUrl, id]);

    const updated = (await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]))[0];
    return json({
      status: 'success',
      message: 'Surat berhasil dicompile dan siap diunduh oleh anggota.',
      data: updated
    });
  }

  // 10. PATCH /admin/surat/:id/complete -> Complete letter request (Admin)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'surat' && route[3] === 'complete') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    await query('UPDATE pengajuan_surat SET status = "selesai", updated_at = NOW() WHERE id = ?', [id]);

    const updated = (await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]))[0];
    return json({
      status: 'success',
      message: 'Permohonan selesai: Surat telah diterima/diambil oleh anggota.',
      data: updated
    });
  }

  // 11. PATCH /admin/surat/:id/reject -> Reject letter request (Admin or Dosen)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'surat' && route[3] === 'reject') {
    const authCheck = await authorize(request, ['dosen', 'pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const body = await request.json();
    const notes = body.catatan_admin;

    if (!notes) return err('Catatan penolakan wajib diisi.', {}, 400);

    const sRows = await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]);
    const sub = sRows[0];
    if (!sub) return err('Permohonan tidak ditemukan.', {}, 404);

    if (authCheck.user.role === 'dosen') {
      if (sub.dosen_id !== authCheck.user.id) {
        return err('Akses ditolak. Surat ini tidak ditujukan kepada Anda.', {}, 403);
      }
      if (sub.status !== 'menunggu_dosen') {
        return err('Status permohonan tidak valid untuk ditolak dosen.', {}, 400);
      }
    }

    await query('UPDATE pengajuan_surat SET status = "ditolak", catatan_admin = ?, updated_at = NOW() WHERE id = ?', [notes, id]);

    const updated = (await query('SELECT * FROM pengajuan_surat WHERE id = ?', [id]))[0];
    return json({
      status: 'success',
      message: 'Permohonan surat berhasil ditolak.',
      data: updated
    });
  }

  // 12. PATCH /admin/documents/:id/status -> Approve or reject reference document (Admin)
  if (route.length === 4 && route[0] === 'admin' && route[1] === 'documents' && route[3] === 'status') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    const body = await request.json();
    const status = body.status;

    if (!status || !['disetujui', 'ditolak', 'pending'].includes(status)) {
      return err('Status tidak valid.', {}, 400);
    }

    const tRows = await query('SELECT * FROM documents WHERE id = ?', [id]);
    const doc = tRows[0];
    if (!doc) return err('Dokumen tidak ditemukan.', {}, 404);

    await query('UPDATE documents SET status = ?, updated_at = NOW() WHERE id = ?', [status, id]);

    const updated = (await query('SELECT * FROM documents WHERE id = ?', [id]))[0];
    return json({
      status: 'success',
      message: `Status dokumen "${doc.title}" berhasil diubah menjadi ${status.toUpperCase()}.`,
      data: updated
    });
  }

  return err('Route not found', {}, 404);
}

// ----------------------------------------------------
// DELETE Request router
// ----------------------------------------------------
async function DELETE(request: Request, { params }: any) {
  await ensureDbInit();
  const routeParams = await params;
  const route = routeParams.route || [];
  const user = await authenticate(request);

  // 2. DELETE /admin/jenis-surat/:id -> Delete Template (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'jenis-surat') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);

    const id = parseInt(route[2], 10);
    await query('DELETE FROM jenis_surat WHERE id = ?', [id]);
    return json({ status: 'success', message: 'Template surat berhasil dihapus.' });
  }

  // 3. DELETE /admin/news/:id -> Delete News (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'news') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const id = parseInt(route[2], 10);
    await query('DELETE FROM news WHERE id = ?', [id]);
    return json({ status: 'success', message: 'Berita berhasil dihapus.' });
  }

  // 4. DELETE /admin/galleries/:id -> Delete Gallery (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'galleries') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const id = parseInt(route[2], 10);
    await query('DELETE FROM gallery_images WHERE gallery_id = ?', [id]);
    await query('DELETE FROM galleries WHERE id = ?', [id]);
    return json({ status: 'success', message: 'Galeri berhasil dihapus.' });
  }

  // 5. DELETE /admin/portfolio/:id -> Delete portfolio item (Admin)
  if (route.length === 3 && route[0] === 'admin' && route[1] === 'portfolio') {
    const authCheck = await authorize(request, ['pengurus', 'admin']);
    if (!authCheck.authorized) return err('Unauthorized', {}, 401);
    const id = parseInt(route[2], 10);
    await query('DELETE FROM portfolio_images WHERE portfolio_item_id = ?', [id]);
    await query('DELETE FROM portfolio_items WHERE id = ?', [id]);
    return json({ status: 'success', message: 'Portfolio berhasil dihapus.' });
  }

  // 5. DELETE /documents/:id -> Delete reference document (Member / Admin)
  if (route.length === 2 && route[0] === 'documents') {
    if (!user) return err('Unauthorized', {}, 401);
    const id = parseInt(route[1], 10);

    const rows = await query('SELECT * FROM documents WHERE id = ?', [id]);
    const doc = rows[0];
    if (!doc) return err('Dokumen tidak ditemukan.', {}, 404);

    // Only the owner or admin/pengurus can delete
    if (doc.user_id !== user.id && user.role !== 'admin' && user.role !== 'pengurus') {
      return err('Akses ditolak.', {}, 403);
    }

    // Try deleting file from disk
    try {
      if (doc.file_path) {
        const fileUrl = new URL(doc.file_path);
        const relativePath = fileUrl.pathname;
        const localPath = path.join(process.cwd(), 'public', relativePath);
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
        }
      }
    } catch (e) {
      console.warn('Failed to delete file from disk:', e);
    }

    await query('DELETE FROM documents WHERE id = ?', [id]);
    return json({ status: 'success', message: 'Dokumen referensi berhasil dihapus.' });
  }

  return err('Route not found', {}, 404);
}

// ----------------------------------------------------
// Helper PDF generation using Puppeteer
// ----------------------------------------------------
async function generatePdfBuffer({ templateHtml, dataTerisi, nomorSurat, updatedAt }: any) {
  const formatIndonesianDate = (date: any) => {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const d = new Date(date);
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  let compiled = templateHtml;
  const data = dataTerisi || {};

  // Replace dataTerisi custom fields
  for (const key of Object.keys(data)) {
    let val = data[key];
    if (key.includes('tanggal') && val) {
      val = formatIndonesianDate(val);
    }
    compiled = compiled.replace(new RegExp(`{{${key}}}`, 'g'), val);
    compiled = compiled.replace(new RegExp(`{{\\s*${key}\\s*}}`, 'g'), val);
    compiled = compiled.replace(new RegExp(`{{{${key}}}}`, 'g'), val);
  }

  const nomor = nomorSurat || '';
  const tgl = formatIndonesianDate(updatedAt || new Date());

  compiled = compiled.replace(/{nomor_surat}/g, nomor);
  compiled = compiled.replace(/{{nomor_surat}}/g, nomor);
  compiled = compiled.replace(/{tanggal_surat}/g, tgl);
  compiled = compiled.replace(/{{tanggal_surat}}/g, tgl);

  // Launch Puppeteer to generate PDF
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(compiled, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
    });
    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}

// ----------------------------------------------------
// Loader and Action handlers for React Router / Remix
// ----------------------------------------------------
export async function loader({ request, params }: LoaderFunctionArgs) {
  const routeStr = params["*"] || "";
  const route = routeStr ? routeStr.split('/') : [];
  return GET(request, { params: { route } });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const routeStr = params["*"] || "";
  const route = routeStr ? routeStr.split('/') : [];
  const method = request.method.toUpperCase();

  if (method === "POST") {
    return POST(request, { params: { route } });
  } else if (method === "PUT") {
    return PUT(request, { params: { route } });
  } else if (method === "PATCH") {
    return PATCH(request, { params: { route } });
  } else if (method === "DELETE") {
    return DELETE(request, { params: { route } });
  }

  return new Response("Method not allowed", { status: 405 });
}
