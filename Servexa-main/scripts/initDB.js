const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

async function initDB() {
  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'local_service_provider',
    multipleStatements: true
  };

  if (process.env.DB_HOST && process.env.DB_HOST.includes('tidbcloud.com')) {
    dbConfig.ssl = {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true
    };
  }

  console.log('Connecting to database:', dbConfig.host, 'port:', dbConfig.port);

  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to the database. Running schema...');

    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    // we need to remove the DELIMITER commands or handle multiple statements cleanly
    // multipleStatements: true should handle standard SQL scripts. We just execute it all at once
    await connection.query(schemaSql);
    console.log('Schema executed successfully.');
  } catch (err) {
    console.error('Error executing schema:', err);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
    process.exit(0);
  }
}

initDB();
