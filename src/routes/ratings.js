const r = require('express').Router();
const c = require('../controllers/ratingController');
const { authRequired } = require('../middleware/auth');
r.get('/', authRequired, c.list);
r.post('/', authRequired, c.create);
module.exports = r;
