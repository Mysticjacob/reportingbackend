const r = require('express').Router();
const c = require('../controllers/reportController');
const { authRequired, requireRole } = require('../middleware/auth');
const { db } = require('../config/firebase');
const { reportsToExcel } = require('../utils/excelGenerator');
r.get('/', authRequired, c.list);
r.post('/', authRequired, requireRole('lecturer'), c.submit);
r.post('/:id/feedback', authRequired, requireRole('prl'), c.feedback);
r.get('/export/excel', authRequired, requireRole('pl','prl'), async (req, res) => {
  const snap = await db.collection('reports').get();
  await reportsToExcel(snap.docs.map(d => d.data()), res);
});
module.exports = r;
