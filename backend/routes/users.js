const router = require('express').Router();
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// Get all users (admin only)
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const [users] = await pool.query('SELECT id, name, email, role, created_at FROM users');
    res.json(users.map(u => ({ _id: u.id, name: u.name, email: u.email, role: u.role })));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  res.json({ _id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role });
});

module.exports = router;
