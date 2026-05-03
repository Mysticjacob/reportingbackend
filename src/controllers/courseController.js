const { db } = require('../config/firebase');
const { isValidFaculty, isValidProgram, scopeForUser } = require('../utils/scope');

exports.createCourse = async (req, res) => {
  try {
    const {
      courseCode, courseName, venue, scheduledTime,
      stream, faculty, program,
      lecturerId, lecturerName, totalStudents,
    } = req.body;

    if (!courseCode || !courseName)
      return res.status(400).json({ message: 'courseCode and courseName required' });

    const fac = req.user.faculty || faculty;
    const prog = req.user.program || program;
    if (!fac || !prog)
      return res.status(400).json({ message: 'faculty and program are required to create a module' });
    if (!isValidFaculty(fac) || !isValidProgram(fac, prog))
      return res.status(400).json({ message: 'Invalid faculty/program combination' });

    const doc = {
      courseCode, courseName,
      venue: venue || '',
      scheduledTime: scheduledTime || '',
      faculty: fac,
      program: prog,
      stream: prog,
      lecturerId: lecturerId || null,
      lecturerName: lecturerName || null,
      totalStudents: Number(totalStudents) || 0,
      createdAt: new Date().toISOString(),
    };
    const ref = await db.collection('courses').add(doc);
    res.json({ id: ref.id, ...doc });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.listCourses = async (req, res) => {
  const snap = await db.collection('courses').get();
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  // PL/PRL/Student get scoped lists; lecturers see all (their own filtering
  // happens elsewhere by lecturerId).
  if (req.user && (req.user.role === 'pl' || req.user.role === 'prl' || req.user.role === 'student')) {
    items = scopeForUser(items, req.user);
  }
  res.json(items);
};

exports.updateCourse = async (req, res) => {
  // Block PL from moving a course out of their faculty/program.
  const body = { ...req.body };
  delete body.faculty;
  delete body.program;
  await db.collection('courses').doc(req.params.id).update(body);
  res.json({ ok: true });
};

exports.deleteCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    const courseRef = db.collection('courses').doc(courseId);
    const courseDoc = await courseRef.get();
    if (!courseDoc.exists) return res.status(404).json({ message: 'Course not found' });

    const c = courseDoc.data();
    if (req.user.role === 'pl') {
      if ((c.faculty && req.user.faculty && c.faculty !== req.user.faculty) ||
          (c.program && req.user.program && c.program !== req.user.program)) {
        return res.status(403).json({ message: 'Cannot delete a module outside your faculty/program' });
      }
    }

    const [reports, attendance, ratings, enrollments, classes] = await Promise.all([
      db.collection('reports').where('courseId', '==', courseId).get(),
      db.collection('attendance').where('courseId', '==', courseId).get(),
      db.collection('ratings').where('targetId', '==', courseId).get(),
      db.collection('enrollments').where('courseId', '==', courseId).get(),
      db.collection('classes').where('courseId', '==', courseId).get(),
    ]);

    const batch = db.batch();
    reports.docs.forEach(d => batch.delete(d.ref));
    attendance.docs.forEach(d => batch.delete(d.ref));
    ratings.docs.forEach(d => batch.delete(d.ref));
    enrollments.docs.forEach(d => batch.delete(d.ref));
    classes.docs.forEach(d => batch.delete(d.ref));
    batch.delete(courseRef);
    await batch.commit();

    res.json({
      ok: true,
      deleted: {
        course: 1,
        reports: reports.size,
        attendance: attendance.size,
        ratings: ratings.size,
        enrollments: enrollments.size,
        classes: classes.size,
      },
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.assignLecturer = async (req, res) => {
  try {
    const { lecturerId, lecturerName } = req.body;
    const courseRef = db.collection('courses').doc(req.params.id);
    const courseDoc = await courseRef.get();
    if (!courseDoc.exists) return res.status(404).json({ message: 'Course not found' });
    const course = courseDoc.data();

    if (lecturerId) {
      const lec = await db.collection('users').doc(lecturerId).get();
      if (!lec.exists || lec.data().role !== 'lecturer')
        return res.status(400).json({ message: 'Selected user is not a lecturer' });
      const ld = lec.data();
      if (course.faculty && ld.faculty && ld.faculty !== course.faculty)
        return res.status(400).json({ message: 'Lecturer is not in the same faculty as the module' });
      if (course.program && ld.program && ld.program !== course.program)
        return res.status(400).json({ message: 'Lecturer is not in the same program as the module' });
    }

    await courseRef.update({
      lecturerId: lecturerId || null,
      lecturerName: lecturerName || null,
    });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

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
  const courses = await db.collection('courses').get();
  const map = Object.fromEntries(courses.docs.map(c => [c.id, c.data()]));
  res.json(items.map(e => ({ ...e, course: map[e.courseId] || null })));
};

exports.courseStudents = async (req, res) => {
  const snap = await db.collection('enrollments').where('courseId', '==', req.params.id).get();
  res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
};
