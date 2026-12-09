import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, _next) => {
  let error = err;

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    error = new ApiError(400, 'Validation failed', details);
  } else if (error instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Invalid ${error.path}: ${error.value}`);
  } else if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = new ApiError(400, 'Database validation failed', details);
  } else if (error?.code === 11000) {
    const fields = Object.keys(error.keyPattern ?? {});
    error = new ApiError(
      409,
      fields.length ? `Duplicate value for ${fields.join(', ')}` : 'Duplicate record'
    );
  } else if (!(error instanceof ApiError)) {
    const statusCode = Number(error?.statusCode) || 500;
    const message =
      statusCode >= 500 && env.NODE_ENV === 'production'
        ? 'Internal server error'
        : error?.message || 'Internal server error';
    error = new ApiError(statusCode, message, error?.details ?? null);
  }

  const statusCode = error.statusCode || 500;
  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  const payload = {
    success: false,
    message: error.message,
  };

  if (Array.isArray(error.details) && error.details.length > 0) {
    payload.details = error.details;
  }

  if (env.NODE_ENV !== 'production' && err?.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};