import jwt from 'jsonwebtoken';
import pool from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-hmtl-2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export function signToken(user) {
  const payload = { sub: user.id, email: user.email };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export async function authenticate(request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [decoded.sub]);
    const user = rows[0];

    if (!user) {
      return null;
    }

    // Map DB camelCase equivalents for compatibility
    user.programStudi = user.program_studi;
    user.photoPath = user.photo_path;
    user.joinedAt = user.joined_at;
    user.createdAt = user.created_at;
    user.updatedAt = user.updated_at;

    return user;
  } catch (error) {
    return null;
  }
}

export async function authorize(request, allowedRoles = []) {
  const user = await authenticate(request);
  if (!user) {
    return { authenticated: false, authorized: false, user: null };
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return { authenticated: true, authorized: false, user };
  }

  return { authenticated: true, authorized: true, user };
}
