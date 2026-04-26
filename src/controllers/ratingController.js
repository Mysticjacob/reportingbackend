const { db } = require('../config/firebase');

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
    createdAt: new Date().toISOString(),
  };
  const ref = await db.collection('ratings').add(doc);
  res.json({ id: ref.id, ...doc });
};

exports.list = async (req, res) => {
  const snap = await db.collection('ratings').get();
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (req.user.role === 'lecturer') items = items.filter(r => r.targetId === req.user.uid || r.raterId === req.user.uid);
  res.json(items);
};
