const express = require('express');
const jwt = require('jsonwebtoken');
const { findUserByUsername, verifyPassword } = require('../data/store');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

// POST /login - validate credentials and issue a signed JWT
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const user = findUserByUsername(username);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Unauthorized: invalid credentials' });
  }

  const token = jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return res.status(200).json({
    token,
    expiresIn: JWT_EXPIRES_IN,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

module.exports = router;
