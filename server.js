import { supabase } from '../lib/supabase.js';

/**
 * Verifies the Supabase JWT sent from the frontend in the Authorization header.
 * Expected header format: "Authorization: Bearer <supabase_access_token>"
 *
 * On success, attaches the authenticated user to req.user and continues.
 * On failure, responds with 401 and stops the request.
 */
export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header.' });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }

  req.user = data.user;
  next();
}
