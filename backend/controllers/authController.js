const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const pool = require('../db/pool');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const PUBLIC_REGISTER_ROLES = ['STUDENT', 'INSTRUCTOR'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUser(user) {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    is_active: user.is_active,
    created_at: user.created_at,
  };
}

function signAuthToken(user) {
  return jwt.sign(
    { user_id: user.user_id, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

const register = asyncHandler(async (req, res) => {
  const fullName = typeof req.body.full_name === 'string' ? req.body.full_name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const role = typeof req.body.role === 'string' ? req.body.role.trim().toUpperCase() : 'STUDENT';

  if (fullName.length < 2) {
    throw new AppError('Full name must be at least 2 characters.', 400);
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }
  if (role === 'ADMIN') {
    throw new AppError('Admin accounts cannot be self-registered.', 403);
  }
  if (!PUBLIC_REGISTER_ROLES.includes(role)) {
    throw new AppError('Role must be either STUDENT or INSTRUCTOR.', 400);
  }

  const existing = await pool.query('SELECT user_id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, is_active)
     VALUES ($1, $2, $3, $4, TRUE)
     RETURNING user_id, full_name, email, role, is_active, created_at`,
    [fullName, email, passwordHash, role]
  );

  const user = sanitizeUser(rows[0]);
  const token = signAuthToken(user);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: { token, user },
  });
});

const login = asyncHandler(async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const { rows } = await pool.query(
    `SELECT user_id, full_name, email, password_hash, role, is_active, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userRecord = rows[0];
  const passwordMatches = await bcrypt.compare(password, userRecord.password_hash);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!userRecord.is_active) {
    throw new AppError('Account is deactivated. Please contact an administrator.', 403);
  }

  const user = sanitizeUser(userRecord);
  const token = signAuthToken(user);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: { token, user },
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: sanitizeUser(req.user) },
  });
});

module.exports = {
  register,
  login,
  getMe,
};
