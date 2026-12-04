const { Pool } = require('pg');
const env = require('../config/env');

function buildPoolConfig(connectionString, isProduction) {
  const lower = connectionString.toLowerCase();
  if (lower.includes('sslmode=disable')) {
    return { connectionString, ssl: false };
  }

  const isCloudHost =
    isProduction ||
    lower.includes('supabase.co') ||
    lower.includes('supabase.com') ||
    lower.includes('render.com') ||
    lower.includes('sslmode=require');

  if (!isCloudHost) {
    return { connectionString, ssl: false };
  }

  // Strip sslmode from the URI so pg-connection-string does not override
  // ssl: { rejectUnauthorized: false } with verify-full on managed poolers.
  let sanitizedUrl = connectionString;
  try {
    const parsed = new URL(connectionString);
    parsed.searchParams.delete('sslmode');
    sanitizedUrl = parsed.toString();
  } catch {
    // Keep original string if URL parsing fails
  }

  return {
    connectionString: sanitizedUrl,
    ssl: { rejectUnauthorized: false },
  };
}

const pool = new Pool(buildPoolConfig(env.DATABASE_URL, env.isProduction));

pool.on('error', (err) => {
  console.error('[DB Pool] Unexpected idle client error:', err.message);
});

module.exports = pool;
