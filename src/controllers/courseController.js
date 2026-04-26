const { db } = require('../config/firebase');

// PL creates module with code, name, venue, scheduledTime
exports.createCourse = async (req, res) => {
  try {
    const { courseCode, courseName, venue, scheduledTime, stream, lecturerId, lecturerName, totalStudents } = req.body;
    if (!courseCode || !courseName) return res.status(400).json({ message: 'courseCode and courseName required' });
    const doc = {
      courseCode, courseName,
      venue: venue || '',
      scheduledTime: scheduledTime || '',
      stream: stream || '',
      lecturerId: lecturerId || null,
      lecturerName: lecturerName || null,
      totalStudents: Number(totalStudents) || 0,
      createdAt: new Date().toISOString(),
    };
    const ref = await db.collection('courses').add(doc);
    res.json({ id: ref.id, ...doc });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.listCourses = async (_req, res) => {
  const snap = await db.collection('courses').get();
  res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
};

exports.updateCourse = async (req, res) => {
  await db.collection('courses').doc(req.params.id).update(req.body);
  res.json({ ok: true });
};

exports.deleteCourse = async (req, res) => {
  await db.collection('courses').doc(req.params.id).delete();
  res.json({ ok: true });
};

// Assign lecturer to a module
exports.assignLecturer = async (req, res) => {
  const { lecturerId, lecturerName } = req.body;
  await db.collection('courses').doc(req.params.id).update({ lecturerId, lecturerName });
  res.json({ ok: true });
};

// Student enrolls in any course (no faculty filter)
exports.enroll = async (req, res) => {
  try {
    const studentId = req.user.uid;
    const { courseId } = req.body;
    const dup = await db.collection('enrollments')
      .where('studentId', '==', studentId).where('courseId', '==', courseId).limit(1).get();
    if (!dup.empty) return res.status(409).json({ message: 'Already enrolled' });
    const ref = await db.collection('enrollments').add({
      studentId, courseId, studentName: req.user.name, studentEmail: req.user.email,
      enrolledAt: new Date().toISOString(),
    });
    res.json({ id: ref.id });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.myEnrollments = async (req, res) => {
  const snap = await db.collection('enrollments').where('studentId', '==', req.user.uid).get();
  const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  // join with courses
  const courses = await db.collection('courses').get();
  const map = Object.fromEntries(courses.docs.map(c => [c.id, c.data()]));
  res.json(items.map(e => ({ ...e, course: map[e.courseId] || null })));
};

// Lecturer: list students enrolled in a given course
exports.courseStudents = async (req, res) => {
  const snap = await db.collection('enrollments').where('courseId', '==', req.params.id).get();
  res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
};
