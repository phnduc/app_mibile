const crypto = require('crypto');
const express = require('express');
const { sql, getPool } = require('../db');

const router = express.Router();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

router.post('/register', async (req, res) => {
  const { email, password, name } = req.body || {};

  if (!email || !password || !name) {
    return res.status(400).json({ message: 'Missing registration fields' });
  }

  try {
    const pool = await getPool();
    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedName = String(name).trim();

    const existingUser = await pool.request()
      .input('email', sql.NVarChar(255), normalizedEmail)
      .query(`
        SELECT TOP 1 Id
        FROM Users
        WHERE Email = @email
      `);

    if (existingUser.recordset.length > 0) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const result = await pool.request()
      .input('email', sql.NVarChar(255), normalizedEmail)
      .input('passwordHash', sql.NVarChar(255), hashPassword(String(password)))
      .input('fullName', sql.NVarChar(255), normalizedName)
      .query(`
        INSERT INTO Users (Email, PasswordHash, FullName)
        OUTPUT INSERTED.Email, INSERTED.FullName, INSERTED.JoinDate
        VALUES (@email, @passwordHash, @fullName)
      `);

    const user = result.recordset[0];
    return res.status(201).json({
      success: true,
      user: {
        email: user.Email,
        name: user.FullName,
        joinDate: user.JoinDate,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to register user', error: error.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ message: 'Missing login fields' });
  }

  try {
    const pool = await getPool();
    const normalizedEmail = String(email).trim().toLowerCase();

    const result = await pool.request()
      .input('email', sql.NVarChar(255), normalizedEmail)
      .input('passwordHash', sql.NVarChar(255), hashPassword(String(password)))
      .query(`
        SELECT TOP 1 Email, FullName, JoinDate
        FROM Users
        WHERE Email = @email AND PasswordHash = @passwordHash
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = result.recordset[0];
    return res.json({
      success: true,
      user: {
        email: user.Email,
        name: user.FullName,
        joinDate: user.JoinDate,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to login', error: error.message });
  }
});

module.exports = router;
