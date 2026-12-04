const { Pool } = require('pg');
const env = require('../config/env');

function resolveSslConfig(connectionString, isProduction) {
  const lower = connectionString.toLowerCase();
  if (lower.includes('sslmode=disable')) {
    return false;
  }

  const isCloudHost =
    isProduction ||
    lower.includes('supabase.co') ||
    lower.includes('supabase.com') ||
    lower.includes('render.com') ||
    lower.includes('sslmode=require');

  return isCloudHost ? { rejectUnauthorized: false } : false;
}

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: resolveSslConfig(env.DATABASE_URL, env.isProduction),
});

pool.on('error', (err) => {
  console.error('[DB Pool] Unexpected idle client error:', err.message);
});

module.exports = pool;
