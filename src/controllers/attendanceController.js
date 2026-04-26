const { db } = require('../config/firebase');
async function getCourse(courseId) {
  if (!courseId) return null;
  const doc = await db.collection('courses').doc(courseId).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

exports.markAttendance = async (req, res) => {
  try {
    const { courseId, classId, date, records } = req.body;

    if (!courseId || !records || !Array.isArray(records)) {
      return res.status(400).json({ message: 'courseId and records[] are required' });
    }

    // Validate every studentId is enrolled in this course
    const enrSnap = await db
      .collection('enrollments')
      .where('courseId', '==', courseId)
      .get();

    const enrolledIds = new Set(enrSnap.docs.map(d => d.data().studentId));
    const invalid = records.filter(r => !enrolledIds.has(r.studentId));

    if (invalid.length) {
      return res.status(400).json({
        message: 'Some students are not enrolled in this course',
        invalidStudentIds: invalid.map(r => r.studentId),
      });
    }

    const recordDate = date || new Date().toISOString().slice(0, 10);

    const batch = db.batch();
    records.forEach(r => {
      const ref = db.collection('attendance').doc();
      batch.set(ref, {
        courseId,
        classId:   classId || null,
        date:      recordDate,
        studentId: r.studentId,
        present:   !!r.present,
        markedBy:  req.user.uid,
        markedAt:  new Date().toISOString(),
      });
    });

    await batch.commit();
    res.json({ ok: true, count: records.length });

  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.myAttendance = async (req, res) => {
  try {
    const snap = await db
      .collection('attendance')
      .where('studentId', '==', req.user.uid)
      .get();

    if (snap.empty) return res.json([]);

    const records = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

    // Collect unique courseIds — one Firestore read per unique course
    const uniqueCourseIds = [...new Set(records.map(r => r.courseId).filter(Boolean))];

    // Fetch all courses in parallel
    const courses = await Promise.all(uniqueCourseIds.map(getCourse));

    // Build lookup map: courseId → course object
    const courseMap = {};
    courses.forEach(c => { if (c) courseMap[c.id] = c; });

    // Join course data onto each record
    const result = records.map(r => ({
      ...r,
      course: courseMap[r.courseId] ?? null,
    }));

    res.json(result);

  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.byCourse = async (req, res) => {
  try {
    const snap = await db
      .collection('attendance')
      .where('courseId', '==', req.params.id)
      .get();

    if (snap.empty) return res.json([]);

    const records = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));

    // Fetch course once and attach to every record
    const course = await getCourse(req.params.id);

    const result = records.map(r => ({
      ...r,
      course: course ?? null,
    }));

    res.json(result);

  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};