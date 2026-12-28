import { AppError } from '../utils/AppError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    const firstMsg = details[0]?.message || 'Validation failed';
    return next(new AppError(firstMsg, 400, 'VALIDATION_ERROR', details));
  }
  req[source] = result.data;
  next();
};
