class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Map common PostgreSQL constraint errors to clean HTTP status codes
  if (err.code === '23505') {
    statusCode = 409;
    message = err.detail || 'Resource already exists (duplicate constraint violation).';
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced parent resource does not exist.';
  } else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid identifier or input format.';
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Input violates database validation constraints.';
  }

  if (statusCode >= 500) {
    console.error('[API Error]', err);
    if (process.env.NODE_ENV === 'production') {
      message = 'An unexpected internal server error occurred.';
    }
  }

  res.status(statusCode).json({
    success: false,
    error: message,
  });
}

module.exports = {
  AppError,
  asyncHandler,
  notFoundHandler,
  errorHandler,
};
