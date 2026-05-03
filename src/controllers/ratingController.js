const { db } = require('../config/firebase');
const { scopeForUser } = require('../utils/scope');

exports.create = async (req, res) => {
  const doc = {
    raterId: req.user.uid,
    raterRole: req.user.role,
    raterName: req.user.name,
    targetType: req.body.targetType,
    targetId: req.body.targetId,
    targetName: req.body.targetName || '',
    score: Number(req.body.score) || 0,
    comment: req.body.comment || '',
    faculty: req.body.faculty || req.user.faculty || null,
    program: req.body.program || req.user.program || null,
    stream: req.body.stream || req.user.program || req.user.stream || null,
    createdAt: new Date().toISOString(),
  };

  if (doc.targetType === 'lecturer' && doc.targetId) {
    try {
      const l = await db.collection('users').doc(doc.targetId).get();
      if (l.exists) {
        const ld = l.data();
        doc.faculty = ld.faculty || doc.faculty;
        doc.program = ld.program || doc.program;
        doc.stream = ld.stream || doc.stream;
      }
    } catch {}
  }
  
  if (doc.targetType === 'course' && doc.targetId) {
    try {
      const c = await db.collection('courses').doc(doc.targetId).get();
      if (c.exists) {
        const cd = c.data();
        doc.faculty = cd.faculty || doc.faculty;
        doc.program = cd.program || doc.program;
        doc.stream = cd.stream || doc.stream;
      }
    } catch {}
  }

  const ref = await db.collection('ratings').add(doc);
  res.json({ id: ref.id, ...doc });
};

exports.list = async (req, res) => {
  const snap = await db.collection('ratings').get();
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  if (req.user.role === 'lecturer') {
    items = items.filter(r => r.targetId === req.user.uid || r.raterId === req.user.uid);
  } else if (req.user.role === 'pl' || req.user.role === 'prl') {
    items = scopeForUser(items, req.user);
  }
  res.json(items);
};
