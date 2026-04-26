const { db } = require('../config/firebase');

// Lecturer submits report
exports.submit = async (req, res) => {
  const doc = {
    facultyName: req.body.facultyName || 'Faculty of Information Communication Technology',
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
    stream: req.body.stream || '',
    prlFeedback: null,
    createdAt: new Date().toISOString(),
  };
  const ref = await db.collection('reports').add(doc);
  res.json({ id: ref.id, ...doc });
};

exports.list = async (req, res) => {
  const snap = await db.collection('reports').get();
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (req.user.role === 'lecturer') items = items.filter(r => r.lecturerId === req.user.uid);
  if (req.user.role === 'prl' && req.user.stream) items = items.filter(r => r.stream === req.user.stream);
  if (req.user.role === 'student') {
    const en = await db.collection('enrollments').where('studentId', '==', req.user.uid).get();
    const ids = new Set(en.docs.map(d => d.data().courseId));
    items = items.filter(r => ids.has(r.courseId));
  }
  res.json(items);
};

// PRL gives feedback
exports.feedback = async (req, res) => {
  const { feedback } = req.body;
  await db.collection('reports').doc(req.params.id).update({
    prlFeedback: feedback,
    prlFeedbackBy: req.user.name,
    prlFeedbackAt: new Date().toISOString(),
  });
  res.json({ ok: true });
};
