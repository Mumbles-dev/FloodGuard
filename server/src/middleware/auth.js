import { supabase } from '../config/db.js';

export async function requireAdmin(req, res, next) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) {
    return res.status(500).json({ message: 'ADMIN_EMAIL is not set' });
  }

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not logged in' });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }

  const user = data.user;
  const email = user.email?.toLowerCase();
  const isGoogle = user.app_metadata?.provider === 'google';

  if (!isGoogle || email !== adminEmail) {
    return res.status(403).json({ message: 'This account is not allowed' });
  }

  req.admin = { id: user.id, email };
  next();
}