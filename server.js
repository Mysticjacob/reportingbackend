require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('./src/config/firebase');
const authRoutes       = require('./src/routes/auth');
const userRoutes       = require('./src/routes/users');
const courseRoutes     = require('./src/routes/courses');
const attendanceRoutes = require('./src/routes/attendance');
const reportRoutes     = require('./src/routes/reports');
const ratingRoutes     = require('./src/routes/ratings');

const app = express();


app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    name: 'LUCT Faculty Reporting API',
    version: '2.0.0',
    docs: '/api',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, uptime: process.uptime(), timestamp: Date.now() });
});

app.use('/api/auth',       authRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/courses',    courseRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports',    reportRoutes);
app.use('/api/ratings',    ratingRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  console.error('[ERROR]', err.stack || err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(` LUCT Backend running on http://localhost:${PORT}`);
  console.log(` Firebase Admin initialized`);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => process.exit(0));
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

module.exports = app;
