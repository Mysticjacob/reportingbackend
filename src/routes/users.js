const r = require('express').Router();
const c = require('../controllers/userController');
const { authRequired, requireRole } = require('../middleware/auth');
r.get('/lecturers', authRequired, requireRole('pl','prl'), c.lecturers);
r.get('/', authRequired, requireRole('pl'), c.all);
module.exports = r;
