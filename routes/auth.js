const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const router = express.Router();

function ensureAuthenticated(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.redirect('/login');
}

router.get('/', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  return res.redirect('/login');
});

router.get('/register', (req, res) => res.render('register', { error: null }));

router.post('/register', async (req, res) => {
  const { name, email, password, confirm } = req.body;
  if (!name || !email || !password || !confirm) return res.render('register', { error: 'Preencha todos os campos.' });
  if (password !== confirm) return res.render('register', { error: 'Senhas não coincidem.' });

  try {
    const exists = await User.findOne({ where: { email } });
    if (exists) return res.render('register', { error: 'Email já cadastrado.' });

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);

    const user = await User.create({ name, email, passwordHash: hash });

    req.session.user = { id: user.id, name: user.name, email: user.email };
    return res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    return res.render('register', { error: 'Erro no servidor.' });
  }
});

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  return res.render('login', { error: null });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.render('login', { error: 'Preencha todos os campos.' });

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.render('login', { error: 'Credenciais inválidas.' });

    const match = bcrypt.compareSync(password, user.passwordHash);
    if (!match) return res.render('login', { error: 'Credenciais inválidas.' });

    req.session.user = { id: user.id, name: user.name, email: user.email };
    return res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    return res.render('login', { error: 'Erro no servidor.' });
  }
});

router.get('/dashboard', ensureAuthenticated, (req, res) => {
  res.render('dashboard', { user: req.session.user });
});

router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    res.clearCookie('connect.sid');
    return res.redirect('/login');
  });
});

module.exports = router;