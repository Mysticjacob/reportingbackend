const { db } = require('../config/firebase');

exports.lecturers = async (_req, res) => {
  const snap = await db.collection('users').where('role', '==', 'lecturer').get();
  res.json(snap.docs.map(d => ({ id: d.id, name: d.data().name, email: d.data().email, stream: d.data().stream })));
};

exports.all = async (_req, res) => {
  const snap = await db.collection('users').get();
  res.json(snap.docs.map(d => {
    const x = d.data(); delete x.passwordHash; return { id: d.id, ...x };
  }));
};
