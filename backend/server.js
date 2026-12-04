const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const pool = require('./db/pool');
const { initDb } = require('./db/initDb');
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const quizRoutes = require('./routes/quizRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler, AppError } = require('./middleware/errorHandler');

const LOCAL_ORIGIN_REGEX = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function buildCorsOptions() {
  return {
    origin(origin, callback) {
      // Allow non-browser requests (curl, Postman, server-side health checks)
      if (!origin) {
        return callback(null, true);
      }

      if (!env.isProduction) {
        if (LOCAL_ORIGIN_REGEX.test(origin) || env.CORS_ORIGIN.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError(`CORS origin not allowed in development: ${origin}`, 403));
      }

      if (env.CORS_ORIGIN.includes(origin)) {
        return callback(null, true);
      }

      return callback(new AppError('CORS origin not allowed.', 403));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
}

const app = express();

app.use(cors(buildCorsOptions()));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      success: true,
      status: 'ok',
      database: 'connected',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  await initDb();
  return app.listen(env.PORT, () => {
    console.log(`[CourseHub API] Listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[Startup Failed]', err);
    process.exit(1);
  });
}

module.exports = {
  app,
  startServer,
};
