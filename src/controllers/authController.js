const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/firebase');
const { isValidFaculty, isValidProgram } = require('../utils/scope');

const ROLES = ['student', 'lecturer', 'prl', 'pl'];

exports.register = async (req, res) => {
  try {
    const { name, email, password, role, stream, faculty, program } = req.body;
    if (!name || !email || !password || !role)
      return res.status(400).json({ message: 'name, email, password, role required' });
    if (!ROLES.includes(role))
      return res.status(400).json({ message: 'Invalid role' });

    if ((role === 'pl' || role === 'lecturer' || role === 'student') && (!faculty || !program)) {
      return res.status(400).json({ message: 'faculty and program are required for this role' });
    }
    if (role === 'prl' && !faculty) {
      return res.status(400).json({ message: 'faculty is required for PRL' });
    }
    if (faculty && !isValidFaculty(faculty)) {
      return res.status(400).json({ message: 'Invalid faculty' });
    }
    if (program && !isValidProgram(faculty, program)) {
      return res.status(400).json({ message: 'Invalid program for the selected faculty' });
    }

    const existing = await db.collection('users').where('email', '==', email).limit(1).get();
    if (!existing.empty) return res.status(409).json({ message: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const finalProgram = role === 'prl' ? null : (program || null);
    const doc = {
      name, email, role,
      faculty: faculty || null,
      program: finalProgram,
      stream: finalProgram || stream || null,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    const ref = await db.collection('users').add(doc);
    const tokenPayload = {
      uid: ref.id, role, email, name,
      faculty: doc.faculty, program: doc.program, stream: doc.stream,
    };
    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });
    res.json({
      token,
      user: { id: ref.id, name, email, role, faculty: doc.faculty, program: doc.program, stream: doc.stream },
    });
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
    const tokenPayload = {
      uid: u.id, role: data.role, email: data.email, name: data.name,
      faculty: data.faculty || null,
      program: data.program || null,
      stream: data.stream || data.program || null,
    };
    const token = jwt.sign(tokenPayload, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: u.id, name: data.name, email: data.email, role: data.role,
        faculty: data.faculty || null,
        program: data.program || null,
        stream: data.stream || data.program || null,
      },
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.me = async (req, res) => res.json({ user: req.user });
