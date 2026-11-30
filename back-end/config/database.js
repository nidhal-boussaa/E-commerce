
const mysql = require('mysql2/promise');
require('dotenv').config();

const isCloud = process.env.DB_MODE === 'cloud';

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || (isCloud ? 4000 : 3306)),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ...(isCloud && {
        ssl: {
            minVersion: 'TLSv1.2',
            rejectUnauthorized: true
        }
    }),

    waitForConnections: true,
    connectionLimit: 10
});

module.exports = db;
