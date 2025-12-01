const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const router = express.Router();

router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Register' });
});

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  const errors = [];

  if (!username) errors.push('Username required');
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) errors.push('Valid email required');
  if (!password || password.length < 6) errors.push('Password must be at least 6 characters');

  if (errors.length) return res.status(400).render('auth/register', { errors, form: { username, email } });

  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).render('auth/register', { errors: ['Email already in use'], form: { username, email } });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashed });

    req.session.user = { _id: user._id, username: user.username, email: user.email };
    res.redirect('/movies');
  } catch (err) {
    res.status(500).render('auth/register', { errors: ['Server error'], form: { username, email } });
  }
});

router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Login' });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).render('auth/login', { errors: ['Email and password required'], form: { email } });

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).render('auth/login', { errors: ['Invalid credentials'], form: { email } });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).render('auth/login', { errors: ['Invalid credentials'], form: { email } });

    req.session.user = { _id: user._id, username: user.username, email: user.email };
    res.redirect('/movies');
  } catch (err) {
    res.status(500).render('auth/login', { errors: ['Server error'], form: { email } });
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;