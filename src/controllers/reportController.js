const { db } = require('../config/firebase');
const { scopeForUser } = require('../utils/scope');

exports.submit = async (req, res) => {
  let faculty = req.user.faculty || null;
  let program = req.user.program || req.body.stream || null;

  if (req.body.courseId) {
    try {
      const c = await db.collection('courses').doc(req.body.courseId).get();
      if (c.exists) {
        const cd = c.data();
        faculty = cd.faculty || faculty;
        program = cd.program || cd.stream || program;
      }
    } catch {}
  }

  const doc = {
    facultyName: req.body.facultyName || faculty || 'Faculty of Information and Communication Technology',
    faculty: faculty,
    program: program,
    className: req.body.className || '',
    weekOfReporting: req.body.weekOfReporting || '',
    dateOfLecture: req.body.dateOfLecture || '',
    courseId: req.body.courseId,
    courseName: req.body.courseName,
    courseCode: req.body.courseCode,
    lecturerId: req.user.uid,
    lecturerName: req.user.name,
    actualStudentsPresent: Number(req.body.actualStudentsPresent) || 0,
    totalRegisteredStudents: Number(req.body.totalRegisteredStudents) || 0,
    venue: req.body.venue || '',
    scheduledTime: req.body.scheduledTime || '',
    topicTaught: req.body.topicTaught || '',
    learningOutcomes: req.body.learningOutcomes || '',
    recommendations: req.body.recommendations || '',
    stream: program || req.body.stream || '',
    prlFeedback: null,
    createdAt: new Date().toISOString(),
  };
  const ref = await db.collection('reports').add(doc);
  res.json({ id: ref.id, ...doc });
};

exports.list = async (req, res) => {
  const snap = await db.collection('reports').get();
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  if (req.user.role === 'lecturer') {
    items = items.filter(r => r.lecturerId === req.user.uid);
  } else if (req.user.role === 'pl' || req.user.role === 'prl') {
    items = scopeForUser(items, req.user);
  } else if (req.user.role === 'student') {
    const en = await db.collection('enrollments').where('studentId', '==', req.user.uid).get();
    const ids = new Set(en.docs.map(d => d.data().courseId));
    items = items.filter(r => ids.has(r.courseId));
  }
  res.json(items);
};

exports.feedback = async (req, res) => {
  const { feedback } = req.body;
  await db.collection('reports').doc(req.params.id).update({
    prlFeedback: feedback,
    prlFeedbackBy: req.user.name,
    prlFeedbackAt: new Date().toISOString(),
  });
  res.json({ ok: true });
};
