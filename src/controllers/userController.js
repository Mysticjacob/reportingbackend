const { db } = require('../config/firebase');
const { scopeForUser } = require('../utils/scope');

exports.lecturers = async (req, res) => {
  const snap = await db.collection('users').where('role', '==', 'lecturer').get();
  let items = snap.docs.map(d => {
    const x = d.data();
    return {
      id: d.id,
      name: x.name,
      email: x.email,
      stream: x.stream || x.program || null,
      faculty: x.faculty || null,
      program: x.program || null,
    };
  });
  if (req.user && (req.user.role === 'pl' || req.user.role === 'prl')) {
    items = scopeForUser(items, req.user);
  }
  res.json(items);
};

exports.all = async (_req, res) => {
  const snap = await db.collection('users').get();
  res.json(snap.docs.map(d => {
    const x = d.data(); delete x.passwordHash; return { id: d.id, ...x };
  }));
};
