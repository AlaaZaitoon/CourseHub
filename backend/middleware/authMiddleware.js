const jwt = require('jsonwebtoken');
const env = require('../config/env');
const pool = require('../db/pool');
const { AppError } = require('./errorHandler');

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return null;
  }
  return token.trim();
}

async function resolveUserFromToken(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError('Invalid or expired session token.', 401);
  }

  const { rows } = await pool.query(
    `SELECT user_id, full_name, email, role, is_active, created_at
     FROM users
     WHERE user_id = $1`,
    [decoded.user_id]
  );

  if (rows.length === 0) {
    throw new AppError('User account no longer exists.', 401);
  }

  const user = rows[0];
  if (!user.is_active) {
    throw new AppError('Account is deactivated. Please contact an administrator.', 403);
  }

  return user;
}

async function verifyToken(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    req.user = await resolveUserFromToken(token);
    return next();
  } catch (error) {
    return next(error);
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    req.user = await resolveUserFromToken(token);
    return next();
  } catch {
    // Public routes degrade gracefully to unauthenticated view if token is stale
    req.user = null;
    return next();
  }
}

module.exports = {
  verifyToken,
  optionalAuth,
};
