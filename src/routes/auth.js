const r = require('express').Router();
const c = require('../controllers/authController');
const { authRequired } = require('../middleware/auth');
const { FACULTIES } = require('../utils/scope');

r.post('/register', c.register);
r.post('/login', c.login);
r.get('/me', authRequired, c.me);
r.get('/faculties', (_req, res) => res.json(FACULTIES));

module.exports = r;
