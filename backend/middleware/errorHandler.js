export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  let statusCode =
    err?.statusCode ||
    err?.status ||
    (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Internal Server Error';
  let errors;

  // Mongoose duplicate key error
  if (err?.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `An account with this ${field} already exists.`;
    errors = { [field]: `This ${field} is already registered.` };
  } else if (err?.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed.';
    errors = Object.fromEntries(
      Object.entries(err.errors || {}).map(([k, v]) => [k, v.message])
    );
  } else if (err?.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier format.';
  } else if (err?.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'Image file exceeds the 5 MB size limit.';
  } else if (err?.code === 'LIMIT_FILE_COUNT') {
    statusCode = 400;
    message = 'Maximum 6 images can be uploaded at once.';
  } else if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  // Never leak JWT secrets or raw database URIs in error payloads
  if (typeof message === 'string' && /mongodb(\+srv)?:\/\//i.test(message)) {
    message = 'Database request failed.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(process.env.NODE_ENV !== 'production' && statusCode === 500 && { stack: err.stack }),
  });
};
