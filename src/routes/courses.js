const r = require('express').Router();
const c = require('../controllers/courseController');
const { authRequired, requireRole } = require('../middleware/auth');
const { FACULTIES } = require('../utils/scope');
r.get('/faculties', (_req, res) => res.json(FACULTIES));

r.get('/', authRequired, c.listCourses);
r.post('/', authRequired, requireRole('pl'), c.createCourse);
r.put('/:id', authRequired, requireRole('pl'), c.updateCourse);
r.delete('/:id', authRequired, requireRole('pl'), c.deleteCourse);
r.post('/:id/assign', authRequired, requireRole('pl'), c.assignLecturer);
r.put('/:id/assign', authRequired, requireRole('pl'), c.assignLecturer);
r.post('/enroll', authRequired, requireRole('student'), c.enroll);
r.get('/my-enrollments', authRequired, requireRole('student'), c.myEnrollments);
r.get('/:id/students', authRequired, requireRole('lecturer','prl','pl'), c.courseStudents);
module.exports = r;
