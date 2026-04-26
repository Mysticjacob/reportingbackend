const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/firebase');

const ROLES = ['student', 'lecturer', 'prl', 'pl'];

exports.register = async (req, res) => {
  try {
    // NOTE: faculty field removed per spec. Students register without faculty.
    const { name, email, password, role, stream } = req.body;
    if (!name || !email || !password || !role)
      return res.status(400).json({ message: 'name, email, password, role required' });
    if (!ROLES.includes(role))
      return res.status(400).json({ message: 'Invalid role' });

    const existing = await db.collection('users').where('email', '==', email).limit(1).get();
    if (!existing.empty) return res.status(409).json({ message: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const doc = {
      name, email, role,
      stream: stream || null,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    const ref = await db.collection('users').add(doc);
    const token = jwt.sign({ uid: ref.id, role, email, name }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });
    res.json({ token, user: { id: ref.id, name, email, role, stream: doc.stream } });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const snap = await db.collection('users').where('email', '==', email).limit(1).get();
    if (snap.empty) return res.status(401).json({ message: 'Invalid credentials' });
    const u = snap.docs[0];
    const data = u.data();
    const ok = await bcrypt.compare(password, data.passwordHash || '');
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ uid: u.id, role: data.role, email: data.email, name: data.name }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });
    res.json({ token, user: { id: u.id, name: data.name, email: data.email, role: data.role, stream: data.stream } });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.me = async (req, res) => res.json({ user: req.user });
