import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

const formatIssues = (error) =>
  error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));

export const validate = (schema) => (req, _res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      return next(new ApiError(400, 'Validation failed', formatIssues(error)));
    }
    next(error);
  }
};

export const validateQuery = (schema) => (req, _res, next) => {
  try {
    req.validatedQuery = schema.parse(req.query);
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      return next(new ApiError(400, 'Invalid query parameters', formatIssues(error)));
    }
    next(error);
  }
};