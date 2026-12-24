const errorHandler = (err, _req, res, _next) => {
  let statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  let message = err.message || "Internal server error";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message = err.name === "TokenExpiredError" ? "Token expired" : "Invalid token";
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path || "identifier"}`;
  } else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors || {}).map((e) => e.message);
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "Resource already exists";
  } else if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 413;
    message = "Uploaded file is too large";
  }

  if (statusCode >= 500 || process.env.NODE_ENV !== "production") {
    console.error(err.stack || err);
  }

  return res.status(statusCode).json({
    success: false,
    error: message,
    errors,
  });
};

export default errorHandler;
