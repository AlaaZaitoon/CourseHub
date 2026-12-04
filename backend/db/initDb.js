const fs = require('fs');
const path = require('path');
const pool = require('./pool');
const { seedDatabase } = require('./seed');

async function initDb() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  await pool.query(schemaSql);
  console.log('[DB Init] PostgreSQL schema verified.');

  await seedDatabase();
}

module.exports = {
  initDb,
};
